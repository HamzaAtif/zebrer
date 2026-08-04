import Link from "next/link";
import { siteConfig } from "@/lib/config";

export function SiteFooter() {
  const socials = Object.values(siteConfig.social).filter((item) => item.url);
  return (
    <footer className="site-footer">
      <div className="footer-mark"><span>Z</span><h2>ZEBRER</h2><p>Wear Your Story</p></div>
      <div><p className="footer-label">Shop</p><Link href="/new-drops">New drop</Link><Link href="/shop">All pieces</Link><Link href="/sale">Sale</Link><Link href="/fit-guide">Fit guide</Link></div>
      <div><p className="footer-label">Information</p><Link href="/about">About</Link><Link href="/contact">Contact</Link><Link href="/shipping-returns">Shipping & returns</Link><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link></div>
      <div><p className="footer-label">Follow</p>{socials.map((item) => <a key={item.url} href={item.url} target="_blank" rel="noreferrer" aria-label={`Visit Zebrer on ${item.label} (opens in a new tab)`}>{item.label}</a>)}</div>
      <div className="footer-bottom"><span>© {new Date().getFullYear()} Zebrer</span><span>Pakistan · PKR · Cash on Delivery</span><span>Development build</span></div>
    </footer>
  );
}

