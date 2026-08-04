export const siteConfig = {
  name: "ZEBRER",
  tagline: "Wear Your Story",
  description: "Dark, considered streetwear for Pakistan. Cash on Delivery at launch.",
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  whatsappNumber: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "+923261154801",
  email: process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "",
  social: {
    instagram: { label: "ZebrerOfficial", url: "https://www.instagram.com/zebrerofficial/" },
    facebook: { label: "Facebook", url: "https://www.facebook.com/profile.php?id=61593016344281" },
    youtube: { label: "YouTube", url: "https://www.youtube.com/channel/UC7Nbjri2UuU5nx3iUKbjj0g" },
    linkedin: { label: "LinkedIn", url: "https://www.linkedin.com/in/billionaire-s-contents-311a32315/" },
    tiktok: { label: "TikTok", url: "" },
  },
  campaign: {
    id: "development-august-drop",
    name: "August Development Drop",
    startsAt: "2026-08-01T00:00:00.000Z",
    endsAt: "2026-08-31T18:59:59.000Z",
  },
} as const;

export const isFirebaseClientConfigured = Boolean(
  process.env.NEXT_PUBLIC_FIREBASE_API_KEY &&
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID &&
    process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
);

