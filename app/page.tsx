import Image from "next/image";
import Link from "next/link";
import { Countdown } from "@/components/countdown";
import { ProductCard } from "@/components/product-card";
import { isCampaignActive } from "@/lib/commerce/promotion";
import { getPublicStore } from "@/lib/server/public-store";

const categoryImages: Record<string, string> = {
  "drop-shoulders": "/images/development/drop-black.png",
  "baggy-trousers": "/images/development/hero.png",
  "imported-shirts": "/images/development/overshirt-sand.png",
  "minimal-shirts": "/images/development/overshirt-sand.png",
  "baggy-clothing": "/images/development/hero.png",
};
const fallbackCategories = [
  { title: "Drop shoulders", href: "/collections/drop-shoulders", image: "/images/development/drop-black.png", index: "01" },
  { title: "Baggy trousers", href: "/collections/baggy-trousers", image: "/images/development/hero.png", index: "02" },
  { title: "Imported shirts", href: "/collections/imported-shirts", image: "/images/development/overshirt-sand.png", index: "03" },
  { title: "New drop", href: "/new-drops", image: "/images/development/hero.png", index: "04" },
];

export const revalidate = 60;

export default async function Home() {
  const store = await getPublicStore();
  const home = store.content.find((entry) => entry.id === "home");
  const activeCampaign = store.campaigns.find((campaign) => campaign.published && isCampaignActive(campaign, new Date(store.serverNow)));
  const categories = store.categories.length ? [...store.categories.slice(0, 3).map((category, index) => ({ title: category.label, href: `/collections/${category.slug}`, image: categoryImages[category.slug] || "/images/development/hero.png", index: `0${index + 1}` })), { title: "New drop", href: "/new-drops", image: "/images/development/hero.png", index: "04" }] : fallbackCategories;
  return (
    <main>
      <section className="hero">
        <Image src="/images/development/hero.png" alt="Development campaign image of three South Asian men in dark oversized streetwear" fill loading="eager" sizes="100vw" />
        <div className="hero-scrim" />
        <div className="hero-copy"><p className="eyebrow">{home?.heroEyebrow || "Zebrer · Pakistan · Development campaign"}</p><h1>{home?.heroTitle || "Wear Your Story"}</h1><p>{home?.heroBody || "Quiet confidence. Generous volume. Clothes made to hold their ground."}</p><div className="button-row"><Link className="button button-primary" href={home?.primaryCtaHref || "/new-drops"}>{home?.primaryCtaLabel || "Shop new drop"}</Link><Link className="button button-ghost" href="/collections/baggy-trousers">Shop trousers</Link></div></div>
        <p className="hero-note">Original AI-generated development photography · replace or approve before launch</p>
      </section>
      <section className="intro-band"><p>Built for movement</p><h2>Streetwear with room for the person inside it.</h2><p>Zebrer is developing a restrained wardrobe of oversized shirts, drop shoulders, and baggy trousers for Pakistan.</p></section>
      <section className="category-section page-shell"><div className="section-heading"><div><p className="eyebrow">Choose your volume</p><h2>Shop by category</h2></div><Link href="/shop">View every piece <span aria-hidden="true">↗</span></Link></div><div className="category-grid">{categories.map((category) => <Link className="category-card" href={category.href} key={category.href}><Image src={category.image} alt="" fill sizes="(max-width: 720px) 100vw, 50vw" /><span className="category-index">{category.index}</span><span className="category-title">{category.title} <b aria-hidden="true">↗</b></span></Link>)}</div></section>
      {activeCampaign && <section className="campaign-section"><div><p className="eyebrow">Server-timed campaign</p><h2>{activeCampaign.name}</h2><p>{activeCampaign.banner || "Sale pricing is derived from stored compare-at and current integer-PKR values. This clock ends once and never restarts per visitor."}</p><Link className="button button-primary" href="/sale">Explore sale pieces</Link></div>{activeCampaign.countdownVisible && <Countdown endsAt={activeCampaign.endsAt} serverNow={store.serverNow} />}</section>}
      <section className="product-section page-shell"><div className="section-heading"><div><p className="eyebrow">First studies</p><h2>New drop</h2></div><Link href="/new-drops">See the full drop <span aria-hidden="true">↗</span></Link></div><div className="product-grid">{store.products.filter((product) => product.tags.includes("new")).slice(0, 4).map((product) => <ProductCard key={product.id} product={product} />)}</div></section>
      <section className="lookbook-feature page-shell"><div className="lookbook-copy"><p className="eyebrow">Look 001 · Development editorial</p><h2>After dark,<br />volume speaks.</h2><p>One restrained palette. Three silhouettes. Built to layer without losing shape.</p><Link className="button button-secondary" href="/lookbook">Enter the lookbook</Link></div><Link className="lookbook-image" href="/products/midnight-drop-shoulder"><Image src="/images/development/hero.png" alt="Development lookbook scene of men wearing dark relaxed silhouettes" fill sizes="(max-width: 900px) 100vw, 60vw" /><span>Shop this look ↗</span></Link></section>
      <section className="fit-callout"><p className="eyebrow">M · L · XL</p><h2>The right kind of oversized.</h2><p>Compare garment measurements in inches and centimeters. Production measurements are pending final SKU approval.</p><Link href="/fit-guide">Open the fit guide <span aria-hidden="true">↗</span></Link></section>
      <section className="trust-strip" aria-label="Store commitments"><div><strong>COD only</strong><span>Pay the courier on delivery</span></div><div><strong>Serviceable Pakistan addresses</strong><span>Final courier coverage pending approval</span></div><div><strong>Server-checked totals</strong><span>Prices and stock are revalidated</span></div><div><strong>Human confirmation</strong><span>WhatsApp opens only when you choose</span></div></section>
    </main>
  );
}
