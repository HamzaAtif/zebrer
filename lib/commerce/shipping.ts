import { AppError } from "@/lib/errors";
import { assertIntegerPkr } from "@/lib/commerce/money";

export interface ShippingZone {
  id: string;
  label: string;
  fee: number;
  provinces: string[];
  cities: string[];
  remote?: boolean;
  active?: boolean;
  freeShippingThreshold?: number | null;
  deliveryWindow?: string;
}

export const developmentShippingZones: ShippingZone[] = [
  { id: "karachi", label: "Karachi local", fee: 200, provinces: ["sindh"], cities: ["karachi"] },
  {
    id: "major",
    label: "Major cities",
    fee: 280,
    provinces: ["punjab", "sindh", "khyber pakhtunkhwa", "balochistan", "islamabad capital territory"],
    cities: ["lahore", "islamabad", "rawalpindi", "faisalabad", "multan", "peshawar", "quetta", "hyderabad"],
  },
  {
    id: "other",
    label: "Other serviceable cities",
    fee: 350,
    provinces: ["punjab", "sindh", "khyber pakhtunkhwa", "balochistan", "islamabad capital territory", "gilgit-baltistan", "azad kashmir"],
    cities: [],
  },
];

export const developmentFreeShippingThreshold = 7500;

export function normalizeLocation(value: string) {
  return value.trim().toLocaleLowerCase("en-PK").replace(/[.]/g, "").replace(/\s+/g, " ");
}

export function calculateShipping(
  province: string,
  city: string,
  subtotal: number,
  zones = developmentShippingZones,
  freeThreshold: number | null = developmentFreeShippingThreshold,
) {
  assertIntegerPkr(subtotal, "subtotal");
  const normalizedProvince = normalizeLocation(province);
  const normalizedCity = normalizeLocation(city);
  if (!normalizedProvince || !normalizedCity) throw new AppError("Province and city are required");

  const exact = zones.find((zone) => zone.cities.includes(normalizedCity));
  const fallback = zones.find((zone) => !zone.cities.length && zone.provinces.includes(normalizedProvince));
  const zone = exact || fallback;
  if (!zone) throw new AppError("This location is not in the approved serviceable-area list");
  const threshold = zone.freeShippingThreshold === undefined ? freeThreshold : zone.freeShippingThreshold;
  const fee = threshold !== null && subtotal >= threshold ? 0 : zone.fee;
  if (fee > 0) assertIntegerPkr(fee, "shipping fee");
  return { zoneId: zone.id, zoneLabel: zone.label, fee, draft: true };
}
