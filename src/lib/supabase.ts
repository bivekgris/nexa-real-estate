import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { ListingType, Property, PublicAgent } from "./properties";
import { mediaUrl, type BannerInput, type BannerRecord, type MenuInput, type MenuRecord, type PageInput, type PageRecord } from "./site-content";

export type StaffRole = "admin" | "editor";
export type AppraisalStatus = "new" | "contacted" | "closed";
export type TransactionStatus = "pending" | "completed" | "cancelled";

export type TransactionInput = {
  client_name: string;
  property_address: string;
  agent_name: string;
  kind: "sale" | "lease";
  amount: number;
  transaction_date: string;
  status: TransactionStatus;
  notes: string;
};

export type TransactionRecord = TransactionInput & { id: string; updated_at: string };

export type ListingInput = {
  address: string;
  suburb: string;
  type: ListingType;
  category: Property["category"];
  price: string;
  description: string;
  bedrooms: number;
  bathrooms: number;
  car_spaces: number;
  image_url: string;
  published: boolean;
  listed_on: string;
};

export type ListingRecord = ListingInput & { id: string; updated_at: string };

export type ListingExtras = {
  agent_id: string | null;
  headline: string;
  land_area_sqm: number | null;
  calculator_price: number | null;
  gallery_urls: string[];
  floor_plan_urls: string[];
};

export type FullListingRecord = ListingRecord & ListingExtras;
export type AgentInput = PublicAgent & { owner_id: string | null; published: boolean };
export type AgentRecord = AgentInput & { id: string; updated_at: string };
export const listingSummary = "id,address,suburb,type,category,price,description,bedrooms,bathrooms,car_spaces,image_url,listed_on";

export type AppraisalInput = {
  kind: "sale" | "rental";
  property_location: string;
  requester_name: string;
  email: string;
  notes: string;
};

export type AppraisalRecord = AppraisalInput & {
  id: string;
  status: AppraisalStatus;
  created_at: string;
};

type Database = {
  public: {
    Tables: {
      listings: { Row: FullListingRecord; Insert: ListingInput & Partial<ListingExtras>; Update: Partial<ListingInput & ListingExtras>; Relationships: [] };
      agent_profiles: { Row: AgentRecord; Insert: AgentInput; Update: Partial<AgentInput>; Relationships: [] };
      appraisals: { Row: AppraisalRecord; Insert: AppraisalInput; Update: { status: AppraisalStatus }; Relationships: [] };
      transactions: { Row: TransactionRecord; Insert: TransactionInput; Update: Partial<TransactionInput>; Relationships: [] };
      home_banner: { Row: BannerRecord; Insert: BannerInput; Update: BannerInput; Relationships: [] };
      site_pages: { Row: PageRecord; Insert: PageInput; Update: Partial<PageInput>; Relationships: [] };
      site_menu_items: {
        Row: MenuRecord; Insert: MenuInput; Update: Partial<MenuInput>;
        Relationships: [{ foreignKeyName: "site_menu_items_page_id_fkey"; columns: ["page_id"]; isOneToOne: false; referencedRelation: "site_pages"; referencedColumns: ["id"] }];
      };
    };
    Views: Record<never, never>;
    Functions: {
      nexa_staff_role: { Args: never; Returns: StaffRole | null };
      nexa_listing_agent: { Args: { listing_id: string }; Returns: PublicAgent[] };
      nexa_related_listings: { Args: { target_listing_id: string }; Returns: FullListingRecord[] };
    };
  };
};

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
export const backendConfigured = Boolean(url && key?.startsWith("sb_publishable_"));
export const localBackend = url === "http://127.0.0.1:54321";

let browserClient: SupabaseClient<Database> | undefined;

export function getSupabase() {
  if (typeof window === "undefined" || !url || !key?.startsWith("sb_publishable_")) return null;
  browserClient ??= createClient<Database>(url, key);
  return browserClient;
}

export type NexaBackend = NonNullable<ReturnType<typeof getSupabase>>;

export function toProperty(row: Omit<ListingRecord, "updated_at" | "published">): Property {
  return {
    id: row.id,
    address: row.address,
    suburb: row.suburb,
    type: row.type,
    category: row.category,
    price: row.price,
    description: row.description,
    bedrooms: row.bedrooms,
    bathrooms: row.bathrooms,
    carSpaces: row.car_spaces,
    image: mediaUrl(row.image_url),
    imageDescription: row.image_url ? `Property at ${row.address}` : "",
    listedOn: row.listed_on,
  };
}

export function toPropertyDetail(row: FullListingRecord, agent: PublicAgent | null): Property {
  return {
    ...toProperty(row),
    details: {
      headline: row.headline,
      landArea: row.land_area_sqm,
      calculatorPrice: row.calculator_price,
      photos: (row.gallery_urls ?? []).map(mediaUrl).filter(Boolean),
      floorPlans: (row.floor_plan_urls ?? []).map(mediaUrl).filter(Boolean),
      agent: agent && { ...agent, photo_url: mediaUrl(agent.photo_url) },
    },
  };
}
