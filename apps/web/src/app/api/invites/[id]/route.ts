import { NextRequest, NextResponse } from "next/server";
import { eq, and } from "drizzle-orm";
import { db } from "@/lib/db";
import { authenticateApiKey } from "@/lib/api-key-auth";
import { dispatchWebhookEvent } from "@/lib/webhooks";
import { inviteRequests, auditLogs } from "@invitekit/db";

export async function DELETE(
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
      { status: "fail", message: "Only pending invites can be revoked" },
      { status: 400 }
    );
  }

  await db
    .update(inviteRequests)
    .set({ status: "revoked", revokedAt: new Date() })
    .where(eq(inviteRequests.id, id));

  await db.insert(auditLogs).values({
    workspaceId: apiKeyAuth.workspaceId,
    action: "invite.revoked",
    targetEmail: invite.email,
    metadata: { inviteId: id },
  });

  await dispatchWebhookEvent(apiKeyAuth.workspaceId, "invite.revoked", {
    inviteId: id,
    email: invite.email,
    workspaceId: apiKeyAuth.workspaceId,
  });

  return NextResponse.json({ status: "success" }, { status: 200 });
}
