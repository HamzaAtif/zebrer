export function createOrderNumber(prefix = "ZBR", now = new Date()) {
  const month = now.toISOString().slice(0, 7).replace("-", "");
  const suffix = crypto.randomUUID().replace(/-/g, "").slice(0, 6).toUpperCase();
  return `${prefix}-${month}-${suffix}`;
}
