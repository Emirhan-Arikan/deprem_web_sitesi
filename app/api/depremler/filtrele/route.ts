// Dosya: src/app/api/depremler/filtrele/route.ts

import { NextResponse } from 'next/server';
import { PrismaClient, Prisma } from '@prisma/client';

const prisma = new PrismaClient();

export async function GET(request: Request) {
  try {
    console.log("API çağrısı başladı");
    
    const { searchParams } = new URL(request.url);
    console.log("URL parametreleri:", Object.fromEntries(searchParams.entries()));

    // 1. Filtre parametrelerini URL'den oku
    const minBuyuklukParam = searchParams.get('minBuyukluk');
    let minBuyukluk: number | null = null;
    if (minBuyuklukParam) {
      const parsed = parseFloat(minBuyuklukParam);
      if (!Number.isNaN(parsed)) {
        minBuyukluk = parsed;
      }
    }

    const maxBuyuklukParam = searchParams.get('maxBuyukluk');
    let maxBuyukluk: number | null = null;
    if (maxBuyuklukParam) {
      const parsed = parseFloat(maxBuyuklukParam);
      if (!Number.isNaN(parsed)) {
        maxBuyukluk = parsed;
      }
    }

    const minYilParam = searchParams.get('minYil');
    let minYil: number | null = null;
    if (minYilParam) {
      const parsed = parseInt(minYilParam);
      if (!Number.isNaN(parsed)) {
        minYil = parsed;
      }
    }

    const maxYilParam = searchParams.get('maxYil');
    let maxYil: number | null = null;
    if (maxYilParam) {
      const parsed = parseInt(maxYilParam);
      if (!Number.isNaN(parsed)) {
        maxYil = parsed;
      }
    }

    const sehir = searchParams.get('sehir');

    console.log("Filtreler:", { minBuyukluk, maxBuyukluk, minYil, maxYil, sehir });

    // 2. WHERE koşullarını oluştur
    const whereConditions: Prisma.Sql[] = [];

    // Büyüklük filtreleri
    if (minBuyukluk !== null) {
      whereConditions.push(Prisma.sql`d.buyukluk >= ${minBuyukluk}`);
    }
    if (maxBuyukluk !== null) {
      whereConditions.push(Prisma.sql`d.buyukluk <= ${maxBuyukluk}`);
    }

    // Yıl filtreleri
    if (minYil !== null) {
      whereConditions.push(Prisma.sql`EXTRACT(YEAR FROM d.tarih) >= ${minYil}`);
    }
    if (maxYil !== null) {
      whereConditions.push(Prisma.sql`EXTRACT(YEAR FROM d.tarih) <= ${maxYil}`);
    }

    // Şehir filtresi ekle
    if (sehir && sehir !== 'Tümü') {
      whereConditions.push(Prisma.sql`s.il_adi = ${sehir}`);
    }

    const whereClause: Prisma.Sql = whereConditions.length
      ? Prisma.sql`WHERE ${Prisma.join(whereConditions, " AND ")}`
      : Prisma.sql``;

    // 3. Sorguyu oluştur (PostGIS mantığı ve BigInt id aynen kalıyor)
    const query = Prisma.sql`
      SELECT 
        d.id, d.tarih, d.buyukluk, d.derinlik, 
        ST_Y(d.konum) as enlem, 
        ST_X(d.konum) as boylam 
      FROM depremler d
      JOIN sehirler s ON ST_Intersects(d.konum, s.sinir)
      ${whereClause}
      ORDER BY d.tarih DESC 
      LIMIT 3800;
    `;

    console.log("SQL sorgusu:", query.sql);

    // 4. Sorguyu çalıştır
    const result = await prisma.$queryRaw(query);
    console.log("Sorgu sonucu:", result);

    // 5. BigInt hatasını önle (ID'yi string'e çevir)
    const safeResult = (result as any[]).map(d => ({
      ...d,
      id: d.id.toString(),
    }));

    console.log("Güvenli sonuç:", safeResult.length, "kayıt");
    return NextResponse.json(safeResult);

  } catch (error) {
    console.error("API Hatası (filtrele): ", error);
    return NextResponse.json(
      { error: 'Internal Server Error', message: (error as Error).message },
      { status: 500 }
    );
  }
}