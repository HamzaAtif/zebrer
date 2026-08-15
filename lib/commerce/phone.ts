import { AppError } from "@/lib/errors";

export function normalizePakistanPhone(value: string) {
  const compact = value.trim().replace(/[\s()-]/g, "");
  let digits = compact.replace(/^\+/, "");
  if (digits.startsWith("0092")) digits = digits.slice(2);
  if (digits.startsWith("0")) digits = `92${digits.slice(1)}`;
  else if (digits.startsWith("3")) digits = `92${digits}`;
  if (!/^923\d{9}$/.test(digits)) {
    throw new AppError("Enter a valid Pakistani mobile number");
  }
  return `+${digits}`;
}

