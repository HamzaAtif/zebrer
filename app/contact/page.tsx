import type { Metadata } from "next";
import { ContentPage } from "@/components/content-page";
import { siteConfig } from "@/lib/config";
export const metadata: Metadata = { title: "Contact" };
export default function Page() { const whatsapp = `https://wa.me/${siteConfig.whatsappNumber.replace(/\D/g, "")}`; return <ContentPage eyebrow="Customer support" title="Talk to Zebrer." intro="The WhatsApp number below is provisional and must be confirmed against the conflicting supplied reference before launch."><h2>WhatsApp</h2><p><a className="button button-primary" href={whatsapp} target="_blank" rel="noreferrer">Open provisional support chat</a></p><p>Do not include passwords, payment credentials, or unnecessary personal details in chat. Support hours and a public support email are pending owner confirmation.</p><h2>Social</h2><ul>{Object.values(siteConfig.social).filter((item) => item.url).map((item) => <li key={item.url}><a href={item.url} target="_blank" rel="noreferrer">{item.label}</a></li>)}</ul></ContentPage>; }

