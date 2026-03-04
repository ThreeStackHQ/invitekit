"use client";

import { Menu, Settings, LogOut, ChevronDown } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { DropdownMenu, DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown";

interface HeaderProps {
  workspaceName?: string;
  userName?: string;
  userEmail?: string;
  onMenuClick?: () => void;
}

export function Header({
  workspaceName = "My Workspace",
  userName = "Team Member",
  userEmail = "user@example.com",
  onMenuClick,
}: HeaderProps) {
  const initials = userName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-gray-200 bg-white px-4 lg:px-6">
      {/* Left: hamburger (mobile) + workspace name */}
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuClick}
          className="lg:hidden rounded-lg p-2 text-gray-500 hover:bg-gray-100"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div>
          <h1 className="text-base font-semibold text-gray-900">{workspaceName}</h1>
          <p className="text-xs text-gray-500 hidden sm:block">InviteKit Dashboard</p>
        </div>
      </div>

      {/* Right: user avatar + dropdown */}
      <DropdownMenu
        trigger={
          <div className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-gray-100 transition-colors cursor-pointer">
            <Avatar initials={initials} size="sm" />
            <div className="hidden sm:block text-left">
              <p className="text-sm font-medium text-gray-900">{userName}</p>
              <p className="text-xs text-gray-500">{userEmail}</p>
            </div>
            <ChevronDown className="h-4 w-4 text-gray-400 hidden sm:block" />
          </div>
        }
        align="right"
      >
        <div className="px-4 py-2 border-b border-gray-100">
          <p className="text-sm font-medium text-gray-900">{userName}</p>
          <p className="text-xs text-gray-500">{userEmail}</p>
        </div>
        <DropdownMenuItem>
          <Settings className="inline-block h-4 w-4 mr-2" />
          Settings
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem className="text-red-600 hover:bg-red-50">
          <LogOut className="inline-block h-4 w-4 mr-2" />
          Sign out
        </DropdownMenuItem>
      </DropdownMenu>
    </header>
  );
}
