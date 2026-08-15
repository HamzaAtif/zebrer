import { NextResponse } from "next/server";
import { apiErrorResponse } from "@/lib/server/api-response";
import { checkoutSchema } from "@/lib/validation";
import { requireAppCheck, requireVerifiedUser } from "@/lib/server/auth";
import { createOrder } from "@/lib/server/orders";
import { queueOrderEmails } from "@/lib/server/email";
import { assertRateLimit } from "@/lib/server/rate-limit";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    await requireAppCheck(request);
    const user = await requireVerifiedUser(request);
    assertRateLimit("checkout", user.uid, 10, 10 * 60 * 1000);
    const input = checkoutSchema.parse(await request.json());
    const result = await createOrder(user, input);
    queueOrderEmails(result.order).catch(() => undefined);
    return NextResponse.json(result, { status: result.duplicate ? 200 : 201 });
  } catch (error) {
    return apiErrorResponse(error, { fallback: "Unable to create order" });
  }
}
