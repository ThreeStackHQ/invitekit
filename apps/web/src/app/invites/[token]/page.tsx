import crypto from "crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { eq, and } from "drizzle-orm";
import { db } from "@/lib/db";
import { dispatchWebhookEvent } from "@/lib/webhooks";
import {
  inviteRequests,
  users,
  workspaceMembers,
  workspaces,
  auditLogs,
} from "@invitekit/db";

// SEC-009: no hardcoded fallback — INVITE_SECRET must be set (validated by env.ts at startup)
function getInviteSecret(): string {
  const secret = process.env.INVITE_SECRET;
  if (!secret) throw new Error("INVITE_SECRET is not configured");
  return secret;
}

interface InvitePayload {
  email: string;
  workspaceId: string;
  role: "admin" | "member" | "viewer";
  nonce: string;
}

export default async function AcceptInvitePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  let payload: InvitePayload;
  try {
    payload = jwt.verify(token, getInviteSecret()) as InvitePayload;
  } catch {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="rounded-lg bg-white p-8 shadow-md text-center max-w-md">
          <h1 className="text-2xl font-bold text-red-600 mb-2">Invalid Invite</h1>
          <p className="text-gray-600">This invitation link is invalid or has expired.</p>
        </div>
      </div>
    );
  }

  const pendingInvites = await db
    .select()
    .from(inviteRequests)
    .where(
      and(
        eq(inviteRequests.workspaceId, payload.workspaceId),
        eq(inviteRequests.email, payload.email.toLowerCase()),
        eq(inviteRequests.status, "pending")
      )
    )
    .limit(1);

  if (pendingInvites.length === 0) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="rounded-lg bg-white p-8 shadow-md text-center max-w-md">
          <h1 className="text-2xl font-bold text-yellow-600 mb-2">Invite Already Used</h1>
          <p className="text-gray-600">This invitation has already been accepted, revoked, or expired.</p>
        </div>
      </div>
    );
  }

  const invite = pendingInvites[0];

  if (invite.expiresAt < new Date()) {
    await db
      .update(inviteRequests)
      .set({ status: "expired" })
      .where(eq(inviteRequests.id, invite.id));

    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="rounded-lg bg-white p-8 shadow-md text-center max-w-md">
          <h1 className="text-2xl font-bold text-yellow-600 mb-2">Invite Expired</h1>
          <p className="text-gray-600">This invitation has expired. Please request a new one.</p>
        </div>
      </div>
    );
  }

  const isNonceValid = await bcrypt.compare(payload.nonce, invite.tokenHash);
  if (!isNonceValid) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="rounded-lg bg-white p-8 shadow-md text-center max-w-md">
          <h1 className="text-2xl font-bold text-red-600 mb-2">Invalid Token</h1>
          <p className="text-gray-600">This invitation link is no longer valid.</p>
        </div>
      </div>
    );
  }

  // SEC-001: atomically claim the invite using a conditional UPDATE (WHERE status='pending').
  // Only one concurrent request can win — the others will receive 0 rows and be rejected.
  const claimed = await db
    .update(inviteRequests)
    .set({
      status: "accepted",
      acceptedAt: new Date(),
      tokenHash: "used:" + crypto.randomBytes(16).toString("hex"),
    })
    .where(
      and(
        eq(inviteRequests.id, invite.id),
        eq(inviteRequests.status, "pending")
      )
    )
    .returning({ id: inviteRequests.id });

  if (claimed.length === 0) {
    // Another concurrent request already claimed this invite
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="rounded-lg bg-white p-8 shadow-md text-center max-w-md">
          <h1 className="text-2xl font-bold text-yellow-600 mb-2">Invite Already Used</h1>
          <p className="text-gray-600">This invitation has already been accepted, revoked, or expired.</p>
        </div>
      </div>
    );
  }

  // Upsert user
  const existingUsers = await db
    .select()
    .from(users)
    .where(eq(users.email, payload.email.toLowerCase()))
    .limit(1);

  let userId: string;
  if (existingUsers.length > 0) {
    userId = existingUsers[0].id;
  } else {
    const [newUser] = await db
      .insert(users)
      .values({
        email: payload.email.toLowerCase(),
        name: payload.email.split("@")[0],
      })
      .returning();
    userId = newUser.id;
  }

  // Check if already a member
  const existingMember = await db
    .select()
    .from(workspaceMembers)
    .where(
      and(
        eq(workspaceMembers.workspaceId, payload.workspaceId),
        eq(workspaceMembers.userId, userId)
      )
    )
    .limit(1);

  if (existingMember.length === 0) {
    await db.insert(workspaceMembers).values({
      workspaceId: payload.workspaceId,
      userId,
      role: payload.role,
    });
  }

  // Get workspace name for display
  const [workspace] = await db
    .select()
    .from(workspaces)
    .where(eq(workspaces.id, payload.workspaceId))
    .limit(1);

  // Audit log
  await db.insert(auditLogs).values({
    workspaceId: payload.workspaceId,
    actorId: userId,
    action: "invite.accepted",
    targetEmail: payload.email,
    metadata: { inviteId: invite.id, role: payload.role },
  });

  // Webhook event
  await dispatchWebhookEvent(payload.workspaceId, "invite.accepted", {
    inviteId: invite.id,
    email: payload.email,
    role: payload.role,
    userId,
    workspaceId: payload.workspaceId,
  });

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50">
      <div className="rounded-lg bg-white p-8 shadow-md text-center max-w-md">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-green-100">
          <svg className="h-6 w-6 text-green-600" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
          </svg>
        </div>
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Welcome!</h1>
        <p className="text-gray-600">
          You&apos;ve joined <strong>{workspace?.name ?? "the workspace"}</strong> as a <strong>{payload.role}</strong>.
        </p>
        <a
          href="/dashboard"
          className="mt-6 inline-block rounded-lg bg-primary-600 px-6 py-3 text-white font-medium hover:bg-primary-700"
        >
          Go to Dashboard
        </a>
      </div>
    </div>
  );
}
