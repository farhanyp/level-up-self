"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signUp } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const res = await signUp.email({ name, email, password });
    setLoading(false);

    if (res.error) {
      setError(res.error.message ?? "Registration failed.");
      return;
    }

    router.push("/");
    router.refresh();
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--ground)] px-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm space-y-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6"
      >
        <div>
          <h1 className="text-xl font-semibold text-[var(--text)]">
            Create owner account
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Single-owner mode locks registration after setup.
          </p>
        </div>

        {error && (
          <p className="rounded-lg bg-[var(--pill-negative-bg)] px-3 py-2 text-xs text-[var(--pill-negative-ink)]">
            {error}
          </p>
        )}

        <div className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-[var(--text)]">
              Name
            </label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-10 w-full rounded-lg border border-[var(--control)] bg-[var(--ground)] px-3 text-sm text-[var(--text)] outline-none focus:border-[var(--text)]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-[var(--text)]">
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-10 w-full rounded-lg border border-[var(--control)] bg-[var(--ground)] px-3 text-sm text-[var(--text)] outline-none focus:border-[var(--text)]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-[var(--text)]">
              Password (min 8 characters)
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="h-10 w-full rounded-lg border border-[var(--control)] bg-[var(--ground)] px-3 text-sm text-[var(--text)] outline-none focus:border-[var(--text)]"
            />
          </div>
        </div>

        <Button type="submit" disabled={loading} className="w-full">
          {loading ? "Creating..." : "Create account"}
        </Button>

        <p className="text-center text-xs text-[var(--faint)]">
          Already configured?{" "}
          <Link href="/login" className="text-[var(--text)] underline underline-offset-4">
            Sign in
          </Link>
        </p>
      </form>
    </div>
  );
}
