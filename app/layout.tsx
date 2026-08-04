import type { Metadata, Viewport } from "next";
import { Providers } from "@/components/providers";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { siteConfig } from "@/lib/config";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.siteUrl),
  title: { default: "ZEBRER — Wear Your Story", template: "%s — ZEBRER" },
  description: siteConfig.description,
  applicationName: "Zebrer",
  alternates: { canonical: "/" },
  openGraph: { type: "website", siteName: "Zebrer", title: "ZEBRER — Wear Your Story", description: siteConfig.description, locale: "en_PK", images: [{ url: "/og.png", width: 1200, height: 630, alt: "Zebrer — Wear Your Story" }] },
  twitter: { card: "summary_large_image", title: "ZEBRER — Wear Your Story", description: siteConfig.description, images: ["/og.png"] },
};

export const viewport: Viewport = { colorScheme: "dark", themeColor: "#0b0b0a", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const organization = { "@context": "https://schema.org", "@type": "Organization", name: "Zebrer", url: siteConfig.siteUrl, sameAs: Object.values(siteConfig.social).filter((item) => item.url).map((item) => item.url) };
  return <html lang="en" data-scroll-behavior="smooth"><body><a className="skip-link" href="#main-content">Skip to content</a><Providers><SiteHeader /><div id="main-content">{children}</div><SiteFooter /></Providers><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organization).replace(/</g, "\\u003c") }} /></body></html>;
}
