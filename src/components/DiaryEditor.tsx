"use client";

import { useEffect, useRef } from "react";
import { formatCN, weekdayCN, todayISO, parseISO } from "@/lib/dates";

export type SaveState = "idle" | "pending" | "saving" | "saved" | "error";

type Props = {
  date: string;
  text: string;
  saveState: SaveState;
  savedAt: string | null;
  onChange: (text: string) => void;
  onRetry: () => void;
  onBackToToday: () => void;
};

/** 日记输入区：纸张横线纹理 + 日期印章 */
export default function DiaryEditor({
  date,
  text,
  saveState,
  savedAt,
  onChange,
  onRetry,
  onBackToToday,
}: Props) {
  const today = todayISO();
  const isToday = date === today;
  const isFuture = date > today;
  const dayNum = parseISO(date).getDate();
  const taRef = useRef<HTMLTextAreaElement>(null);

  // 切换日期时把视口带回顶部输入处
  useEffect(() => {
    taRef.current?.scrollIntoView?.({ block: "nearest" });
  }, [date]);

  return (
    <section aria-label="日记">
      <div className="flex items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-[26px] font-bold leading-tight tracking-[0.04em] text-ink sm:text-[32px]">
              {formatCN(date)}
            </h1>
            {isToday ? (
              <span className="rounded-full bg-vermilion/10 px-2.5 py-0.5 text-[11px] font-semibold tracking-[0.2em] text-vermilion">
                今天
              </span>
            ) : (
              <button
                type="button"
                onClick={onBackToToday}
                className="rounded-full border border-edge px-2.5 py-0.5 text-[11px] text-ink-soft transition-colors hover:border-ink-faint hover:text-ink"
              >
                回到今天
              </button>
            )}
            {isFuture && (
              <span className="rounded-full border border-edge px-2.5 py-0.5 text-[11px] text-ink-faint">
                未来
              </span>
            )}
          </div>
          <p className="mt-1 text-[13px] tracking-[0.32em] text-ink-faint">
            {weekdayCN(date)}
          </p>
        </div>
        <div
          key={date}
          className="seal seal-anim h-[56px] w-[56px] shrink-0 text-[20px] sm:h-[64px] sm:w-[64px] sm:text-[24px]"
          aria-hidden
        >
          {dayNum}
        </div>
      </div>

      <div className="relative mt-5">
        <textarea
          ref={taRef}
          value={text}
          onChange={(e) => onChange(e.target.value)}
          placeholder={
            isToday
              ? "今天想写点什么？……"
              : isFuture
                ? "给未来的自己留几句话……"
                : "这一天，发生了什么？……"
          }
          spellCheck={false}
          className="paper-lines min-h-[340px] w-full rounded-lg border border-edge px-5 pb-6 font-serif text-[16px] text-ink shadow-sheet transition-shadow focus-visible:shadow-lift sm:min-h-[420px] sm:px-7"
          aria-label={`${formatCN(date)} 的日记`}
        />
      </div>

      <div className="mt-2.5 flex h-5 items-center justify-between font-mono text-[11px] text-ink-faint">
        <span>
          {text.trim() ? `${text.trim().length} 字` : "空白页"}
        </span>
        <span className="flex items-center gap-2">
          {saveState === "pending" && <span>输入中…</span>}
          {saveState === "saving" && <span>保存中…</span>}
          {saveState === "saved" && (
            <span className="fade-in text-ink-soft">
              已保存{savedAt ? ` · ${savedAt}` : ""}
            </span>
          )}
          {saveState === "error" && (
            <button
              type="button"
              onClick={onRetry}
              className="text-vermilion underline decoration-vermilion/40 underline-offset-2 hover:decoration-vermilion"
            >
              保存失败，点此重试
            </button>
          )}
          {saveState === "idle" && <span>自动保存</span>}
        </span>
      </div>
    </section>
  );
}
