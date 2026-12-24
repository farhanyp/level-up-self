"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { UserPlus } from "lucide-react";
import { signUp } from "@/lib/auth-client";
import { BrandMark } from "@/components/sidebar-nav";
import { AlertBanner } from "@/components/ui/alert-banner";
import { Button } from "@/components/ui/button";
import { INPUT_CLASS } from "@/components/ui/form-controls";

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
      setError(res.error.message ?? "Gagal membuat akun.");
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
          <h1 className="text-lg font-semibold text-[var(--text)]">
            Buat akun pemilik
          </h1>
        </div>

        {error && <AlertBanner compact>{error}</AlertBanner>}

        <div className="space-y-3.5">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-[var(--text)]">
              Nama
            </label>
            <input
              required
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>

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
              Kata sandi (min. 8 karakter)
            </label>
            <input
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <Button type="submit" disabled={loading} className="w-full">
          <UserPlus aria-hidden="true" className="h-4 w-4" />
          <span>{loading ? "Membuat..." : "Buat akun"}</span>
        </Button>

        <p className="text-center text-xs text-[var(--faint)]">
          Sudah punya akun?{" "}
          <Link
            href="/login"
            className="text-[var(--text)] underline underline-offset-4"
          >
            Masuk
          </Link>
        </p>
      </form>
    </div>
  );
}
