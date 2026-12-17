import type { Metadata } from "next";
import { StaffPortal } from "@/components/staff-portal";
import "./staff.css";

export const metadata: Metadata = { title: "Staff | NEXA", robots: { index: false, follow: false } };

export default function StaffPage() {
  return <main id="main" className="shell staff-page"><StaffPortal /></main>;
}
