import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type YearTrendRow = {
  year: number;
  count: number;
};

type MagnitudeBucketRow = {
  bucket: string;
  count: number;
};

type CityDistributionRow = {
  il_adi: string;
  count: number;
};

export async function GET() {
  try {
    const [
      totalEarthquakes,
      maxAgg,
      trendByYearRows,
      magnitudeRows,
      cityRows,
    ] = await Promise.all([
      prisma.depremler.count(),
      prisma.depremler.aggregate({
        _max: { buyukluk: true },
      }),
      prisma.$queryRaw<YearTrendRow[]>`
        SELECT
          EXTRACT(YEAR FROM "tarih")::int AS year,
          COUNT(*)::int AS count
        FROM "depremler"
        GROUP BY year
        ORDER BY year
      `,
      prisma.$queryRaw<MagnitudeBucketRow[]>`
        SELECT
          CASE
            WHEN "buyukluk" >= 4 AND "buyukluk" < 5 THEN '4-5'
            WHEN "buyukluk" >= 5 AND "buyukluk" < 6 THEN '5-6'
            WHEN "buyukluk" >= 6 AND "buyukluk" < 7 THEN '6-7'
            WHEN "buyukluk" >= 7 THEN '7+'
            ELSE 'Diğer'
          END AS bucket,
          COUNT(*)::int AS count
        FROM "depremler"
        WHERE "buyukluk" IS NOT NULL
        GROUP BY bucket
        ORDER BY bucket
      `,
      // Şehir dağılımı: depremleri şehir sınırları ile mekansal join yaparak grupla
      prisma.$queryRaw<CityDistributionRow[]>`
        SELECT
          s."il_adi" AS il_adi,
          COUNT(*)::int AS count
        FROM "depremler" d
        JOIN "sehirler" s
          ON ST_Intersects(d."konum", s."sinir")
        GROUP BY s."il_adi"
        ORDER BY count DESC
        LIMIT 5
      `,
    ]);

    const trendByYear = trendByYearRows.map((row) => ({
      year: row.year,
      count: row.count,
    }));

    const magnitudeDistribution = magnitudeRows.map((row) => ({
      range: row.bucket,
      value: row.count,
    }));

    const cityDistribution = cityRows.map((row) => ({
      name: row.il_adi,
      value: row.count,
    }));

    const riskiestCity =
      cityDistribution.length > 0 ? cityDistribution[0].name : "Belirlenemedi";

    const mostActiveFault: string | null = null;

    return NextResponse.json({
      totalEarthquakes,
      maxMagnitude: maxAgg._max.buyukluk ?? null,
      riskiestCity,
      mostActiveFault,
      trendByYear,
      magnitudeDistribution,
      cityDistribution,
    });
  } catch (error) {
    console.error("Dashboard stats API hatası:", error);

    // Frontend'in çökmesini engellemek için güvenli default değerler döndür
    return NextResponse.json(
      {
        totalEarthquakes: 0,
        maxMagnitude: null,
        riskiestCity: "Belirlenemedi",
        mostActiveFault: null,
        trendByYear: [],
        magnitudeDistribution: [],
        cityDistribution: [],
      },
      { status: 200 },
    );
  }
}

