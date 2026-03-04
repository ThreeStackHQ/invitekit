import Link from "next/link";
import type { Metadata } from "next";
import {
  Clock,
  Shield,
  Webhook,
  FileText,
  Gauge,
  CreditCard,
  Check,
  X,
  ChevronRight,
  Zap,
  Github,
  Twitter,
} from "lucide-react";

export const metadata: Metadata = {
  title: "InviteKit — Drop-in Team Invitations in 5 Minutes",
  description:
    "Add secure, role-based team invitations to your SaaS in minutes. Save $25/mo vs Clerk and $23/mo vs Auth0. 48h signed links, webhooks, audit log.",
  openGraph: {
    title: "InviteKit — Drop-in Team Invitations in 5 Minutes",
    description:
      "Secure, role-based team invitations for indie SaaS. One API call. 48h signed links. Start free.",
    type: "website",
    url: "https://invitekit.threestack.io",
    images: [
      {
        url: "https://invitekit.threestack.io/og.png",
        width: 1200,
        height: 630,
        alt: "InviteKit",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "InviteKit — Drop-in Team Invitations in 5 Minutes",
    description: "Save $25/mo vs Clerk. One API call. Free to start.",
  },
};

const features = [
  {
    icon: Clock,
    title: "48h Signed Links",
    description:
      "Every invitation is a time-limited, HMAC-signed URL. Expires automatically — no cron jobs needed.",
  },
  {
    icon: Shield,
    title: "Role Assignment",
    description:
      "Assign admin, member, or viewer roles at invite time. Roles are enforced at the API layer.",
  },
  {
    icon: Webhook,
    title: "Webhooks",
    description:
      "Get notified when invites are sent, accepted, expired, or revoked. HMAC-signed payloads with retry.",
  },
  {
    icon: FileText,
    title: "Audit Log",
    description:
      "Complete chronological trail of every invitation event. SOC 2 ready.",
  },
  {
    icon: Gauge,
    title: "Rate Limiting",
    description:
      "Per-workspace rate limits protect you from abuse. Configurable per plan.",
  },
  {
    icon: CreditCard,
    title: "Stripe Billing",
    description:
      "Usage-based billing built-in. Upgrade flows, portal, and plan limits out of the box.",
  },
];

const pricingPlans = [
  {
    name: "Free",
    price: "$0",
    period: "forever",
    description: "Try it out with no credit card required.",
    features: [
      "5 invitations / month",
      "1 workspace",
      "Email invitations",
      "48h signed links",
      "Community support",
    ],
    cta: "Start free",
    href: "/signup",
    highlighted: false,
  },
  {
    name: "Indie",
    price: "$9",
    period: "/ month",
    description: "Everything you need for a growing SaaS.",
    features: [
      "500 invitations / month",
      "5 workspaces",
      "Role assignment",
      "Webhooks",
      "Audit log",
      "Email support",
    ],
    cta: "Get started",
    href: "/signup?plan=indie",
    highlighted: true,
  },
  {
    name: "Pro",
    price: "$29",
    period: "/ month",
    description: "For teams that need scale and compliance.",
    features: [
      "Unlimited invitations",
      "Unlimited workspaces",
      "Custom email templates",
      "Priority support",
      "SLA 99.9%",
      "SSO (SAML)",
    ],
    cta: "Start Pro trial",
    href: "/signup?plan=pro",
    highlighted: false,
  },
];

const codeSnippet = `const invite = await fetch('/api/invites', {
  method: 'POST',
  headers: {
    'Authorization': 'Bearer ik_live_...',
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    email: 'team@example.com',
    role: 'member',
  }),
});

const { token, expiresAt } = await invite.json();
// → Sends a signed 48h invitation email automatically`;

export default function HomePage() {
  return (
    <div className="min-h-screen bg-white text-gray-900">
      {/* ── Nav ─────────────────────────────────────────────────────────── */}
      <nav className="sticky top-0 z-50 border-b border-gray-100 bg-white/80 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-600">
              <Zap className="h-5 w-5 text-white" />
            </div>
            <span className="text-lg font-bold tracking-tight">InviteKit</span>
          </div>
          <div className="flex items-center gap-4">
            <Link
              href="/docs"
              className="hidden sm:block text-sm font-medium text-gray-600 hover:text-gray-900"
            >
              Docs
            </Link>
            <Link
              href="/login"
              className="text-sm font-medium text-gray-600 hover:text-gray-900"
            >
              Sign in
            </Link>
            <Link
              href="/signup"
              className="rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-700 transition-colors"
            >
              Get Started
            </Link>
          </div>
        </div>
      </nav>

      {/* ── Hero ────────────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden border-b border-gray-100 bg-gradient-to-br from-primary-950 via-primary-900 to-primary-800 text-white">
        <div className="absolute inset-0 opacity-10 [background-image:linear-gradient(rgba(255,255,255,.1)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.1)_1px,transparent_1px)] [background-size:64px_64px]" />
        <div className="relative mx-auto max-w-5xl px-4 py-24 sm:px-6 sm:py-32 text-center">
          <div className="mb-4 inline-flex items-center rounded-full border border-primary-600/50 bg-primary-800/50 px-3 py-1 text-xs font-medium text-primary-200">
            <Zap className="mr-1.5 h-3 w-3" />
            Free to start · No credit card
          </div>
          <h1 className="mt-4 text-4xl sm:text-6xl font-extrabold tracking-tight">
            Drop-in Team Invitations
            <br />
            <span className="text-primary-300">in 5 Minutes</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg sm:text-xl text-primary-200">
            Stop paying Clerk&apos;s $25/mo or Auth0&apos;s $23/mo just for team invitations.
            InviteKit gives you one API call, 48h signed links, webhooks, and an audit log —
            starting at <strong className="text-white">$9/mo</strong>.
          </p>
          <div className="mt-10 flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href="/signup"
              className="rounded-xl bg-white px-8 py-3.5 text-base font-bold text-primary-900 hover:bg-primary-50 transition-colors inline-flex items-center gap-2"
            >
              Get Started Free
              <ChevronRight className="h-4 w-4" />
            </Link>
            <Link
              href="/docs"
              className="rounded-xl border border-primary-600 bg-primary-800/40 px-8 py-3.5 text-base font-semibold text-white hover:bg-primary-800 transition-colors"
            >
              View Docs
            </Link>
          </div>
        </div>
      </section>

      {/* ── Code Snippet ────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
        <div className="text-center mb-8">
          <h2 className="text-2xl sm:text-3xl font-bold text-gray-900">
            One API call. That&apos;s it.
          </h2>
          <p className="mt-3 text-gray-500">
            Integrate InviteKit in minutes with any backend.
          </p>
        </div>
        <div className="rounded-2xl bg-gray-950 p-6 shadow-xl overflow-x-auto">
          <div className="flex items-center gap-1.5 mb-4">
            <div className="h-3 w-3 rounded-full bg-red-500" />
            <div className="h-3 w-3 rounded-full bg-yellow-500" />
            <div className="h-3 w-3 rounded-full bg-green-500" />
          </div>
          <pre className="text-sm leading-relaxed">
            <code className="text-green-400 font-mono">{codeSnippet}</code>
          </pre>
        </div>
      </section>

      {/* ── Features ────────────────────────────────────────────────────── */}
      <section className="border-t border-gray-100 bg-gray-50 py-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="text-center mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold text-gray-900">
              Everything you need. Nothing you don&apos;t.
            </h2>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <div
                  key={feature.title}
                  className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm hover:shadow-md transition-shadow"
                >
                  <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-primary-50">
                    <Icon className="h-5 w-5 text-primary-600" />
                  </div>
                  <h3 className="text-base font-semibold text-gray-900">{feature.title}</h3>
                  <p className="mt-2 text-sm text-gray-500 leading-relaxed">
                    {feature.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Comparison Table ─────────────────────────────────────────────── */}
      <section className="mx-auto max-w-4xl px-4 py-20 sm:px-6">
        <div className="text-center mb-10">
          <h2 className="text-2xl sm:text-3xl font-bold text-gray-900">
            Why InviteKit?
          </h2>
          <p className="mt-3 text-gray-500">
            Built for indie hackers. Priced for indie hackers.
          </p>
        </div>
        <div className="overflow-hidden rounded-2xl border border-gray-200 shadow-sm">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="text-left px-6 py-4 font-semibold text-gray-600">Feature</th>
                <th className="text-center px-6 py-4 font-semibold text-gray-600">
                  Clerk{" "}
                  <span className="text-red-500 font-normal">$25/mo</span>
                </th>
                <th className="text-center px-6 py-4 font-semibold text-gray-600">
                  Auth0{" "}
                  <span className="text-red-500 font-normal">$23/mo</span>
                </th>
                <th className="text-center px-6 py-4 bg-primary-50 font-semibold text-primary-700">
                  InviteKit{" "}
                  <span className="text-primary-500 font-normal">$9/mo</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {[
                ["Team invitations", true, true, true],
                ["Role assignment", true, false, true],
                ["Webhook delivery", true, true, true],
                ["Audit log", false, true, true],
                ["48h signed links", false, false, true],
                ["Indie SaaS pricing", false, false, true],
                ["Open source SDK", false, false, true],
              ].map(([feat, clerk, auth0, ik]) => (
                <tr key={String(feat)} className="hover:bg-gray-50">
                  <td className="px-6 py-3.5 text-gray-700 font-medium">{feat as string}</td>
                  <td className="px-6 py-3.5 text-center">
                    {clerk ? (
                      <Check className="h-4 w-4 text-green-500 mx-auto" />
                    ) : (
                      <X className="h-4 w-4 text-gray-300 mx-auto" />
                    )}
                  </td>
                  <td className="px-6 py-3.5 text-center">
                    {auth0 ? (
                      <Check className="h-4 w-4 text-green-500 mx-auto" />
                    ) : (
                      <X className="h-4 w-4 text-gray-300 mx-auto" />
                    )}
                  </td>
                  <td className="px-6 py-3.5 text-center bg-primary-50/60">
                    {ik ? (
                      <Check className="h-4 w-4 text-primary-600 mx-auto" />
                    ) : (
                      <X className="h-4 w-4 text-gray-300 mx-auto" />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* ── Pricing ─────────────────────────────────────────────────────── */}
      <section className="border-t border-gray-100 bg-gray-50 py-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="text-center mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold text-gray-900">Simple pricing</h2>
            <p className="mt-3 text-gray-500">
              Start free, scale when you need to.
            </p>
          </div>
          <div className="grid gap-6 sm:grid-cols-3">
            {pricingPlans.map((plan) => (
              <div
                key={plan.name}
                className={`rounded-2xl border p-6 flex flex-col ${
                  plan.highlighted
                    ? "border-primary-500 bg-primary-600 text-white shadow-xl shadow-primary-200"
                    : "border-gray-200 bg-white shadow-sm"
                }`}
              >
                <div className="mb-4">
                  <h3
                    className={`text-lg font-bold ${
                      plan.highlighted ? "text-white" : "text-gray-900"
                    }`}
                  >
                    {plan.name}
                  </h3>
                  <div className="mt-2 flex items-baseline gap-1">
                    <span
                      className={`text-4xl font-extrabold ${
                        plan.highlighted ? "text-white" : "text-gray-900"
                      }`}
                    >
                      {plan.price}
                    </span>
                    <span
                      className={`text-sm ${
                        plan.highlighted ? "text-primary-200" : "text-gray-500"
                      }`}
                    >
                      {plan.period}
                    </span>
                  </div>
                  <p
                    className={`mt-2 text-sm ${
                      plan.highlighted ? "text-primary-200" : "text-gray-500"
                    }`}
                  >
                    {plan.description}
                  </p>
                </div>
                <ul className="flex-1 space-y-2.5 mb-6">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-center gap-2 text-sm">
                      <Check
                        className={`h-4 w-4 flex-shrink-0 ${
                          plan.highlighted ? "text-primary-200" : "text-primary-600"
                        }`}
                      />
                      <span className={plan.highlighted ? "text-primary-100" : "text-gray-700"}>
                        {f}
                      </span>
                    </li>
                  ))}
                </ul>
                <Link
                  href={plan.href}
                  className={`block w-full rounded-xl py-2.5 text-center text-sm font-semibold transition-colors ${
                    plan.highlighted
                      ? "bg-white text-primary-700 hover:bg-primary-50"
                      : "bg-primary-600 text-white hover:bg-primary-700"
                  }`}
                >
                  {plan.cta}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Footer ──────────────────────────────────────────────────────── */}
      <footer className="border-t border-gray-200 bg-white">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 py-10">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary-600">
                <Zap className="h-4 w-4 text-white" />
              </div>
              <span className="text-sm font-bold text-gray-900">InviteKit</span>
            </div>
            <nav className="flex items-center gap-6 text-sm text-gray-500">
              <Link href="/docs" className="hover:text-gray-900">Docs</Link>
              <Link href="/dashboard" className="hover:text-gray-900">Dashboard</Link>
              <Link href="/login" className="hover:text-gray-900">Sign in</Link>
            </nav>
            <div className="flex items-center gap-3 text-gray-400">
              <a
                href="https://github.com/ThreeStackHQ/invitekit"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-gray-600"
              >
                <Github className="h-5 w-5" />
              </a>
              <a
                href="https://twitter.com/threestack"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-gray-600"
              >
                <Twitter className="h-5 w-5" />
              </a>
            </div>
          </div>
          <p className="mt-6 text-center text-xs text-gray-400">
            © {new Date().getFullYear()} ThreeStack. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
