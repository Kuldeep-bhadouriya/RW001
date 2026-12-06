import type { PlaceCategory, PriceRange } from "../../src/generated/prisma/enums";

export interface SeedCity {
  slug: string;
  name: string;
  state: string;
  country: string;
  latitude: number;
  longitude: number;
  defaultZoom: number;
  isActive: boolean;
}

export interface PlaceVerificationMeta {
  /**
   * "verified" = coordinates and address verified from reference sources.
   * "approximate-coordinates" = locality/hub coordinates; exact storefront pin should be refined later.
   */
  status: "verified" | "approximate-coordinates";
  note: string;
}

export interface SeedPlace {
  slug: string;
  name: string;
  description: string | null;
  category: PlaceCategory;
  address: string;
  latitude: number;
  longitude: number;
  images: string[];
  tags: string[];
  estimatedPriceRange: PriceRange | null;
  openingHours: Record<string, string> | null;
  hasDiscount?: boolean;
  discountPercent?: number | null;
  discountLabel?: string | null;
  discountDetails?: string | null;
  discountValidUntil?: Date | null;
  /** Development metadata used to track verification state; not persisted to Place. */
  verification: PlaceVerificationMeta;
}

export const GWALIOR_CITY: SeedCity = {
  slug: "gwalior",
  name: "Gwalior",
  state: "Madhya Pradesh",
  country: "India",
  latitude: 26.2183,
  longitude: 78.1828,
  defaultZoom: 12.5,
  isActive: true,
};

/**
 * Curated development dataset of real Gwalior locations.
 *
 * Guidelines followed for this seed dataset:
 * - No ratings, prices, addresses, or opening hours are invented.
 * - `estimatedPriceRange`, `openingHours`, and `images` remain null/empty until verified.
 * - Locations with locality-level coordinates are explicitly flagged under `verification`.
 * - Sample discount offers on selected places are illustrative demo entries for map highlighting.
 */
export const GWALIOR_SAMPLE_PLACES: SeedPlace[] = [
  {
    slug: "gwalior-fort",
    name: "Gwalior Fort",
    description:
      "Hilltop sandstone fort complex overlooking Gwalior, home to historic palaces, temples, and panoramic city views.",
    category: "HERITAGE",
    address: "Gird, Gwalior, Madhya Pradesh 474008, India",
    latitude: 26.2303,
    longitude: 78.1689,
    images: [],
    tags: ["sample-dataset", "fort", "heritage", "panoramic-view"],
    estimatedPriceRange: null,
    openingHours: null,
    verification: {
      status: "verified",
      note: "Landmark coordinates and address verified; ticket pricing and hours omitted pending local verification.",
    },
  },
  {
    slug: "jai-vilas-palace",
    name: "Jai Vilas Palace",
    description:
      "19th-century European-style palace in Lashkar, known for its Durbar Hall and royal museum galleries.",
    category: "HERITAGE",
    address: "A-2, Chetakpuri, Lashkar, Gwalior, Madhya Pradesh 474009, India",
    latitude: 26.2047,
    longitude: 78.1686,
    images: [],
    tags: ["sample-dataset", "palace", "museum", "architecture"],
    estimatedPriceRange: null,
    openingHours: null,
    verification: {
      status: "verified",
      note: "Palace coordinates and address verified; museum ticket pricing and hours omitted pending verification.",
    },
  },
  {
    slug: "gujari-mahal-archaeological-museum",
    name: "Gujari Mahal Archaeological Museum",
    description:
      "15th-century palace at the base of Gwalior Fort housing regional sculptures, inscriptions, and archaeological artifacts.",
    category: "CULTURE",
    address: "Gwalior Fort Complex, Gwalior, Madhya Pradesh 474008, India",
    latitude: 26.2312,
    longitude: 78.1696,
    images: [],
    tags: ["sample-dataset", "museum", "archaeology", "fort-complex"],
    estimatedPriceRange: null,
    openingHours: null,
    verification: {
      status: "verified",
      note: "Coordinates and fort-complex address verified; hours and entry fee omitted pending verification.",
    },
  },
  {
    slug: "surya-mandir-morar",
    name: "Surya Mandir (Sun Temple)",
    description:
      "Red-sandstone temple dedicated to the Sun God, modeled on Konark's Sun Temple and surrounded by landscaped gardens.",
    category: "CULTURE",
    address:
      "Residency Road, near Gole ka Mandir, Morar, Gwalior, Madhya Pradesh 474005, India",
    latitude: 26.23625,
    longitude: 78.21873,
    images: [],
    tags: ["sample-dataset", "temple", "architecture", "morar"],
    estimatedPriceRange: null,
    openingHours: null,
    verification: {
      status: "verified",
      note: "Coordinates and address verified; temple timings omitted pending verification.",
    },
  },
  {
    slug: "gopachal-parvat",
    name: "Gopachal Parvat",
    description:
      "Rock-cut Jain sculptures and cliffside monuments carved along the southern slope of Gwalior Fort.",
    category: "HERITAGE",
    address:
      "Gopachal Marg, Near Phool Bagh, Gird, Gwalior, Madhya Pradesh 474002, India",
    latitude: 26.215306,
    longitude: 78.167472,
    images: [],
    tags: ["sample-dataset", "rock-cut", "heritage", "sculptures"],
    estimatedPriceRange: null,
    openingHours: null,
    verification: {
      status: "verified",
      note: "Coordinates and address verified; visiting hours omitted pending verification.",
    },
  },
  {
    slug: "tomb-of-tansen",
    name: "Tomb of Tansen",
    description:
      "Memorial of the 16th-century classical musician Miyan Tansen, situated within the Mohammed Ghaus complex.",
    category: "HERITAGE",
    address: "Tansen Nagar, Gwalior, Madhya Pradesh 474002, India",
    latitude: 26.2183,
    longitude: 78.1785,
    images: [],
    tags: ["sample-dataset", "music-heritage", "tansen", "monument"],
    estimatedPriceRange: null,
    openingHours: null,
    verification: {
      status: "approximate-coordinates",
      note: "Tansen Nagar locality address verified; coordinates are approximate for the complex and should be field-verified.",
    },
  },
  {
    slug: "phool-bagh",
    name: "Phool Bagh",
    description:
      "Historic garden and open green space in Lashkar, popular for evening walks and nearby cultural landmarks.",
    category: "PARK",
    address: "Lashkar, Gwalior, Madhya Pradesh 474007, India",
    latitude: 26.21036,
    longitude: 78.16927,
    images: [],
    tags: ["sample-dataset", "garden", "park", "walking"],
    estimatedPriceRange: null,
    openingHours: null,
    verification: {
      status: "verified",
      note: "Coordinates and Lashkar area details verified; park hours omitted pending verification.",
    },
  },
  {
    slug: "italian-garden-jalavihar",
    name: "Italian Garden (Jalavihar)",
    description:
      "Landscaped heritage garden inside the Phool Bagh precinct featuring symmetrical pathways and central pavilions.",
    category: "PARK",
    address:
      "Italian Garden Road, Phool Bagh, Lashkar, Gwalior, Madhya Pradesh 474007, India",
    latitude: 26.2097,
    longitude: 78.1708,
    images: [],
    tags: ["sample-dataset", "garden", "phool-bagh", "hangout"],
    estimatedPriceRange: null,
    openingHours: null,
    verification: {
      status: "verified",
      note: "Coordinates and address verified; opening hours omitted pending verification.",
    },
  },
  {
    slug: "tigra-dam",
    name: "Tigra Dam",
    description:
      "Freshwater reservoir on the Sank River west of Gwalior, visited for lakeside views and sunset outings.",
    category: "VIEWPOINT",
    address: "Tighra Village, Gwalior District, Madhya Pradesh, India",
    latitude: 26.22292,
    longitude: 78.00177,
    images: [],
    tags: ["sample-dataset", "reservoir", "sunset", "day-trip"],
    estimatedPriceRange: null,
    openingHours: null,
    verification: {
      status: "verified",
      note: "Coordinates and village location verified; boating/entry prices omitted pending verification.",
    },
  },
  {
    slug: "maharaj-bada",
    name: "Maharaj Bada (Jayaji Chowk)",
    description:
      "Historic civic square in Lashkar framed by colonial-era buildings and bustling local markets.",
    category: "SHOPPING",
    address: "Maharaj Bada, Lashkar, Gwalior, Madhya Pradesh 474001, India",
    latitude: 26.199411,
    longitude: 78.14867,
    images: [],
    tags: ["sample-dataset", "square", "market", "lashkar"],
    estimatedPriceRange: null,
    openingHours: null,
    hasDiscount: true,
    discountPercent: 25,
    discountLabel: "25% OFF",
    discountDetails:
      "Sample deal: Up to 25% off seasonal handicrafts and textiles at participating market stalls.",
    verification: {
      status: "verified",
      note: "Coordinates and address verified.",
    },
  },
  {
    slug: "indian-coffee-house-station-road",
    name: "Indian Coffee House",
    description:
      "Long-standing cafe near Gwalior Junction serving filter coffee and classic South Indian snacks.",
    category: "CAFE",
    address:
      "Station Road, near Gwalior Railway Station, Daulatganj, Gwalior, Madhya Pradesh 474002, India",
    latitude: 26.2161,
    longitude: 78.1819,
    images: [],
    tags: ["sample-dataset", "cafe", "filter-coffee", "station-road"],
    estimatedPriceRange: null,
    openingHours: null,
    hasDiscount: true,
    discountPercent: 20,
    discountLabel: "20% OFF",
    discountDetails:
      "Sample deal: 20% off filter coffee and South Indian snack combos on weekday afternoons.",
    verification: {
      status: "approximate-coordinates",
      note: "Station Road address verified; coordinates reflect the Gwalior Junction Station Road area.",
    },
  },
  {
    slug: "bahadura-sweets-naya-bazaar",
    name: "Bahadura Sweets",
    description:
      "Historic sweet and snack shop in Naya Bazaar, widely known in Gwalior for laddoos and traditional savories.",
    category: "STREET_FOOD",
    address:
      "Lohiya Bazaar Road, near Bajaj Oli, Naya Bazaar, Lashkar, Gwalior, Madhya Pradesh 474001, India",
    latitude: 26.2155,
    longitude: 78.1795,
    images: [],
    tags: ["sample-dataset", "sweets", "local-food", "naya-bazaar"],
    estimatedPriceRange: null,
    openingHours: null,
    hasDiscount: true,
    discountPercent: 15,
    discountLabel: "15% OFF",
    discountDetails:
      "Sample deal: 15% off assorted laddoo boxes and festive packs on orders above ₹400.",
    verification: {
      status: "approximate-coordinates",
      note: "Street address verified; coordinates are approximate for the Naya Bazaar / Lashkar hub.",
    },
  },
  {
    slug: "sarafa-bazaar-food-street",
    name: "Sarafa Bazaar",
    description:
      "Traditional market lane in Daulat Ganj known for evening street food stalls and local snacks.",
    category: "STREET_FOOD",
    address:
      "Sarafa Bazaar, Daulat Ganj, Lashkar, Gwalior, Madhya Pradesh 474001, India",
    latitude: 26.2108,
    longitude: 78.1778,
    images: [],
    tags: ["sample-dataset", "street-food", "evening-market", "lashkar"],
    estimatedPriceRange: null,
    openingHours: null,
    hasDiscount: true,
    discountPercent: 10,
    discountLabel: "10% OFF",
    discountDetails:
      "Sample deal: 10% off evening street food platters at participating stalls.",
    verification: {
      status: "approximate-coordinates",
      note: "Market locality verified; coordinates represent the approximate Daulat Ganj / Sarafa Bazaar hub.",
    },
  },
];
