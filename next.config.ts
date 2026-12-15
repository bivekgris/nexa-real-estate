import type { NextConfig } from "next";

const config: NextConfig = process.env.NEXA_GITHUB_PAGES === "true"
  ? {
      output: "export",
      basePath: process.env.NEXT_PUBLIC_NEXA_BASE_PATH ?? "",
      trailingSlash: true,
      images: { unoptimized: true },
    }
  : {};

export default config;
