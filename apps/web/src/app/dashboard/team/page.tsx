"use client";

import { useState, useEffect, useCallback } from "react";
import { Users, RefreshCw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select } from "@/components/ui/select";
import { Avatar } from "@/components/ui/avatar";

type Role = "owner" | "admin" | "member" | "viewer";

interface Member {
  id: string;
  name: string;
  email: string;
  role: Role;
  joinedAt: string;
}

const roleVariant: Record<Role, "default" | "secondary" | "outline" | "success"> = {
  owner: "default",
  admin: "default",
  member: "secondary",
  viewer: "outline",
};

function getInitials(name: string): string {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

export default function TeamPage() {
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAdmin] = useState(true); // In production, derive from session

  const fetchMembers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/workspaces");
      if (res.ok) {
        const data = (await res.json()) as { members?: Member[] };
        setMembers(data.members ?? []);
      }
    } catch {
      // silently fail for demo
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchMembers();
  }, [fetchMembers]);

  async function handleRoleChange(memberId: string, newRole: Role) {
    await fetch(`/api/workspaces/${memberId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: newRole }),
    });
    void fetchMembers();
  }

  async function handleRemove(memberId: string) {
    await fetch(`/api/workspaces/${memberId}`, { method: "DELETE" });
    void fetchMembers();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Team</h1>
        <p className="text-sm text-gray-500 mt-1">
          Manage your workspace members and their roles.
        </p>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <RefreshCw className="h-6 w-6 animate-spin text-gray-400" />
          </div>
        ) : members.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="h-12 w-12 rounded-full bg-primary-50 flex items-center justify-center mb-3">
              <Users className="h-6 w-6 text-primary-600" />
            </div>
            <h3 className="text-sm font-medium text-gray-900">No team members yet</h3>
            <p className="text-sm text-gray-500 mt-1">
              Invite members from the Invitations page.
            </p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <th className="text-left px-4 py-3 font-medium text-gray-600">Member</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Email</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Role</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Joined</th>
                {isAdmin && (
                  <th className="text-right px-4 py-3 font-medium text-gray-600">Actions</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {members.map((member) => (
                <tr key={member.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <Avatar initials={getInitials(member.name)} size="sm" />
                      <span className="font-medium text-gray-900">{member.name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-500">{member.email}</td>
                  <td className="px-4 py-3">
                    {isAdmin && member.role !== "owner" ? (
                      <Select
                        value={member.role}
                        onChange={(e) =>
                          void handleRoleChange(member.id, e.target.value as Role)
                        }
                        className="w-28 h-8 text-xs"
                      >
                        <option value="admin">Admin</option>
                        <option value="member">Member</option>
                        <option value="viewer">Viewer</option>
                      </Select>
                    ) : (
                      <Badge variant={roleVariant[member.role]} className="capitalize">
                        {member.role}
                      </Badge>
                    )}
                  </td>
                  <td className="px-4 py-3 text-gray-500">
                    {new Date(member.joinedAt).toLocaleDateString()}
                  </td>
                  {isAdmin && (
                    <td className="px-4 py-3 text-right">
                      {member.role !== "owner" && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-red-600 hover:bg-red-50"
                          onClick={() => void handleRemove(member.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5 mr-1" />
                          Remove
                        </Button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
