import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod/v4";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import {
  workspaces,
  workspaceMembers,
  subscriptions,
} from "@invitekit/db";

const createWorkspaceSchema = z.object({
  name: z.string().min(1).max(100),
  slug: z.string().min(1).max(60).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
});

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
      { status: "fail", message: "Unauthorized" },
      { status: 401 }
    );
  }

  const memberships = await db
    .select({
      workspaceId: workspaceMembers.workspaceId,
      role: workspaceMembers.role,
      workspace: {
        id: workspaces.id,
        name: workspaces.name,
        slug: workspaces.slug,
        ownerId: workspaces.ownerId,
        createdAt: workspaces.createdAt,
      },
    })
    .from(workspaceMembers)
    .innerJoin(workspaces, eq(workspaceMembers.workspaceId, workspaces.id))
    .where(eq(workspaceMembers.userId, session.user.id));

  return NextResponse.json({
    status: "success",
    data: memberships,
  });
}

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
    const parsed = createWorkspaceSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { status: "fail", message: "Validation failed", errors: parsed.error.issues },
        { status: 422 }
      );
    }

    const existing = await db
      .select({ id: workspaces.id })
      .from(workspaces)
      .where(eq(workspaces.slug, parsed.data.slug))
      .limit(1);

    if (existing.length > 0) {
      return NextResponse.json(
        { status: "fail", message: "Slug already taken" },
        { status: 409 }
      );
    }

    const [workspace] = await db
      .insert(workspaces)
      .values({
        name: parsed.data.name,
        slug: parsed.data.slug,
        ownerId: session.user.id,
      })
      .returning();

    await db.insert(workspaceMembers).values({
      workspaceId: workspace.id,
      userId: session.user.id,
      role: "owner",
    });

    await db.insert(subscriptions).values({
      workspaceId: workspace.id,
      plan: "free",
      status: "active",
    });

    return NextResponse.json(
      { status: "success", data: workspace },
      { status: 201 }
    );
  } catch (err) {
    console.error("Create workspace error:", err);
    return NextResponse.json(
      { status: "fail", message: "Internal server error" },
      { status: 500 }
    );
  }
}
