import { NextRequest, NextResponse } from "next/server";
import { eq, and } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { apiKeys, workspaceMembers } from "@invitekit/db";

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
      { status: "fail", message: "Unauthorized" },
      { status: 401 }
    );
  }

  const { id } = await params;

  const [key] = await db
    .select()
    .from(apiKeys)
    .where(eq(apiKeys.id, id))
    .limit(1);

  if (!key) {
    return NextResponse.json(
      { status: "fail", message: "API key not found" },
      { status: 404 }
    );
  }

  const membership = await db
    .select()
    .from(workspaceMembers)
    .where(
      and(
        eq(workspaceMembers.workspaceId, key.workspaceId),
        eq(workspaceMembers.userId, session.user.id)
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

  await db.delete(apiKeys).where(eq(apiKeys.id, id));

  return NextResponse.json({ status: "success" });
}
