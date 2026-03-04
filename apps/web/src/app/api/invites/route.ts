import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { eq, and, count, gte } from "drizzle-orm";
import { z } from "zod/v4";
import { Resend } from "resend";
import { db } from "@/lib/db";
import { authenticateApiKey, getWorkspacePlan, getWorkspace } from "@/lib/api-key-auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { dispatchWebhookEvent } from "@/lib/webhooks";
import { escapeHtml } from "@/lib/escape";
import { inviteRequests, auditLogs } from "@invitekit/db";

// SEC-009: no hardcoded fallback — INVITE_SECRET must be set (validated by env.ts at startup)
function getInviteSecret(): string {
  const secret = process.env.INVITE_SECRET;
  if (!secret) throw new Error("INVITE_SECRET is not configured");
  return secret;
}

const PLAN_LIMITS: Record<string, number> = {
  free: 5,
  indie: Infinity,
  pro: Infinity,
};

const createInviteSchema = z.object({
  email: z.email(),
  role: z.enum(["admin", "member", "viewer"]).default("member"),
});

export async function POST(req: NextRequest) {
  const apiKeyAuth = await authenticateApiKey(req);
  if (!apiKeyAuth) {
    return NextResponse.json(
      { status: "fail", message: "Invalid or missing API key" },
      { status: 401 }
    );
  }

  const rateCheck = checkRateLimit(apiKeyAuth.workspaceId);
  if (!rateCheck.allowed) {
    return NextResponse.json(
      {
        status: "fail",
        message: "Rate limit exceeded",
        retryAfterMs: rateCheck.resetMs,
      },
      {
        status: 429,
        headers: { "Retry-After": String(Math.ceil(rateCheck.resetMs / 1000)) },
      }
    );
  }

  try {
    const body: unknown = await req.json();
    const parsed = createInviteSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { status: "fail", message: "Validation failed", errors: parsed.error.issues },
        { status: 422 }
      );
    }

    const sub = await getWorkspacePlan(apiKeyAuth.workspaceId);
    const plan = sub?.plan ?? "free";
    const limit = PLAN_LIMITS[plan] ?? 5;

    if (limit !== Infinity) {
      const monthStart = new Date();
      monthStart.setDate(1);
      monthStart.setHours(0, 0, 0, 0);

      const [{ value: sentCount }] = await db
        .select({ value: count() })
        .from(inviteRequests)
        .where(
          and(
            eq(inviteRequests.workspaceId, apiKeyAuth.workspaceId),
            gte(inviteRequests.createdAt, monthStart)
          )
        );

      if (sentCount >= limit) {
        return NextResponse.json(
          {
            status: "fail",
            message: `Monthly invite limit reached (${limit}). Upgrade your plan.`,
          },
          { status: 403 }
        );
      }
    }

    const nonce = crypto.randomBytes(32).toString("hex");
    const tokenHash = await bcrypt.hash(nonce, 10);

    const expiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000);

    const token = jwt.sign(
      {
        email: parsed.data.email,
        workspaceId: apiKeyAuth.workspaceId,
        role: parsed.data.role,
        nonce,
      },
      getInviteSecret(),
      { expiresIn: "48h" }
    );

    const [invite] = await db
      .insert(inviteRequests)
      .values({
        workspaceId: apiKeyAuth.workspaceId,
        email: parsed.data.email.toLowerCase(),
        role: parsed.data.role,
        tokenHash,
        expiresAt,
      })
      .returning();

    const workspace = await getWorkspace(apiKeyAuth.workspaceId);
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const acceptUrl = `${appUrl}/invites/${token}`;

    if (process.env.RESEND_API_KEY) {
      const resend = new Resend(process.env.RESEND_API_KEY);
      // SEC-012: escape user-controlled data before interpolating into HTML
      const safeWorkspaceName = escapeHtml(workspace?.name ?? "a workspace");
      const safeRole = escapeHtml(parsed.data.role);
      await resend.emails.send({
        from: "InviteKit <invites@invitekit.dev>",
        to: parsed.data.email,
        subject: `You've been invited to join ${safeWorkspaceName}`,
        html: `
          <div style="font-family: sans-serif; max-width: 500px; margin: 0 auto;">
            <h2>You're invited!</h2>
            <p>You've been invited to join <strong>${safeWorkspaceName}</strong> as a <strong>${safeRole}</strong>.</p>
            <p><a href="${acceptUrl}" style="display: inline-block; background: #4f46e5; color: white; padding: 12px 24px; border-radius: 6px; text-decoration: none;">Accept Invitation</a></p>
            <p style="color: #6b7280; font-size: 14px;">This invitation expires in 48 hours.</p>
          </div>
        `,
      });
    }

    await db.insert(auditLogs).values({
      workspaceId: apiKeyAuth.workspaceId,
      action: "invite.sent",
      targetEmail: parsed.data.email,
      metadata: { role: parsed.data.role, inviteId: invite.id },
    });

    await dispatchWebhookEvent(apiKeyAuth.workspaceId, "invite.sent", {
      inviteId: invite.id,
      email: parsed.data.email,
      role: parsed.data.role,
      workspaceId: apiKeyAuth.workspaceId,
    });

    return NextResponse.json(
      {
        status: "success",
        data: {
          id: invite.id,
          email: invite.email,
          role: invite.role,
          status: invite.status,
          expiresAt: invite.expiresAt.toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Create invite error:", err);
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

  const invites = await db
    .select()
    .from(inviteRequests)
    .where(eq(inviteRequests.workspaceId, apiKeyAuth.workspaceId))
    .orderBy(inviteRequests.createdAt);

  return NextResponse.json({
    status: "success",
    data: invites.map((inv) => ({
      id: inv.id,
      email: inv.email,
      role: inv.role,
      status: inv.status,
      expiresAt: inv.expiresAt.toISOString(),
      createdAt: inv.createdAt.toISOString(),
    })),
  });
}
