interface SlidingWindowEntry {
  timestamps: number[];
}

const windows = new Map<string, SlidingWindowEntry>();

const WINDOW_MS = 60_000; // 1 minute
const MAX_REQUESTS = 10; // 10 invites per minute per workspace

export function checkRateLimit(workspaceId: string): {
  allowed: boolean;
  remaining: number;
  resetMs: number;
} {
  const now = Date.now();
  const entry = windows.get(workspaceId) ?? { timestamps: [] };

  entry.timestamps = entry.timestamps.filter((ts) => now - ts < WINDOW_MS);

  if (entry.timestamps.length >= MAX_REQUESTS) {
    const oldest = entry.timestamps[0];
    return {
      allowed: false,
      remaining: 0,
      resetMs: WINDOW_MS - (now - oldest),
    };
  }

  entry.timestamps.push(now);
  windows.set(workspaceId, entry);

  return {
    allowed: true,
    remaining: MAX_REQUESTS - entry.timestamps.length,
    resetMs: entry.timestamps.length > 0 ? WINDOW_MS - (now - entry.timestamps[0]) : WINDOW_MS,
  };
}
