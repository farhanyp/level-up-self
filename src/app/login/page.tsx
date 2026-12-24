"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogIn } from "lucide-react";
import { signIn } from "@/lib/auth-client";
import { BrandMark } from "@/components/sidebar-nav";
import { AlertBanner } from "@/components/ui/alert-banner";
import { Button } from "@/components/ui/button";
import { INPUT_CLASS } from "@/components/ui/form-controls";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const res = await signIn.email({ email, password });
    setLoading(false);

    if (res.error) {
      setError(res.error.message ?? "Gagal masuk. Periksa email dan kata sandi.");
      return;
    }

    router.push("/");
    router.refresh();
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--ground)] px-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm space-y-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6"
      >
        <div className="space-y-1.5">
          <BrandMark />
          <h1 className="text-lg font-semibold text-[var(--text)]">Masuk</h1>
        </div>

        {error && <AlertBanner compact>{error}</AlertBanner>}

        <div className="space-y-3.5">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-[var(--text)]">
              Email
            </label>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-[var(--text)]">
              Kata sandi
            </label>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <Button type="submit" disabled={loading} className="w-full">
          <LogIn aria-hidden="true" className="h-4 w-4" />
          <span>{loading ? "Memproses..." : "Masuk"}</span>
        </Button>

        <p className="text-center text-xs text-[var(--faint)]">
          Baru pertama kali?{" "}
          <Link
            href="/register"
            className="text-[var(--text)] underline underline-offset-4"
          >
            Buat akun
          </Link>
        </p>
      </form>
    </div>
  );
}
