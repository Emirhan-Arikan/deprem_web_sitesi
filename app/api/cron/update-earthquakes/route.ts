import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type RemoteEarthquake = {
  date: string;
  mag: number | string | null;
  depth: number | string | null;
  title?: string;
  lat: number | string;
  lng: number | string;
  // Diğer alanlar da gelebilir, ama bu endpoint için önemli değiller
  [key: string]: unknown;
};

type KandilliResponse = {
  result?: RemoteEarthquake[];
  // Bazı durumlarda API direkt dizi dönebilir; o yüzden esnek bırakıyoruz
};

export async function GET() {
  try {
    // 1. Canlı veriyi çek
    const res = await fetch(
      "https://api.orhanaydogdu.com.tr/deprem/kandilli/live",
      {
        // Cron tarzı endpoint olduğu için cache kullanılmasın
        cache: "no-store",
      },
    );

    if (!res.ok) {
      return NextResponse.json(
        { error: "Deprem API çağrısı başarısız", status: res.status },
        { status: 502 },
      );
    }

    const json = (await res.json()) as KandilliResponse | RemoteEarthquake[];
    const earthquakes: RemoteEarthquake[] = Array.isArray(json)
      ? json
      : json.result ?? [];

    if (!Array.isArray(earthquakes) || earthquakes.length === 0) {
      return NextResponse.json(
        { added: 0, fetched: 0, message: "API'den deprem verisi gelmedi" },
        { status: 200 },
      );
    }

    let addedCount = 0;

    // 2. Her bir deprem kaydını işle
    for (const quake of earthquakes) {
      const tarih = new Date(quake.date);
      if (Number.isNaN(tarih.getTime())) {
        // Tarihi bozuk olan kayıtları atla
        continue;
      }

      const mag =
        quake.mag === null || quake.mag === undefined
          ? null
          : typeof quake.mag === "string"
            ? parseFloat(quake.mag)
            : quake.mag;

      const depth =
        quake.depth === null || quake.depth === undefined
          ? null
          : typeof quake.depth === "string"
            ? parseFloat(quake.depth)
            : quake.depth;

      const lat =
        typeof quake.lat === "string" ? parseFloat(quake.lat) : quake.lat;
      const lng =
        typeof quake.lng === "string" ? parseFloat(quake.lng) : quake.lng;

      if (
        lat === null ||
        lng === null ||
        Number.isNaN(lat) ||
        Number.isNaN(lng)
      ) {
        // Koordinatı olmayan / bozuk olan kayıtları atla
        continue;
      }

      // 2.a Aynı tarihe sahip deprem var mı? (unique indeks: unique_deprem_tarihi)
      const existing = await prisma.depremler.findUnique({
        where: { tarih },
      });

      if (existing) {
        // Zaten kayıtlı, atla
        continue;
      }

      // 2.b PostGIS ile depremin düştüğü şehri bul (şehir ilişkisi için)
      // Not: Şu an şema tarafında doğrudan sehir_id kolonu yok,
      // ama bu sorgu şehir/deprem mekansal ilişkisini kurmamıza imkan veriyor.
      const cities = await prisma.$queryRaw<
        { id: number; il_adi: string }[]
      >`
        SELECT id, il_adi
        FROM "sehirler"
        WHERE "sinir" IS NOT NULL
          AND ST_Contains(
            "sinir",
            ST_SetSRID(ST_Point(${lng}, ${lat}), 4326)
          )
        LIMIT 1;
      `;

      const matchedCity = cities[0] ?? null;

      // 3. Deprem kaydını veritabanına ekle
      // Geometry alanını (konum) PostGIS fonksiyonlarıyla ham SQL üzerinden yazıyoruz.
      await prisma.$executeRaw`
        INSERT INTO "depremler" ("tarih", "buyukluk", "derinlik", "konum")
        VALUES (
          ${tarih},
          ${mag},
          ${depth},
          ST_SetSRID(ST_Point(${lng}, ${lat}), 4326)
        );
      `;

      // İleride sehir_id alanı eklendiğinde matchedCity.id burada kullanılabilir.
      // Şu an için mekansal ilişki, sorgu tarafında (JOIN ... ST_Intersects/Contains)
      // kullanılarak çözülecek.

      addedCount += 1;
    }

    return NextResponse.json(
      {
        added: addedCount,
        fetched: earthquakes.length,
        message: `${addedCount} yeni deprem kaydı eklendi.`,
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("update-earthquakes cron hatası:", error);
    return NextResponse.json(
      {
        error: "Internal Server Error",
        message: (error as Error).message,
      },
      { status: 500 },
    );
  }
}


