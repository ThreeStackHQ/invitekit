import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { eq, and } from "drizzle-orm";
import { Resend } from "resend";
import { db } from "@/lib/db";
import { authenticateApiKey, getWorkspace } from "@/lib/api-key-auth";
import { escapeHtml } from "@/lib/escape";
import { inviteRequests } from "@invitekit/db";

// SEC-009: no hardcoded fallback — INVITE_SECRET must be set (validated by env.ts at startup)
function getInviteSecret(): string {
  const secret = process.env.INVITE_SECRET;
  if (!secret) throw new Error("INVITE_SECRET is not configured");
  return secret;
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const apiKeyAuth = await authenticateApiKey(req);
  if (!apiKeyAuth) {
    return NextResponse.json(
      { status: "fail", message: "Invalid or missing API key" },
      { status: 401 }
    );
  }

  const { id } = await params;

  const [invite] = await db
    .select()
    .from(inviteRequests)
    .where(
      and(
        eq(inviteRequests.id, id),
        eq(inviteRequests.workspaceId, apiKeyAuth.workspaceId)
      )
    )
    .limit(1);

  if (!invite) {
    return NextResponse.json(
      { status: "fail", message: "Invite not found" },
      { status: 404 }
    );
  }

  if (invite.status !== "pending") {
    return NextResponse.json(
      { status: "fail", message: "Only pending invites can be resent" },
      { status: 400 }
    );
  }

  const nonce = crypto.randomBytes(32).toString("hex");
  const tokenHash = await bcrypt.hash(nonce, 10);
  const expiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000);

  const token = jwt.sign(
    {
      email: invite.email,
      workspaceId: apiKeyAuth.workspaceId,
      role: invite.role,
      nonce,
    },
    getInviteSecret(),
    { expiresIn: "48h" }
  );

  await db
    .update(inviteRequests)
    .set({ tokenHash, expiresAt })
    .where(eq(inviteRequests.id, id));

  const workspace = await getWorkspace(apiKeyAuth.workspaceId);
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const acceptUrl = `${appUrl}/invites/${token}`;

  if (process.env.RESEND_API_KEY) {
    const resend = new Resend(process.env.RESEND_API_KEY);
    // SEC-012: escape user-controlled data before interpolating into HTML
    const safeWorkspaceName = escapeHtml(workspace?.name ?? "a workspace");
    const safeRole = escapeHtml(invite.role);
    await resend.emails.send({
      from: "InviteKit <invites@invitekit.dev>",
      to: invite.email,
      subject: `Reminder: You've been invited to join ${safeWorkspaceName}`,
      html: `
        <div style="font-family: sans-serif; max-width: 500px; margin: 0 auto;">
          <h2>Reminder: You're invited!</h2>
          <p>You've been invited to join <strong>${safeWorkspaceName}</strong> as a <strong>${safeRole}</strong>.</p>
          <p><a href="${acceptUrl}" style="display: inline-block; background: #4f46e5; color: white; padding: 12px 24px; border-radius: 6px; text-decoration: none;">Accept Invitation</a></p>
          <p style="color: #6b7280; font-size: 14px;">This invitation expires in 48 hours.</p>
        </div>
      `,
    });
  }

  return NextResponse.json({
    status: "success",
    data: { message: "Invite resent" },
  });
}
