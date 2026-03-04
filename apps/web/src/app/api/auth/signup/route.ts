import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { z } from "zod/v4";
import { db } from "@/lib/db";
import { users, workspaces, workspaceMembers, subscriptions } from "@invitekit/db";

const signupSchema = z.object({
  email: z.email(),
  password: z.string().min(8),
  name: z.string().min(2).max(100),
});

export async function POST(req: NextRequest) {
  try {
    const body: unknown = await req.json();
    const parsed = signupSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          status: "fail",
          message: "Validation failed",
          errors: parsed.error.issues,
        },
        { status: 422 }
      );
    }

    const { email, password, name } = parsed.data;
    const emailLower = email.toLowerCase();

    const existing = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, emailLower))
      .limit(1);

    if (existing.length > 0) {
      return NextResponse.json(
        { status: "fail", message: "Email already registered" },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const [newUser] = await db
      .insert(users)
      .values({ email: emailLower, name, passwordHash })
      .returning();

    const slug =
      name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 48) +
      "-" +
      newUser.id.slice(0, 8);

    const [workspace] = await db
      .insert(workspaces)
      .values({ name: `${name}'s Workspace`, slug, ownerId: newUser.id })
      .returning();

    await db.insert(workspaceMembers).values({
      workspaceId: workspace.id,
      userId: newUser.id,
      role: "owner",
    });

    await db.insert(subscriptions).values({
      workspaceId: workspace.id,
      plan: "free",
      status: "active",
    });

    return NextResponse.json(
      {
        status: "success",
        data: {
          user: { id: newUser.id, email: newUser.email, name: newUser.name },
          workspace: {
            id: workspace.id,
            name: workspace.name,
            slug: workspace.slug,
          },
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Signup error:", err);
    return NextResponse.json(
      { status: "fail", message: "Internal server error" },
      { status: 500 }
    );
  }
}
