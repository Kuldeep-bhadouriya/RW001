-- CreateTable
CREATE TABLE "HangoutPlan" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "cityId" TEXT NOT NULL,
    "userId" TEXT,
    "guestToken" TEXT,
    "isTemporary" BOOLEAN NOT NULL DEFAULT true,
    "expiresAt" TIMESTAMP(3),
    "mood" TEXT NOT NULL,
    "budget" TEXT NOT NULL,
    "companions" TEXT NOT NULL,
    "distanceRange" TEXT NOT NULL DEFAULT 'any',
    "startingLabel" TEXT,
    "startingLatitude" DOUBLE PRECISION,
    "startingLongitude" DOUBLE PRECISION,
    "startingSource" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HangoutPlan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HangoutPlanStop" (
    "id" TEXT NOT NULL,
    "planId" TEXT NOT NULL,
    "placeId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "suggestedRole" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "score" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "distanceKm" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HangoutPlanStop_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "HangoutPlan_userId_updatedAt_idx" ON "HangoutPlan"("userId", "updatedAt");

-- CreateIndex
CREATE INDEX "HangoutPlan_guestToken_updatedAt_idx" ON "HangoutPlan"("guestToken", "updatedAt");

-- CreateIndex
CREATE INDEX "HangoutPlan_cityId_idx" ON "HangoutPlan"("cityId");

-- CreateIndex
CREATE INDEX "HangoutPlanStop_planId_position_idx" ON "HangoutPlanStop"("planId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "HangoutPlanStop_planId_position_key" ON "HangoutPlanStop"("planId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "HangoutPlanStop_planId_placeId_key" ON "HangoutPlanStop"("planId", "placeId");

-- AddForeignKey
ALTER TABLE "HangoutPlan" ADD CONSTRAINT "HangoutPlan_cityId_fkey" FOREIGN KEY ("cityId") REFERENCES "City"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HangoutPlanStop" ADD CONSTRAINT "HangoutPlanStop_planId_fkey" FOREIGN KEY ("planId") REFERENCES "HangoutPlan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HangoutPlanStop" ADD CONSTRAINT "HangoutPlanStop_placeId_fkey" FOREIGN KEY ("placeId") REFERENCES "Place"("id") ON DELETE CASCADE ON UPDATE CASCADE;
