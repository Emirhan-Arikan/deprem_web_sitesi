// Dosya: src/app/api/sehirler/route.ts

import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function GET() {
  try {
    console.log("Şehirler API çağrısı başladı");
    
    const sehirler = await prisma.sehirler.findMany({
      select: {
        il_adi: true,
      },
      orderBy: {
        il_adi: 'asc',
      },
    });
    
    console.log("Bulunan şehir sayısı:", sehirler.length);
    
    // [ { il_adi: 'Adana' }, { il_adi: 'Adıyaman' } ] -> [ 'Adana', 'Adıyaman' ]
    const sehirAdlari = sehirler.map((s: { il_adi: string }) => s.il_adi);
    
    console.log("İlk 5 şehir:", sehirAdlari.slice(0, 5));
    return NextResponse.json(sehirAdlari);

  } catch (error) {
    console.error("API Hatası (sehirler): ", error);
    return NextResponse.json(
      { error: 'Internal Server Error', message: (error as Error).message },
      { status: 500 }
    );
  }
}
