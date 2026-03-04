import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { eq, and } from "drizzle-orm";
import { z } from "zod/v4";
import { db } from "@/lib/db";
import { authenticateApiKey } from "@/lib/api-key-auth";
import { decryptSecret } from "@/lib/webhooks";
import { webhookEndpoints } from "@invitekit/db";

const testWebhookSchema = z.object({
  endpointId: z.string().uuid(),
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
    const parsed = testWebhookSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { status: "fail", message: "Validation failed", errors: parsed.error.issues },
        { status: 422 }
      );
    }

    const [endpoint] = await db
      .select()
      .from(webhookEndpoints)
      .where(
        and(
          eq(webhookEndpoints.id, parsed.data.endpointId),
          eq(webhookEndpoints.workspaceId, apiKeyAuth.workspaceId)
        )
      )
      .limit(1);

    if (!endpoint) {
      return NextResponse.json(
        { status: "fail", message: "Webhook endpoint not found" },
        { status: 404 }
      );
    }

    const testPayload = JSON.stringify({
      event: "test",
      data: { message: "This is a test webhook from InviteKit" },
      timestamp: new Date().toISOString(),
    });

    // SEC-008: decrypt the stored secret before using it for HMAC signing
    const rawSecret = decryptSecret(endpoint.secretHash);
    const signature = crypto
      .createHmac("sha256", rawSecret)
      .update(testPayload)
      .digest("hex");

    const response = await fetch(endpoint.url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-InviteKit-Signature": signature,
        "X-InviteKit-Timestamp": new Date().toISOString(),
      },
      body: testPayload,
      signal: AbortSignal.timeout(10000),
    });

    return NextResponse.json({
      status: "success",
      data: {
        delivered: response.ok,
        statusCode: response.status,
      },
    });
  } catch {
    return NextResponse.json({
      status: "success",
      data: {
        delivered: false,
        error: "Connection failed",
      },
    });
  }
}
