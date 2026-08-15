import { describe, expect, it } from "vitest";
import { z } from "zod";
import { products } from "@/lib/catalog";
import { calculateCheckout } from "@/lib/commerce/checkout";
import { AppError, codedError } from "@/lib/errors";
import { errorResponse } from "@/lib/server/error-response";

const customer = { fullName: "Ahsan Khan", email: "ahsan@example.com", mobile: "03261154801", whatsapp: "+923261154801", province: "Sindh", city: "Karachi", address: "House 12, Street 4, Karachi" };

describe("route error responses", () => {
  it("keeps the status and message of a deliberate application error", async () => {
    const response = errorResponse("test", new AppError("Coupon is not valid"));
    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({ error: "Coupon is not valid" });
  });

  it("maps coded errors to their public message and status", async () => {
    const response = errorResponse("test", codedError("ADMIN_REQUIRED", 403), { publicMessages: { ADMIN_REQUIRED: "Administrator access required" } });
    expect(response.status).toBe(403);
    await expect(response.json()).resolves.toEqual({ error: "Administrator access required" });
  });

  it("reports validation issues with a 400", async () => {
    const parsed = z.object({ quantity: z.number().min(1, "Quantity must be at least 1") }).safeParse({ quantity: 0 });
    const response = errorResponse("test", parsed.error);
    expect(response.status).toBe(400);
    expect((await response.json()).error).toBe("Quantity must be at least 1");
  });

  it("hides unexpected failures behind a generic 500", async () => {
    const response = errorResponse("test", new Error("Firestore socket closed: project zebrer-prod"), { fallbackMessage: "Unable to create order" });
    expect(response.status).toBe(500);
    await expect(response.json()).resolves.toEqual({ error: "Unable to create order" });
  });

  it("answers a rejected checkout with the shopper-facing reason rather than a 500", async () => {
    const product = products[0];
    let response: Response | null = null;
    try {
      calculateCheckout([{ productId: product.id, variantId: product.variants[0].id, quantity: 10 }], customer, products, { [product.variants[0].id]: 1 });
    } catch (error) {
      response = errorResponse("test", error, { fallbackMessage: "Unable to create order" });
    }
    expect(response?.status).toBe(400);
    expect((await response?.json()).error).toContain("stock");
  });
});
