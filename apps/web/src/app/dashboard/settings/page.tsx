"use client";

import { Suspense, useState, useEffect, useCallback, useRef } from "react";
import { useSearchParams } from "next/navigation";
import {
  Key,
  Webhook,
  Mail,
  Plus,
  Trash2,
  Copy,
  Check,
  RefreshCw,
  Send,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

// ── Types ────────────────────────────────────────────────────────────────────

interface ApiKey {
  id: string;
  name: string;
  prefix: string;
  createdAt: string;
}

interface NewApiKey extends ApiKey {
  fullKey: string;
}

interface WebhookEndpoint {
  id: string;
  url: string;
  events: string[];
  active: boolean;
  createdAt: string;
}

type WebhookEvent = "invite.sent" | "invite.accepted" | "invite.expired" | "invite.revoked";

const ALL_EVENTS: WebhookEvent[] = [
  "invite.sent",
  "invite.accepted",
  "invite.expired",
  "invite.revoked",
];

// ── API Keys Tab ─────────────────────────────────────────────────────────────

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <Button variant="ghost" size="sm" onClick={() => void handleCopy()}>
      {copied ? (
        <Check className="h-3.5 w-3.5 text-green-600" />
      ) : (
        <Copy className="h-3.5 w-3.5" />
      )}
    </Button>
  );
}

function ApiKeysTab() {
  const [keys, setKeys] = useState<ApiKey[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [newKeyName, setNewKeyName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [createdKey, setCreatedKey] = useState<NewApiKey | null>(null);

  const fetchKeys = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/api-keys");
      if (res.ok) {
        const data = (await res.json()) as { keys?: ApiKey[] };
        setKeys(data.keys ?? []);
      }
    } catch {
      // silently fail
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchKeys();
  }, [fetchKeys]);

  async function handleCreate() {
    setSubmitting(true);
    try {
      const res = await fetch("/api/api-keys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newKeyName }),
      });
      if (res.ok) {
        const data = (await res.json()) as { key?: NewApiKey };
        if (data.key) setCreatedKey(data.key);
        void fetchKeys();
        setCreateOpen(false);
        setNewKeyName("");
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRevoke(id: string) {
    await fetch(`/api/api-keys/${id}`, { method: "DELETE" });
    void fetchKeys();
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">API Keys</h2>
          <p className="text-sm text-gray-500">Manage API keys for InviteKit integration.</p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Create Key
        </Button>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <RefreshCw className="h-5 w-5 animate-spin text-gray-400" />
          </div>
        ) : keys.length === 0 ? (
          <div className="flex flex-col items-center py-12 text-center">
            <Key className="h-8 w-8 text-gray-300 mb-2" />
            <p className="text-sm text-gray-500">No API keys yet. Create one to get started.</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <th className="text-left px-4 py-3 font-medium text-gray-600">Name</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Prefix</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Created</th>
                <th className="text-right px-4 py-3 font-medium text-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {keys.map((key) => (
                <tr key={key.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900">{key.name}</td>
                  <td className="px-4 py-3">
                    <code className="text-xs bg-gray-100 rounded px-1.5 py-0.5 text-gray-700">
                      {key.prefix}...
                    </code>
                  </td>
                  <td className="px-4 py-3 text-gray-500">
                    {new Date(key.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-red-600 hover:bg-red-50"
                      onClick={() => void handleRevoke(key.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5 mr-1" />
                      Revoke
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Create Key Modal */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create API Key</DialogTitle>
            <DialogDescription>
              Give your API key a descriptive name.
            </DialogDescription>
          </DialogHeader>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Name</label>
            <Input
              placeholder="e.g. Production Key"
              value={newKeyName}
              onChange={(e) => setNewKeyName(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button onClick={() => void handleCreate()} disabled={submitting || !newKeyName.trim()}>
              {submitting ? "Creating…" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reveal Key Modal (shown once) */}
      {createdKey && (
        <Dialog open={!!createdKey} onOpenChange={() => setCreatedKey(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Your new API key</DialogTitle>
              <DialogDescription>
                Copy this key now — it will only be shown once.
              </DialogDescription>
            </DialogHeader>
            <div className="flex items-center gap-2 rounded-lg bg-gray-900 p-3 mt-2">
              <code className="flex-1 text-sm font-mono text-green-400 break-all">
                {createdKey.fullKey}
              </code>
              <CopyButton text={createdKey.fullKey} />
            </div>
            <DialogFooter>
              <Button onClick={() => setCreatedKey(null)}>Done</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

// ── Webhooks Tab ─────────────────────────────────────────────────────────────

function WebhooksTab() {
  const [endpoints, setEndpoints] = useState<WebhookEndpoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  const [url, setUrl] = useState("");
  const [selectedEvents, setSelectedEvents] = useState<WebhookEvent[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [testing, setTesting] = useState<string | null>(null);

  const fetchEndpoints = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/webhooks");
      if (res.ok) {
        const data = (await res.json()) as { endpoints?: WebhookEndpoint[] };
        setEndpoints(data.endpoints ?? []);
      }
    } catch {
      // silently fail
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchEndpoints();
  }, [fetchEndpoints]);

  function toggleEvent(event: WebhookEvent) {
    setSelectedEvents((prev) =>
      prev.includes(event) ? prev.filter((e) => e !== event) : [...prev, event]
    );
  }

  async function handleAdd() {
    setSubmitting(true);
    try {
      await fetch("/api/webhooks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url, events: selectedEvents }),
      });
      setAddOpen(false);
      setUrl("");
      setSelectedEvents([]);
      void fetchEndpoints();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleTest(id: string) {
    setTesting(id);
    try {
      await fetch("/api/webhooks/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ webhookId: id }),
      });
    } finally {
      setTesting(null);
    }
  }

  async function handleDelete(id: string) {
    await fetch(`/api/webhooks/${id}`, { method: "DELETE" });
    void fetchEndpoints();
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Webhooks</h2>
          <p className="text-sm text-gray-500">Receive real-time events to your endpoints.</p>
        </div>
        <Button onClick={() => setAddOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Add Endpoint
        </Button>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <RefreshCw className="h-5 w-5 animate-spin text-gray-400" />
          </div>
        ) : endpoints.length === 0 ? (
          <div className="flex flex-col items-center py-12 text-center">
            <Webhook className="h-8 w-8 text-gray-300 mb-2" />
            <p className="text-sm text-gray-500">No webhook endpoints configured.</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <th className="text-left px-4 py-3 font-medium text-gray-600">URL</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Events</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Status</th>
                <th className="text-right px-4 py-3 font-medium text-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {endpoints.map((ep) => (
                <tr key={ep.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <code className="text-xs text-gray-700 break-all">{ep.url}</code>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {ep.events.map((ev) => (
                        <Badge key={ev} variant="secondary" className="text-xs">
                          {ev}
                        </Badge>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={ep.active ? "success" : "secondary"}>
                      {ep.active ? "Active" : "Inactive"}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right flex justify-end gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => void handleTest(ep.id)}
                      disabled={testing === ep.id}
                    >
                      <Send className="h-3.5 w-3.5 mr-1" />
                      {testing === ep.id ? "Testing…" : "Test"}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-red-600 hover:bg-red-50"
                      onClick={() => void handleDelete(ep.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Webhook Endpoint</DialogTitle>
            <DialogDescription>
              Enter the URL and select which events to send.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Endpoint URL</label>
              <Input
                type="url"
                placeholder="https://your-app.com/webhooks/invitekit"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Events</label>
              <div className="space-y-2">
                {ALL_EVENTS.map((ev) => (
                  <label key={ev} className="flex items-center gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedEvents.includes(ev)}
                      onChange={() => toggleEvent(ev)}
                      className="h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                    />
                    <span className="text-sm text-gray-700">{ev}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button
              onClick={() => void handleAdd()}
              disabled={submitting || !url.trim() || selectedEvents.length === 0}
            >
              {submitting ? "Adding…" : "Add Endpoint"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ── Email Template Tab ───────────────────────────────────────────────────────

function EmailTemplateTab() {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-gray-900">Email Template</h2>
        <p className="text-sm text-gray-500">
          Preview of the invitation email sent to invitees.
        </p>
      </div>
      <div className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
        <div className="border-b border-gray-200 bg-gray-50 px-4 py-2 flex items-center gap-2">
          <Mail className="h-4 w-4 text-gray-500" />
          <span className="text-xs text-gray-500 font-medium">Email Preview (read-only)</span>
        </div>
        <div className="p-6 max-w-lg mx-auto">
          {/* Simulated email */}
          <div className="rounded-lg border border-gray-200 overflow-hidden">
            <div className="bg-primary-600 px-6 py-5 text-center">
              <h2 className="text-xl font-bold text-white">InviteKit</h2>
            </div>
            <div className="px-6 py-6 bg-white space-y-4">
              <h3 className="text-lg font-semibold text-gray-900">
                You&apos;ve been invited to join <strong>My Workspace</strong>
              </h3>
              <p className="text-sm text-gray-600">
                <strong>John Doe</strong> has invited you to join their workspace on InviteKit as a{" "}
                <strong>member</strong>. Click the button below to accept the invitation.
              </p>
              <div className="text-center my-4">
                <a
                  href="#"
                  className="inline-block rounded-lg bg-primary-600 px-6 py-3 text-sm font-semibold text-white no-underline"
                >
                  Accept Invitation
                </a>
              </div>
              <p className="text-xs text-gray-400 text-center">
                This invitation expires in 48 hours. If you didn&apos;t expect this, you can safely
                ignore this email.
              </p>
            </div>
            <div className="bg-gray-50 px-6 py-4 text-center">
              <p className="text-xs text-gray-400">
                Powered by <strong>InviteKit</strong> — Drop-in team invitations
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Main Settings Page ───────────────────────────────────────────────────────

function SettingsInner() {
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab") ?? "api-keys";
  const [activeTab, setActiveTab] = useState(tabParam);

  // Sync with URL param
  const prevParam = useRef(tabParam);
  if (prevParam.current !== tabParam) {
    prevParam.current = tabParam;
    setActiveTab(tabParam);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
        <p className="text-sm text-gray-500 mt-1">
          Manage your workspace integrations and configuration.
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="api-keys">
            <Key className="h-3.5 w-3.5 mr-1.5 inline-block" />
            API Keys
          </TabsTrigger>
          <TabsTrigger value="webhooks">
            <Webhook className="h-3.5 w-3.5 mr-1.5 inline-block" />
            Webhooks
          </TabsTrigger>
          <TabsTrigger value="email-template">
            <Mail className="h-3.5 w-3.5 mr-1.5 inline-block" />
            Email Template
          </TabsTrigger>
        </TabsList>

        <TabsContent value="api-keys">
          <ApiKeysTab />
        </TabsContent>
        <TabsContent value="webhooks">
          <WebhooksTab />
        </TabsContent>
        <TabsContent value="email-template">
          <EmailTemplateTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center py-16"><RefreshCw className="h-6 w-6 animate-spin text-gray-400" /></div>}>
      <SettingsInner />
    </Suspense>
  );
}
