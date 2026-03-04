"use client";

import { useState, useEffect, useCallback } from "react";
import { Plus, RefreshCw, XCircle, Clock, UserCheck, AlertCircle, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

type InviteStatus = "pending" | "accepted" | "expired" | "revoked";
type Role = "admin" | "member" | "viewer";

interface Invite {
  id: string;
  email: string;
  role: Role;
  status: InviteStatus;
  createdAt: string;
}

interface AuditEvent {
  id: string;
  event: string;
  email: string;
  actor: string;
  timestamp: string;
}

const statusConfig: Record<InviteStatus, { label: string; variant: "warning" | "success" | "secondary" | "danger"; icon: React.ReactNode }> = {
  pending: { label: "Pending", variant: "warning", icon: <Clock className="h-3 w-3" /> },
  accepted: { label: "Accepted", variant: "success", icon: <UserCheck className="h-3 w-3" /> },
  expired: { label: "Expired", variant: "secondary", icon: <AlertCircle className="h-3 w-3" /> },
  revoked: { label: "Revoked", variant: "danger", icon: <Trash2 className="h-3 w-3" /> },
};

const roleVariant: Record<Role, "default" | "secondary" | "outline"> = {
  admin: "default",
  member: "secondary",
  viewer: "outline",
};

export default function InvitationsPage() {
  const [invites, setInvites] = useState<Invite[]>([]);
  const [auditLog, setAuditLog] = useState<AuditEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [inviteTab, setInviteTab] = useState("single");
  const [email, setEmail] = useState("");
  const [bulkEmails, setBulkEmails] = useState("");
  const [role, setRole] = useState<Role>("member");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchInvites = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/invites");
      if (res.ok) {
        const data = (await res.json()) as { invites?: Invite[]; auditLog?: AuditEvent[] };
        setInvites(data.invites ?? []);
        setAuditLog(data.auditLog ?? []);
      }
    } catch {
      // silently fail for demo
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchInvites();
  }, [fetchInvites]);

  async function handleInvite() {
    setSubmitting(true);
    setError(null);
    try {
      const emails =
        inviteTab === "bulk"
          ? bulkEmails.split(",").map((e) => e.trim()).filter(Boolean)
          : [email.trim()];

      for (const em of emails) {
        await fetch("/api/invites", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: em, role }),
        });
      }

      setModalOpen(false);
      setEmail("");
      setBulkEmails("");
      void fetchInvites();
    } catch {
      setError("Failed to send invitation. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResend(id: string) {
    await fetch(`/api/invites/${id}/resend`, { method: "POST" });
    void fetchInvites();
  }

  async function handleRevoke(id: string) {
    await fetch(`/api/invites/${id}`, { method: "DELETE" });
    void fetchInvites();
  }

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Invitations</h1>
          <p className="text-sm text-gray-500 mt-1">
            Manage team invitations for your workspace
          </p>
        </div>
        <Button onClick={() => setModalOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Invite Member
        </Button>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <RefreshCw className="h-6 w-6 animate-spin text-gray-400" />
          </div>
        ) : invites.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="h-12 w-12 rounded-full bg-primary-50 flex items-center justify-center mb-3">
              <Plus className="h-6 w-6 text-primary-600" />
            </div>
            <h3 className="text-sm font-medium text-gray-900">No invitations yet</h3>
            <p className="text-sm text-gray-500 mt-1">
              Start by inviting your first team member.
            </p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <th className="text-left px-4 py-3 font-medium text-gray-600">Email</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Role</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Status</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Sent</th>
                <th className="text-right px-4 py-3 font-medium text-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {invites.map((invite) => {
                const sc = statusConfig[invite.status];
                return (
                  <tr key={invite.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 font-medium text-gray-900">{invite.email}</td>
                    <td className="px-4 py-3">
                      <Badge variant={roleVariant[invite.role]} className="capitalize">
                        {invite.role}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={sc.variant} className="flex items-center gap-1 w-fit">
                        {sc.icon}
                        {sc.label}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-gray-500">
                      {new Date(invite.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {invite.status === "pending" && (
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleResend(invite.id)}
                          >
                            <RefreshCw className="h-3.5 w-3.5 mr-1" />
                            Resend
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-red-600 hover:bg-red-50"
                            onClick={() => handleRevoke(invite.id)}
                          >
                            <XCircle className="h-3.5 w-3.5 mr-1" />
                            Revoke
                          </Button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Audit Log */}
      <div>
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Audit Log</h2>
        <div className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
          {auditLog.length === 0 ? (
            <p className="px-4 py-6 text-sm text-gray-500 text-center">No audit events yet.</p>
          ) : (
            <ul className="divide-y divide-gray-100">
              {auditLog.map((event) => (
                <li key={event.id} className="px-4 py-3 flex items-center justify-between">
                  <div>
                    <span className="text-sm font-medium text-gray-900">{event.event}</span>
                    <span className="text-sm text-gray-500 ml-2">
                      — {event.email} by {event.actor}
                    </span>
                  </div>
                  <span className="text-xs text-gray-400">
                    {new Date(event.timestamp).toLocaleString()}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Invite Modal */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Invite Member</DialogTitle>
            <DialogDescription>
              Send an invitation link to join your workspace.
            </DialogDescription>
          </DialogHeader>

          <Tabs value={inviteTab} onValueChange={setInviteTab}>
            <TabsList>
              <TabsTrigger value="single">Single Invite</TabsTrigger>
              <TabsTrigger value="bulk">Bulk Invite</TabsTrigger>
            </TabsList>

            <TabsContent value="single">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Email address
                  </label>
                  <Input
                    type="email"
                    placeholder="colleague@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Role
                  </label>
                  <Select
                    value={role}
                    onChange={(e) => setRole(e.target.value as Role)}
                  >
                    <option value="admin">Admin</option>
                    <option value="member">Member</option>
                    <option value="viewer">Viewer</option>
                  </Select>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="bulk">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Email addresses (comma-separated)
                  </label>
                  <textarea
                    rows={4}
                    placeholder="alice@example.com, bob@example.com, carol@example.com"
                    value={bulkEmails}
                    onChange={(e) => setBulkEmails(e.target.value)}
                    className="flex w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm placeholder:text-gray-400 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Role (applied to all)
                  </label>
                  <Select
                    value={role}
                    onChange={(e) => setRole(e.target.value as Role)}
                  >
                    <option value="admin">Admin</option>
                    <option value="member">Member</option>
                    <option value="viewer">Viewer</option>
                  </Select>
                </div>
              </div>
            </TabsContent>
          </Tabs>

          {error && (
            <p className="mt-3 text-sm text-red-600">{error}</p>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={() => void handleInvite()} disabled={submitting}>
              {submitting ? "Sending…" : "Send Invitation"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
