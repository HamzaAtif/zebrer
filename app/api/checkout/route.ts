import { NextResponse } from "next/server";
import { checkoutSchema } from "@/lib/validation";
import { requireAppCheck, requireVerifiedUser } from "@/lib/server/auth";
import { errorResponse } from "@/lib/server/error-response";
import { createOrder } from "@/lib/server/orders";
import { queueOrderEmails } from "@/lib/server/email";
import { logServerError } from "@/lib/server/log";
import { assertRateLimit } from "@/lib/server/rate-limit";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    await requireAppCheck(request);
    const user = await requireVerifiedUser(request);
    assertRateLimit("checkout", user.uid, 10, 10 * 60 * 1000);
    const input = checkoutSchema.parse(await request.json());
    const result = await createOrder(user, input);
    // The order is already recorded, so a notification failure must not fail the response.
    queueOrderEmails(result.order).catch((error: unknown) => logServerError(`checkout.email:${result.order.orderNumber}`, error));
    return NextResponse.json(result, { status: result.duplicate ? 200 : 201 });
  } catch (error) {
    // The checkout client branches on the raw AUTH_REQUIRED code, so codes stay verbatim.
    return errorResponse("checkout", error, { fallbackMessage: "Unable to create order" });
  }
}
