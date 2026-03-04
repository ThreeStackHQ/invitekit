import { NextRequest, NextResponse } from "next/server";
import { eq, and } from "drizzle-orm";
import { z } from "zod/v4";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { getStripe } from "@/lib/stripe";
import { subscriptions, workspaceMembers } from "@invitekit/db";

const PRICE_IDS: Record<string, string | undefined> = {
  indie: process.env.STRIPE_INDIE_PRICE_ID,
  pro: process.env.STRIPE_PRO_PRICE_ID,
};

const checkoutSchema = z.object({
  workspaceId: z.string().uuid(),
  plan: z.enum(["indie", "pro"]),
});

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
      { status: "fail", message: "Unauthorized" },
      { status: 401 }
    );
  }

  try {
    const body: unknown = await req.json();
    const parsed = checkoutSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { status: "fail", message: "Validation failed", errors: parsed.error.issues },
        { status: 422 }
      );
    }

    // SEC-011: scope membership query to both workspaceId AND userId to prevent IDOR
    const membership = await db
      .select()
      .from(workspaceMembers)
      .where(
        and(
          eq(workspaceMembers.workspaceId, parsed.data.workspaceId),
          eq(workspaceMembers.userId, session.user!.id)
        )
      )
      .limit(1);

    if (
      membership.length === 0 ||
      (membership[0].role !== "owner" && membership[0].role !== "admin")
    ) {
      return NextResponse.json(
        { status: "fail", message: "Forbidden" },
        { status: 403 }
      );
    }

    const priceId = PRICE_IDS[parsed.data.plan];
    if (!priceId) {
      return NextResponse.json(
        { status: "fail", message: "Price not configured" },
        { status: 400 }
      );
    }

    const [sub] = await db
      .select()
      .from(subscriptions)
      .where(eq(subscriptions.workspaceId, parsed.data.workspaceId))
      .limit(1);

    let customerId = sub?.stripeCustomerId;

    if (!customerId) {
      const customer = await getStripe().customers.create({
        email: session.user.email ?? undefined,
        metadata: {
          workspaceId: parsed.data.workspaceId,
          userId: session.user.id,
        },
      });
      customerId = customer.id;

      if (sub) {
        await db
          .update(subscriptions)
          .set({ stripeCustomerId: customerId })
          .where(eq(subscriptions.workspaceId, parsed.data.workspaceId));
      }
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

    const checkoutSession = await getStripe().checkout.sessions.create({
      customer: customerId,
      mode: "subscription",
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${appUrl}/dashboard?billing=success`,
      cancel_url: `${appUrl}/dashboard?billing=cancel`,
      metadata: {
        workspaceId: parsed.data.workspaceId,
        plan: parsed.data.plan,
      },
    });

    return NextResponse.json({
      status: "success",
      data: { url: checkoutSession.url },
    });
  } catch (err) {
    console.error("Stripe checkout error:", err);
    return NextResponse.json(
      { status: "fail", message: "Internal server error" },
      { status: 500 }
    );
  }
}
