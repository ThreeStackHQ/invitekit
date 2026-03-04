import Link from "next/link";
import { Mail, Users, Key, Webhook, ArrowRight } from "lucide-react";

const quickLinks = [
  {
    href: "/dashboard/invitations",
    icon: Mail,
    title: "Invitations",
    description: "Send and manage team invitation links",
    color: "bg-blue-50 text-blue-600",
  },
  {
    href: "/dashboard/team",
    icon: Users,
    title: "Team",
    description: "View and manage workspace members",
    color: "bg-green-50 text-green-600",
  },
  {
    href: "/dashboard/settings?tab=api-keys",
    icon: Key,
    title: "API Keys",
    description: "Create and manage API credentials",
    color: "bg-purple-50 text-purple-600",
  },
  {
    href: "/dashboard/settings?tab=webhooks",
    icon: Webhook,
    title: "Webhooks",
    description: "Configure real-time event endpoints",
    color: "bg-orange-50 text-orange-600",
  },
];

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="mt-1 text-sm text-gray-500">
          Welcome to InviteKit. Manage your team invitations and workspace settings.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {quickLinks.map((link) => {
          const Icon = link.icon;
          return (
            <Link
              key={link.href}
              href={link.href}
              className="group flex items-start gap-4 rounded-xl border border-gray-200 bg-white p-5 shadow-sm hover:border-primary-200 hover:shadow-md transition-all"
            >
              <div className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg ${link.color}`}>
                <Icon className="h-5 w-5" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-semibold text-gray-900 group-hover:text-primary-700 transition-colors">
                  {link.title}
                </h3>
                <p className="mt-0.5 text-sm text-gray-500">{link.description}</p>
              </div>
              <ArrowRight className="h-4 w-4 text-gray-400 group-hover:text-primary-600 group-hover:translate-x-0.5 transition-all mt-0.5" />
            </Link>
          );
        })}
      </div>
    </div>
  );
}
