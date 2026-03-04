import crypto from "crypto";
import { and, eq } from "drizzle-orm";
import { db } from "./db";
import { webhookEndpoints } from "@invitekit/db";

export type WebhookEvent =
  | "invite.sent"
  | "invite.accepted"
  | "invite.expired"
  | "invite.revoked";

export const WEBHOOK_EVENTS: WebhookEvent[] = [
  "invite.sent",
  "invite.accepted",
  "invite.expired",
  "invite.revoked",
];

interface WebhookPayload {
  event: WebhookEvent;
  data: Record<string, unknown>;
  timestamp: string;
}

function getEncryptionKey(): Buffer {
  const secret = process.env.INVITE_SECRET;
  if (!secret) throw new Error("INVITE_SECRET is required");
  return crypto.createHash("sha256").update(secret).digest();
}

export function encryptSecret(plaintext: string): string {
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, encrypted]).toString("base64");
}

export function decryptSecret(ciphertext: string): string {
  const key = getEncryptionKey();
  const buf = Buffer.from(ciphertext, "base64");
  const iv = buf.subarray(0, 12);
  const tag = buf.subarray(12, 28);
  const encrypted = buf.subarray(28);
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(tag);
  return decipher.update(encrypted) + decipher.final("utf8");
}

function signPayload(payload: string, secret: string): string {
  return crypto.createHmac("sha256", secret).update(payload).digest("hex");
}

export function verifyWebhookSignature(
  payload: string,
  signature: string,
  secret: string
): boolean {
  const expected = signPayload(payload, secret);
  const expectedBuf = Buffer.from(expected, "hex");
  const signatureBuf = Buffer.from(signature, "hex");

  if (expectedBuf.length !== signatureBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuf, signatureBuf);
}

async function deliverWebhook(
  url: string,
  payload: WebhookPayload,
  secret: string
): Promise<boolean> {
  const body = JSON.stringify(payload);
  const signature = signPayload(body, secret);
  const delays = [5000, 15000, 45000];

  for (let attempt = 0; attempt <= 3; attempt++) {
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-InviteKit-Signature": signature,
          "X-InviteKit-Timestamp": payload.timestamp,
        },
        body,
        signal: AbortSignal.timeout(10000),
      });

      if (response.ok) {
        return true;
      }
    } catch {
      // Retry on network error
    }

    if (attempt < 3) {
      await new Promise((resolve) => setTimeout(resolve, delays[attempt]));
    }
  }

  return false;
}

export async function dispatchWebhookEvent(
  workspaceId: string,
  event: WebhookEvent,
  data: Record<string, unknown>
): Promise<void> {
  const endpoints = await db
    .select()
    .from(webhookEndpoints)
    .where(
      and(
        eq(webhookEndpoints.workspaceId, workspaceId),
        eq(webhookEndpoints.active, true)
      )
    );

  const payload: WebhookPayload = {
    event,
    data,
    timestamp: new Date().toISOString(),
  };

  const deliveryPromises = endpoints
    .filter((ep) => ep.events.includes(event))
    .map((ep) => {
      const rawSecret = decryptSecret(ep.secretHash);
      return deliverWebhook(ep.url, payload, rawSecret).catch(() => false);
    });

  await Promise.allSettled(deliveryPromises);
}
