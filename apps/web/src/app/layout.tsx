import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL("https://invitekit.threestack.io"),
  title: {
    default: "InviteKit — Drop-in Team Invitations for Indie SaaS",
    template: "%s | InviteKit",
  },
  description:
    "Add secure, role-based team invitations to your SaaS in minutes. 48h signed links, webhooks, audit log, and Stripe billing. Start free.",
  keywords: ["team invitations", "saas", "auth", "invite", "indie hacker"],
  authors: [{ name: "ThreeStack", url: "https://threestack.io" }],
  creator: "ThreeStack",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://invitekit.threestack.io",
    siteName: "InviteKit",
    title: "InviteKit — Drop-in Team Invitations in 5 Minutes",
    description:
      "Secure, role-based team invitations for indie SaaS. One API call. 48h signed links. Start free.",
    images: [
      {
        url: "/og.png",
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
    creator: "@threestack",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={inter.className}>{children}</body>
    </html>
  );
}
