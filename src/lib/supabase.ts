import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { ListingType, Property } from "./properties";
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
      listings: { Row: ListingRecord; Insert: ListingInput; Update: Partial<ListingInput>; Relationships: [] };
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
    Functions: { nexa_staff_role: { Args: never; Returns: StaffRole | null } };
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

export function toProperty(row: ListingRecord): Property {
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
