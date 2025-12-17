-- CreateTable
CREATE TABLE "FayHatti" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(255),
    "geom" geometry NOT NULL,

    CONSTRAINT "FayHatti_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "idx_fay_hatti_geom" ON "FayHatti" USING GIST ("geom");
