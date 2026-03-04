import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { getStripe } from "@/lib/stripe";
import { subscriptions } from "@invitekit/db";

export async function POST(req: NextRequest) {
  const body = await req.text();
  const signature = req.headers.get("stripe-signature");

  if (!signature || !process.env.STRIPE_WEBHOOK_SECRET) {
    return NextResponse.json(
      { status: "fail", message: "Missing signature" },
      { status: 400 }
    );
  }

  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET
    );
  } catch {
    return NextResponse.json(
      { status: "fail", message: "Invalid signature" },
      { status: 400 }
    );
  }

  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object as Stripe.Checkout.Session;
      const workspaceId = session.metadata?.workspaceId;
      const plan = session.metadata?.plan as "indie" | "pro" | undefined;

      if (workspaceId && plan) {
        await db
          .update(subscriptions)
          .set({
            stripeCustomerId: session.customer as string,
            stripeSubscriptionId: session.subscription as string,
            plan,
            status: "active",
            updatedAt: new Date(),
          })
          .where(eq(subscriptions.workspaceId, workspaceId));
      }
      break;
    }

    case "customer.subscription.updated": {
      const sub = event.data.object as Stripe.Subscription;
      const customerId = typeof sub.customer === "string" ? sub.customer : (sub.customer as unknown as { id: string }).id;

      const [existing] = await db
        .select()
        .from(subscriptions)
        .where(eq(subscriptions.stripeCustomerId, customerId))
        .limit(1);

      if (existing) {
        const statusMap: Record<string, "active" | "canceled" | "past_due" | "incomplete"> = {
          active: "active",
          canceled: "canceled",
          past_due: "past_due",
          incomplete: "incomplete",
        };

        const subData = sub as unknown as Record<string, unknown>;
        const periodEnd = typeof subData.current_period_end === "number"
          ? new Date(subData.current_period_end * 1000)
          : null;

        await db
          .update(subscriptions)
          .set({
            status: statusMap[sub.status] ?? "active",
            ...(periodEnd && { periodEnd }),
            updatedAt: new Date(),
          })
          .where(eq(subscriptions.id, existing.id));
      }
      break;
    }

    case "customer.subscription.deleted": {
      const sub = event.data.object as Stripe.Subscription;
      const customerId = typeof sub.customer === "string" ? sub.customer : (sub.customer as unknown as { id: string }).id;

      await db
        .update(subscriptions)
        .set({
          plan: "free",
          status: "canceled",
          stripeSubscriptionId: null,
          updatedAt: new Date(),
        })
        .where(eq(subscriptions.stripeCustomerId, customerId));
      break;
    }
  }

  return NextResponse.json({ received: true });
}
