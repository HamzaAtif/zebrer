import type { Metadata } from "next";
import { ContentPage } from "@/components/content-page";
import { formatPkr } from "@/lib/commerce/money";
import { developmentFreeShippingThreshold, developmentShippingZones } from "@/lib/commerce/shipping";
export const metadata: Metadata = { title: "Shipping & Returns" };
export default function Page() { return <ContentPage eyebrow="Draft launch policy" title="Shipping with clarity." intro="These rates are editable development values, not a courier promise. Final service areas, delivery windows, COD coverage, RTO costs, exchanges, and returns require owner and courier approval."><h2>Development shipping rates</h2><div className="table-wrap"><table><thead><tr><th>Zone</th><th>Draft fee</th></tr></thead><tbody>{developmentShippingZones.map((zone) => <tr key={zone.id}><th>{zone.label}</th><td>{formatPkr(zone.fee)}</td></tr>)}</tbody></table></div><p>Development free-shipping threshold: {formatPkr(developmentFreeShippingThreshold)}. Unknown or unsupported cities are flagged rather than charged a guessed fee.</p><h2>Returns and exchanges</h2><p>A final window, eligibility rules, hygiene conditions, reverse-shipping responsibility, return address, and refund/COD settlement process must be approved before launch. Until then, this page must not be treated as a public offer.</p></ContentPage>; }

