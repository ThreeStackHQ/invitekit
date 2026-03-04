import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db } from "./db";
import { apiKeys, workspaces, subscriptions } from "@invitekit/db";

interface ApiKeyAuthResult {
  workspaceId: string;
  apiKeyId: string;
}

export async function authenticateApiKey(
  req: NextRequest
): Promise<ApiKeyAuthResult | null> {
  const authHeader = req.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return null;
  }

  const rawKey = authHeader.slice(7);
  const prefix = rawKey.slice(0, 8);

  const candidates = await db
    .select()
    .from(apiKeys)
    .where(eq(apiKeys.keyPrefix, prefix));

  for (const candidate of candidates) {
    const isMatch = await bcrypt.compare(rawKey, candidate.keyHash);
    if (isMatch) {
      await db
        .update(apiKeys)
        .set({ lastUsedAt: new Date() })
        .where(eq(apiKeys.id, candidate.id));

      return {
        workspaceId: candidate.workspaceId,
        apiKeyId: candidate.id,
      };
    }
  }

  return null;
}

export async function getWorkspacePlan(workspaceId: string) {
  const rows = await db
    .select()
    .from(subscriptions)
    .where(eq(subscriptions.workspaceId, workspaceId))
    .limit(1);

  return rows[0] ?? null;
}

export async function getWorkspace(workspaceId: string) {
  const rows = await db
    .select()
    .from(workspaces)
    .where(eq(workspaces.id, workspaceId))
    .limit(1);

  return rows[0] ?? null;
}
