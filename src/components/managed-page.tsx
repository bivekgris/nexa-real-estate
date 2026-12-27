"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { pageSlug, type PageInput } from "@/lib/site-content";
import { backendConfigured, getSupabase } from "@/lib/supabase";

type PageResult = { slug: string; page: Pick<PageInput, "title" | "summary" | "body"> | null; failed: boolean };

export function ManagedPage() {
  const params = useSearchParams();
  const slug = params.get("page") ?? "";
  const valid = backendConfigured && slug.length <= 80 && pageSlug.test(slug);
  const [result, setResult] = useState<PageResult>();
  const active = result?.slug === slug ? result : undefined;

  useEffect(() => {
    const client = getSupabase();
    if (!client || !valid) return;
    const controller = new AbortController();
    void client.from("site_pages").select("title,summary,body").eq("slug", slug).eq("published", true)
      .abortSignal(controller.signal).maybeSingle().then(({ data, error }) => {
        if (!controller.signal.aborted) setResult({ slug, page: data, failed: Boolean(error) });
      });
    return () => controller.abort();
  }, [slug, valid]);

  if (valid && !active) return <p role="status">Loading page…</p>;

  return (
    <>
      <Link className="appraisal-back" href="/">← Back to NEXA</Link>
      <h1 className="information-heading">{active?.page?.title ?? (active?.failed ? "Page temporarily unavailable" : "Page not found")}</h1>
      {active?.page?.summary && <p className="managed-summary">{active.page.summary}</p>}
      {active?.page && (
        <div className="managed-body">
          {active.page.body.split(/\r?\n(?:[ \t]*\r?\n)+/).map((paragraph, index) => <p key={index}>{paragraph}</p>)}
        </div>
      )}
    </>
  );
}
