'use client';

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import Link from "next/link";

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") || "/";
  const registered = searchParams.get("registered") === "true";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isResetMode, setIsResetMode] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [resetEmail, setResetEmail] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    setInfo(null);

    const res = await signIn("credentials", {
      redirect: false,
      email,
      password,
      callbackUrl,
    });

    if (res?.error) {
      setError("Email veya şifre hatalı.");
      setIsLoading(false);
      return;
    }

    router.push(callbackUrl);
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    setInfo(null);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: resetEmail }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "İşlem başarısız.");
      } else {
        setInfo("Eğer kayıtlı bir hesabınız varsa, sıfırlama bağlantısı gönderildi.");
      }
    } catch (err) {
      setError("Bağlantı hatası. Lütfen tekrar deneyin.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-950 text-slate-100 px-4">
      <div className="w-full max-w-md rounded-xl border border-slate-800 bg-slate-900/80 p-6 shadow-2xl backdrop-blur-md">
        <h1 className="text-2xl font-bold mb-2 text-center text-white">
          {isResetMode ? "Şifre Sıfırlama" : "Giriş Yap"}
        </h1>
        <p className="mb-4 text-center text-sm text-slate-400">
          {isResetMode ? "E-postanı gir, kontrol edelim." : "Hesabın yoksa kayıt olabilirsin."}
        </p>
        {registered && !isResetMode && (
          <p className="text-sm text-green-400 mb-4 text-center" role="alert">
            Kayıt başarılı! Lütfen giriş yapın.
          </p>
        )}

        {!isResetMode && (
          <form className="space-y-4" onSubmit={handleSubmit}>
            <div className="flex flex-col">
              <label htmlFor="email" className="text-sm mb-1 text-slate-300">
                Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="p-2 rounded bg-slate-800 border border-slate-700 focus:outline-none focus:ring-2 focus:ring-orange-500/60"
                placeholder="ornek@mail.com"
              />
            </div>

            <div className="flex flex-col">
              <label htmlFor="password" className="text-sm mb-1 text-slate-300">
                Şifre
              </label>
              <input
                id="password"
                name="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="p-2 rounded bg-slate-800 border border-slate-700 focus:outline-none focus:ring-2 focus:ring-orange-500/60"
                placeholder="••••••••"
              />
            </div>

            <div className="flex justify-between text-xs text-slate-400">
              <span />
              <button
                type="button"
                className="text-orange-400 hover:text-orange-300"
                onClick={() => {
                  setIsResetMode(true);
                  setError(null);
                  setInfo(null);
                }}
              >
                Şifremi Unuttum
              </button>
            </div>

            {error && (
              <p className="text-sm text-red-400" role="alert">
                {error}
              </p>
            )}
            {info && (
              <p className="text-sm text-green-400" role="status">
                {info}
              </p>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-orange-500 hover:bg-orange-400 transition text-white font-semibold py-2 rounded disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isLoading ? "Giriş yapılıyor..." : "Giriş Yap"}
            </button>

            <p className="text-sm text-center text-slate-400">
              Hesabınız yok mu?{" "}
              <Link href="/register" className="text-orange-400 hover:text-orange-300">
                Kayıt ol
              </Link>
            </p>
          </form>
        )}

        {isResetMode && (
          <form className="space-y-4" onSubmit={handleReset}>
            <div className="flex flex-col">
              <label htmlFor="resetEmail" className="text-sm mb-1 text-slate-300">
                Email
              </label>
              <input
                id="resetEmail"
                name="resetEmail"
                type="email"
                required
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                className="p-2 rounded bg-slate-800 border border-slate-700 focus:outline-none focus:ring-2 focus:ring-orange-500/60"
                placeholder="ornek@mail.com"
              />
            </div>

            {error && (
              <p className="text-sm text-red-400" role="alert">
                {error}
              </p>
            )}
            {info && (
              <p className="text-sm text-green-400" role="status">
                {info}
              </p>
            )}

            <div className="flex gap-2">
              <button
                type="button"
                className="flex-1 rounded border border-slate-700 bg-slate-800 px-4 py-2 text-sm text-slate-200 transition hover:border-orange-500/60 hover:text-white"
                onClick={() => {
                  setIsResetMode(false);
                  setError(null);
                  setInfo(null);
                }}
              >
                Geri Dön
              </button>
              <button
                type="submit"
                disabled={isLoading}
                className="flex-1 bg-orange-500 hover:bg-orange-400 transition text-white font-semibold py-2 rounded disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isLoading ? "Gönderiliyor..." : "Sıfırlama Bağlantısı Gönder"}
              </button>
            </div>
          </form>
        )}
      </div>
    </main>
  );
}

