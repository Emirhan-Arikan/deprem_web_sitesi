-- CreateTable
CREATE EXTENSION IF NOT EXISTS postgis;

CREATE TABLE "depremler" (
    "id" SERIAL NOT NULL,
    "tarih" TIMESTAMPTZ(6) NOT NULL,
    "buyukluk" REAL,
    "derinlik" REAL,
    "konum" geometry NOT NULL,

    CONSTRAINT "depremler_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sehirler" (
    "id" SERIAL NOT NULL,
    "il_adi" VARCHAR(100) NOT NULL,
    "sinir" geometry,

    CONSTRAINT "sehirler_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "unique_deprem_tarihi" ON "depremler"("tarih");

-- CreateIndex
CREATE INDEX "idx_depremler_konum" ON "depremler" USING GIST ("konum");

-- CreateIndex
CREATE UNIQUE INDEX "sehirler_il_adi_key" ON "sehirler"("il_adi");

-- CreateIndex
CREATE INDEX "idx_sehirler_sinir" ON "sehirler" USING GIST ("sinir");
