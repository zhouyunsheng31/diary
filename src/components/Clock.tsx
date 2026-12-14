"use client";

import { useEffect, useState } from "react";

/** 顶部的小时间显示器：等宽字体，秒级跳动 */
export default function Clock() {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);

  const d = now ? new Date(now) : null;
  const p = (n: number) => String(n).padStart(2, "0");
  const hh = d ? p(d.getHours()) : "--";
  const mm = d ? p(d.getMinutes()) : "--";
  const ss = d ? p(d.getSeconds()) : "--";

  return (
    <div
      className="font-mono text-[12px] tracking-[0.16em] text-ink-soft tabular"
      aria-label="当前时间"
    >
      {hh}:{mm}
      <span className="text-ink-faint">:{ss}</span>
    </div>
  );
}
