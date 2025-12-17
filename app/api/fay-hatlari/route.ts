// Dosya: src/app/api/fay-hatlari/route.ts

import { NextResponse } from 'next/server';
import { PrismaClient, Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    console.log("Fay hatları API çağrısı başladı");

    // PostGIS ile geometry'yi GeoJSON'a çevir
    const query = Prisma.sql`
      SELECT 
        id,
        name,
        type,
        ST_AsGeoJSON(geom)::json as geometry
      FROM "FayHatti"
      ORDER BY id;
    `;

    console.log("SQL sorgusu:", query.sql);

    // Sorguyu çalıştır
    const result = await prisma.$queryRaw(query);
    console.log("Sorgu sonucu:", (result as any[]).length, "fay hattı");

    // GeoJSON FeatureCollection formatına dönüştür
    const features = (result as any[]).map((row) => {
      const geometry = typeof row.geometry === 'string' 
        ? JSON.parse(row.geometry) 
        : row.geometry;

      return {
        type: 'Feature',
        properties: {
          id: row.id,
          name: row.name || 'İsimsiz Fay Hattı',
          type: row.type || null,
        },
        geometry: geometry,
      };
    });

    const geoJson = {
      type: 'FeatureCollection',
      features: features,
    };

    return NextResponse.json(geoJson);

  } catch (error) {
    console.error("API Hatası (fay-hatlari): ", error);
    return NextResponse.json(
      { 
        error: 'Internal Server Error', 
        message: (error as Error).message 
      },
      { status: 500 }
    );
  }
}

