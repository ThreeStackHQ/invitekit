import Link from "next/link";

export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-primary-50 to-white">
      <div className="text-center">
        <h1 className="text-5xl font-bold tracking-tight text-primary-600">
          InviteKit
        </h1>
        <p className="mt-4 text-lg text-gray-600">
          Drop-in team invitation system for indie SaaS
        </p>
        <div className="mt-8 flex gap-4 justify-center">
          <Link
            href="/login"
            className="rounded-lg bg-primary-600 px-6 py-3 text-sm font-semibold text-white hover:bg-primary-700 transition-colors"
          >
            Sign in
          </Link>
          <Link
            href="/signup"
            className="rounded-lg border border-primary-300 px-6 py-3 text-sm font-semibold text-primary-700 hover:bg-primary-50 transition-colors"
          >
            Get started
          </Link>
        </div>
      </div>
    </main>
  );
}
