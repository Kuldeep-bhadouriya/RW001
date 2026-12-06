-- AlterTable
ALTER TABLE "Place" ADD COLUMN     "discountDetails" TEXT,
ADD COLUMN     "discountLabel" TEXT,
ADD COLUMN     "discountPercent" INTEGER,
ADD COLUMN     "discountValidUntil" TIMESTAMP(3),
ADD COLUMN     "hasDiscount" BOOLEAN NOT NULL DEFAULT false;

-- CreateIndex
CREATE INDEX "Place_cityId_hasDiscount_idx" ON "Place"("cityId", "hasDiscount");
