export interface CampaignWindow {
  startsAt: string;
  endsAt: string;
}

export function isCampaignActive(campaign: CampaignWindow, now = new Date()) {
  const start = Date.parse(campaign.startsAt);
  const end = Date.parse(campaign.endsAt);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return false;
  const instant = now.getTime();
  return instant >= start && instant < end;
}

export function countdownParts(endsAt: string, now = new Date()) {
  const remaining = Math.max(0, Date.parse(endsAt) - now.getTime());
  const totalSeconds = Math.floor(remaining / 1000);
  return {
    expired: remaining <= 0,
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
  };
}

export function karachiDateTime(iso: string) {
  return new Intl.DateTimeFormat("en-PK", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Karachi",
  }).format(new Date(iso));
}

