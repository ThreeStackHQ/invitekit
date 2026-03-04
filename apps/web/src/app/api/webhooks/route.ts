import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { eq } from "drizzle-orm";
import { z } from "zod/v4";
import { db } from "@/lib/db";
import { authenticateApiKey } from "@/lib/api-key-auth";
import { encryptSecret } from "@/lib/webhooks";
import { webhookEndpoints } from "@invitekit/db";

const WEBHOOK_EVENTS = [
  "invite.sent",
  "invite.accepted",
  "invite.expired",
  "invite.revoked",
] as const;

const createWebhookSchema = z.object({
  url: z.url(),
  events: z.array(z.enum(WEBHOOK_EVENTS)).min(1),
});

export async function POST(req: NextRequest) {
  const apiKeyAuth = await authenticateApiKey(req);
  if (!apiKeyAuth) {
    return NextResponse.json(
      { status: "fail", message: "Invalid or missing API key" },
      { status: 401 }
    );
  }

  try {
    const body: unknown = await req.json();
    const parsed = createWebhookSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { status: "fail", message: "Validation failed", errors: parsed.error.issues },
        { status: 422 }
      );
    }

    const secret = crypto.randomBytes(32).toString("hex");

    // SEC-008: store the webhook secret encrypted at rest (AES-256-GCM via INVITE_SECRET key)
    const [endpoint] = await db
      .insert(webhookEndpoints)
      .values({
        workspaceId: apiKeyAuth.workspaceId,
        url: parsed.data.url,
        secretHash: encryptSecret(secret),
        events: parsed.data.events as string[],
        active: true,
      })
      .returning();

    return NextResponse.json(
      {
        status: "success",
        data: {
          id: endpoint.id,
          url: endpoint.url,
          events: endpoint.events,
          active: endpoint.active,
          secret,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Create webhook error:", err);
    return NextResponse.json(
      { status: "fail", message: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  const apiKeyAuth = await authenticateApiKey(req);
  if (!apiKeyAuth) {
    return NextResponse.json(
      { status: "fail", message: "Invalid or missing API key" },
      { status: 401 }
    );
  }

  const endpoints = await db
    .select({
      id: webhookEndpoints.id,
      url: webhookEndpoints.url,
      events: webhookEndpoints.events,
      active: webhookEndpoints.active,
      createdAt: webhookEndpoints.createdAt,
    })
    .from(webhookEndpoints)
    .where(eq(webhookEndpoints.workspaceId, apiKeyAuth.workspaceId));

  return NextResponse.json({
    status: "success",
    data: endpoints,
  });
}
