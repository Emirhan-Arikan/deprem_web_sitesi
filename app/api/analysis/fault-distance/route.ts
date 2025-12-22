// Dosya: app/api/analysis/fault-distance/route.ts
import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { Prisma } from '@prisma/client';

type FaultDistanceResult = {
  name: string;
  distance: number;
  type: string | null;
};

export async function POST(request: Request) {
  try {
    // Auth Guard: Check if user is authenticated
    const session = await auth();
    if (!session || !session.user) {
      return NextResponse.json(
        { error: 'Unauthorized. Please login to access this feature.' },
        { status: 401 }
      );
    }

    // Parse request body
    const body = await request.json();
    const { lat, lng } = body;

    // Validate input
    if (typeof lat !== 'number' || typeof lng !== 'number') {
      return NextResponse.json(
        { error: 'Invalid input. lat and lng must be numbers.' },
        { status: 400 }
      );
    }

    // Validate coordinate ranges
    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      return NextResponse.json(
        { error: 'Invalid coordinates. lat must be between -90 and 90, lng between -180 and 180.' },
        { status: 400 }
      );
    }

    // PostGIS query to find closest fault line and calculate distance in meters
    // Using ST_Distance with geography for accurate meter calculations
    const query = Prisma.sql`
      SELECT 
        name,
        type,
        ST_Distance(
          geom::geography,
          ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography
        ) AS distance
      FROM "FayHatti"
      WHERE geom IS NOT NULL
        AND name IS NOT NULL
      ORDER BY distance
      LIMIT 1;
    `;

    const result = await prisma.$queryRaw<FaultDistanceResult[]>(query);

    if (!result || result.length === 0) {
      return NextResponse.json(
        { error: 'No fault lines found in the database.' },
        { status: 404 }
      );
    }

    const closestFault = result[0];

    return NextResponse.json({
      name: closestFault.name || 'İsimsiz Fay Hattı',
      distance: Math.round(closestFault.distance * 100) / 100, // Round to 2 decimal places
      type: closestFault.type || null,
    });

  } catch (error) {
    console.error('Fault distance API error:', error);
    return NextResponse.json(
      {
        error: 'Internal Server Error',
        message: (error as Error).message,
      },
      { status: 500 }
    );
  }
}
