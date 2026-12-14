"use client";

import { useState, type FormEvent } from "react";

type Mode = "login" | "register";

type Props = {
  busy: boolean;
  error: string | null;
  onSubmit: (mode: Mode, email: string, password: string) => void;
};

/** 登录 / 注册（Supabase Auth，多账号数据互相隔离） */
export default function AuthForm({ busy, error, onSubmit }: Props) {
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) return;
    onSubmit(mode, email.trim(), password);
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-5 py-12">
      <div className="w-full max-w-[380px] fade-in">
        <div className="flex items-center justify-center">
          <div className="seal h-[64px] w-[64px] text-[26px]" aria-hidden>
            记
          </div>
        </div>
        <h1 className="mt-6 text-center text-[30px] font-bold tracking-[0.28em] text-ink">
          日 记 本
        </h1>
        <p className="mt-2 text-center text-[12px] tracking-[0.18em] text-ink-faint">
          每天一页 · 数据按账号隔离
        </p>

        <div className="mt-8 rounded-lg border border-edge bg-sheet p-6 shadow-sheet">
          <div className="flex gap-6 border-b border-edge">
            {(
              [
                ["login", "登录"],
                ["register", "注册"],
              ] as [Mode, string][]
            ).map(([m, label]) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={[
                  "-mb-px border-b-2 pb-2.5 text-[14px] tracking-[0.2em] transition-colors",
                  mode === m
                    ? "border-vermilion font-semibold text-ink"
                    : "border-transparent text-ink-faint hover:text-ink-soft",
                ].join(" ")}
              >
                {label}
              </button>
            ))}
          </div>

          <form onSubmit={submit} className="mt-5 space-y-4">
            <label className="block">
              <span className="font-mono text-[11px] tracking-[0.14em] text-ink-faint">EMAIL</span>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1.5 h-11 w-full rounded-md border border-edge bg-paper/40 px-3 text-[14px] text-ink placeholder:text-ink-faint/70 focus-visible:border-ink-faint"
              />
            </label>
            <label className="block">
              <span className="font-mono text-[11px] tracking-[0.14em] text-ink-faint">PASSWORD</span>
              <input
                type="password"
                required
                minLength={6}
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="至少 6 位"
                className="mt-1.5 h-11 w-full rounded-md border border-edge bg-paper/40 px-3 text-[14px] text-ink placeholder:text-ink-faint/70 focus-visible:border-ink-faint"
              />
            </label>

            {error && (
              <p className="rounded-md bg-vermilion/[0.07] px-3 py-2 text-[12px] text-vermilion" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="h-11 w-full rounded-md bg-ink text-[14px] tracking-[0.28em] text-sheet transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {busy ? "请稍候…" : mode === "login" ? "进 入" : "注 册 并 进 入"}
            </button>
          </form>
        </div>

        <p className="mt-5 text-center font-mono text-[10px] leading-relaxed tracking-[0.12em] text-ink-faint">
          WebMCP READY · 所有功能均可由 AI 智能体调用
        </p>
      </div>
    </div>
  );
}
