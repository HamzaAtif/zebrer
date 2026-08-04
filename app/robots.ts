import type { MetadataRoute } from "next";
import { siteConfig } from "@/lib/config";
export default function robots(): MetadataRoute.Robots { return { rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/account", "/checkout", "/order", "/api"] }], sitemap: `${siteConfig.siteUrl}/sitemap.xml`, host: siteConfig.siteUrl }; }

