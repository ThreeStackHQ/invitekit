import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import { eq, and } from "drizzle-orm";
import { z } from "zod/v4";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { apiKeys, workspaceMembers } from "@invitekit/db";

const createApiKeySchema = z.object({
  workspaceId: z.string().uuid(),
  label: z.string().min(1).max(100),
});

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
    const parsed = createApiKeySchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { status: "fail", message: "Validation failed", errors: parsed.error.issues },
        { status: 422 }
      );
    }

    const membership = await db
      .select()
      .from(workspaceMembers)
      .where(
        and(
          eq(workspaceMembers.workspaceId, parsed.data.workspaceId),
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

    const rawKey = "ik_live_" + crypto.randomBytes(32).toString("hex");
    const keyPrefix = rawKey.slice(0, 8);
    const keyHash = await bcrypt.hash(rawKey, 10);

    const [apiKey] = await db
      .insert(apiKeys)
      .values({
        workspaceId: parsed.data.workspaceId,
        keyPrefix,
        keyHash,
        label: parsed.data.label,
      })
      .returning();

    return NextResponse.json(
      {
        status: "success",
        data: {
          id: apiKey.id,
          key: rawKey,
          keyPrefix: apiKey.keyPrefix,
          label: apiKey.label,
          createdAt: apiKey.createdAt.toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Create API key error:", err);
    return NextResponse.json(
      { status: "fail", message: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
      { status: "fail", message: "Unauthorized" },
      { status: 401 }
    );
  }

  const workspaceId = req.nextUrl.searchParams.get("workspaceId");
  if (!workspaceId) {
    return NextResponse.json(
      { status: "fail", message: "workspaceId query param required" },
      { status: 400 }
    );
  }

  const membership = await db
    .select()
    .from(workspaceMembers)
    .where(
      and(
        eq(workspaceMembers.workspaceId, workspaceId),
        eq(workspaceMembers.userId, session.user.id)
      )
    )
    .limit(1);

  if (membership.length === 0) {
    return NextResponse.json(
      { status: "fail", message: "Not found" },
      { status: 404 }
    );
  }

  const keys = await db
    .select({
      id: apiKeys.id,
      keyPrefix: apiKeys.keyPrefix,
      label: apiKeys.label,
      lastUsedAt: apiKeys.lastUsedAt,
      createdAt: apiKeys.createdAt,
    })
    .from(apiKeys)
    .where(eq(apiKeys.workspaceId, workspaceId));

  return NextResponse.json({
    status: "success",
    data: keys,
  });
}
