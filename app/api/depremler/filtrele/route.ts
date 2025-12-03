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
    let minBuyukluk = parseFloat(minBuyuklukParam ?? '0.0'); // 1) parseFloat, 2) varsayılan 0.0
    if (Number.isNaN(minBuyukluk)) {
      minBuyukluk = 0.0;
    }

    const yil = searchParams.get('yil');
    const sehir = searchParams.get('sehir');

    console.log("Filtreler:", { minBuyukluk, yil, sehir });

    // 2. WHERE koşullarını oluştur
    const whereConditions = [
      // 3. Mutlaka >= kullan (seçilen değeri ve üzerini içersin)
      Prisma.sql`d.buyukluk >= ${minBuyukluk}`,
    ];

    // Yıl filtresi ekle
    if (yil && yil !== 'Tümü') {
      whereConditions.push(Prisma.sql`EXTRACT(YEAR FROM d.tarih) = ${parseInt(yil)}`);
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