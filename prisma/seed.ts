import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { Prisma, PrismaClient } from "../src/generated/prisma/client";
import {
  GWALIOR_CITY,
  GWALIOR_SAMPLE_PLACES,
  type SeedCity,
  type SeedPlace,
} from "./seed-data/gwalior";

interface CitySeedBundle {
  city: SeedCity;
  places: SeedPlace[];
}

const CITY_BUNDLES: CitySeedBundle[] = [
  {
    city: GWALIOR_CITY,
    places: GWALIOR_SAMPLE_PLACES,
  },
];

function createSeedPrismaClient(): PrismaClient {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL is not set. Configure .env before running the seed script."
    );
  }

  const adapter = new PrismaPg({ connectionString });
  return new PrismaClient({ adapter });
}

async function main() {
  const prisma = createSeedPrismaClient();

  try {
    for (const bundle of CITY_BUNDLES) {
      const cityRecord = await prisma.city.upsert({
        where: { slug: bundle.city.slug },
        update: {
          name: bundle.city.name,
          state: bundle.city.state,
          country: bundle.city.country,
          latitude: bundle.city.latitude,
          longitude: bundle.city.longitude,
          defaultZoom: bundle.city.defaultZoom,
          isActive: bundle.city.isActive,
        },
        create: bundle.city,
      });

      let approximateCount = 0;

      for (const place of bundle.places) {
        if (place.verification.status === "approximate-coordinates") {
          approximateCount += 1;
        }

        await prisma.place.upsert({
          where: {
            cityId_slug: {
              cityId: cityRecord.id,
              slug: place.slug,
            },
          },
          update: {
            name: place.name,
            description: place.description,
            category: place.category,
            address: place.address,
            latitude: place.latitude,
            longitude: place.longitude,
            images: place.images,
            tags: place.tags,
            estimatedPriceRange: place.estimatedPriceRange,
            openingHours: place.openingHours ?? Prisma.DbNull,
            hasDiscount: place.hasDiscount ?? false,
            discountPercent: place.discountPercent ?? null,
            discountLabel: place.discountLabel ?? null,
            discountDetails: place.discountDetails ?? null,
            discountValidUntil: place.discountValidUntil ?? null,
          },
          create: {
            slug: place.slug,
            name: place.name,
            description: place.description,
            category: place.category,
            address: place.address,
            cityId: cityRecord.id,
            latitude: place.latitude,
            longitude: place.longitude,
            images: place.images,
            tags: place.tags,
            estimatedPriceRange: place.estimatedPriceRange,
            openingHours: place.openingHours ?? Prisma.DbNull,
            hasDiscount: place.hasDiscount ?? false,
            discountPercent: place.discountPercent ?? null,
            discountLabel: place.discountLabel ?? null,
            discountDetails: place.discountDetails ?? null,
            discountValidUntil: place.discountValidUntil ?? null,
          },
        });
      }

      console.log(
        `Seeded ${bundle.places.length} places for ${cityRecord.name}, ${cityRecord.state} (${approximateCount} with approximate coordinates).`
      );
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error("Failed to seed database:", error);
  process.exit(1);
});
