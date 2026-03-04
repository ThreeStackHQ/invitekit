"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Mail,
  Users,
  Key,
  Webhook,
  Settings,
  Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/dashboard/invitations", label: "Invitations", icon: Mail },
  { href: "/dashboard/team", label: "Team", icon: Users },
  { href: "/dashboard/settings?tab=api-keys", label: "API Keys", icon: Key },
  { href: "/dashboard/settings?tab=webhooks", label: "Webhooks", icon: Webhook },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
];

interface SidebarProps {
  className?: string;
  onNavClick?: () => void;
}

export function Sidebar({ className, onNavClick }: SidebarProps) {
  const pathname = usePathname();

  return (
    <div
      className={cn(
        "flex flex-col h-full bg-primary-950 text-white",
        className
      )}
    >
      {/* Logo */}
      <div className="flex items-center gap-2 px-5 py-5 border-b border-primary-800">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-500">
          <Zap className="h-5 w-5 text-white" />
        </div>
        <span className="text-lg font-bold tracking-tight">InviteKit</span>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.href === "/dashboard/settings"
              ? pathname === "/dashboard/settings"
              : pathname.startsWith(item.href.split("?")[0]);

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavClick}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                isActive
                  ? "bg-primary-600 text-white"
                  : "text-primary-200 hover:bg-primary-800 hover:text-white"
              )}
            >
              <Icon className="h-4 w-4 flex-shrink-0" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* Bottom */}
      <div className="border-t border-primary-800 px-5 py-4">
        <p className="text-xs text-primary-400">InviteKit © {new Date().getFullYear()}</p>
      </div>
    </div>
  );
}
