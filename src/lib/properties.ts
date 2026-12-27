export type ListingType = "buy" | "rent";

export type PublicAgent = { name: string; job_title: string; email: string; phone: string; bio: string; photo_url: string };

export type PropertyDetails = {
  headline: string;
  landArea: number | null;
  calculatorPrice: number | null;
  photos: string[];
  floorPlans: string[];
  agent: PublicAgent | null;
};

export type PropertyQuery = Partial<Record<"type" | "suburb" | "beds", string | string[]>>;
export type PropertyFilters = { type: ListingType | ""; suburb: string; minBeds: number };

export const bedroomOptions = [1, 2, 3, 4, 5];

export function parsePropertyFilters(query: PropertyQuery): PropertyFilters {
  const type = query.type === "buy" || query.type === "rent" ? query.type : "";
  const suburb = typeof query.suburb === "string" ? query.suburb.trim().slice(0, 60) : "";
  const minBeds = bedroomOptions.find((option) => String(option) === query.beds) ?? 0;

  return { type, suburb, minBeds };
}

export type Property = {
  id: string;
  address: string;
  suburb: string;
  type: ListingType;
  category: "House" | "Apartment";
  listedOn: string;
  price: string;
  description: string;
  bedrooms: number;
  bathrooms: number;
  carSpaces: number;
  image: string;
  imageDescription: string;
  details?: PropertyDetails;
};

export const properties: Property[] = [
  {
    id: "norwood-villa",
    address: "18 Wattle Lane",
    suburb: "Norwood",
    type: "buy",
    category: "House",
    listedOn: "2026-12-16",
    price: "$1,240,000",
    description: "A sandstone villa with a shaded veranda and native front garden. A central hallway connects the bedrooms to a rear living and dining area, with a separate sitting room at the front of the home.",
    bedrooms: 3,
    bathrooms: 2,
    carSpaces: 2,
    image: "/properties/norwood.jpg",
    imageDescription: "Sandstone villa with a front veranda and native garden",
  },
  {
    id: "henley-house",
    address: "42 Seabreeze Terrace",
    suburb: "Henley Beach",
    type: "buy",
    category: "House",
    listedOn: "2026-12-13",
    price: "$1,695,000",
    description: "A coastal home in limestone and timber, with full-height glazing facing the garden. The main bedrooms sit upstairs, while a ground-floor bedroom gives guests their own space.",
    bedrooms: 4,
    bathrooms: 3,
    carSpaces: 2,
    image: "/properties/henley.jpg",
    imageDescription: "Two-storey coastal house with pale stone and timber cladding",
  },
  {
    id: "bowden-apartment",
    address: "307 / 9 Foundry Lane",
    suburb: "Bowden",
    type: "rent",
    category: "Apartment",
    listedOn: "2026-12-15",
    price: "$650 per week",
    description: "An apartment in a brick building with a landscaped shared garden. The open-plan living area opens onto a private balcony, and the second bedroom sits apart from the main bedroom.",
    bedrooms: 2,
    bathrooms: 2,
    carSpaces: 1,
    image: "/properties/bowden.jpg",
    imageDescription: "Brick apartment building with steel-framed windows and garden beds",
  },
];

export function filterProperties(type: ListingType | "", suburb: string, minBeds = 0, source: readonly Property[] = properties) {
  const search = suburb.trim().toLowerCase();

  const matches = source.filter((property) => {
    const matchesType = type === "" || property.type === type;
    const matchesSuburb = property.suburb.toLowerCase().includes(search);

    return matchesType && matchesSuburb && property.bedrooms >= minBeds;
  });
  return matches.sort((first, second) => second.listedOn.localeCompare(first.listedOn));
}
