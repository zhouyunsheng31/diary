"use client";

import { useState, type FormEvent } from "react";
import type { Todo } from "@/lib/diary";
import { formatCN, parseISO, todayISO } from "@/lib/dates";

type Props = {
  date: string;
  todos: Todo[];
  onAdd: (text: string) => Promise<void>;
  onToggle: (id: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
};

/** 当日待办清单 */
export default function TodoPanel({ date, todos, onAdd, onToggle, onDelete }: Props) {
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const isToday = date === todayISO();
  const doneCount = todos.filter((t) => t.done).length;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || busy) return;
    setBusy(true);
    try {
      await onAdd(text);
      setDraft("");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mt-8" aria-label="待办事项">
      <div className="flex items-baseline justify-between">
        <h2 className="text-[15px] font-semibold tracking-[0.2em] text-ink-soft">
          待 办
        </h2>
        <div className="font-mono text-[11px] text-ink-faint tabular">
          {todos.length > 0 ? `${doneCount}/${todos.length} 完成` : isToday ? "今天还没有安排" : `${formatCN(date)}`}
        </div>
      </div>

      <div className="mt-3 rounded-lg border border-edge bg-sheet p-2 shadow-sheet sm:p-3">
        {todos.length === 0 && (
          <p className="px-3 py-3 text-[13px] text-ink-faint">
            没有待办。想做点什么，写下来就记住了。
          </p>
        )}

        <ul>
          {todos.map((t) => (
            <li
              key={t.id}
              className="group flex items-center gap-3 rounded-md px-3 py-2.5 transition-colors hover:bg-ink/[0.035]"
            >
              <button
                type="button"
                onClick={() => onToggle(t.id)}
                aria-pressed={t.done}
                aria-label={t.done ? "标记为未完成" : "标记为完成"}
                className={[
                  "flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[4px] border transition-colors",
                  t.done
                    ? "border-ink bg-ink text-sheet"
                    : "border-ink-faint/80 text-transparent hover:border-ink",
                ].join(" ")}
              >
                <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden>
                  <path d="M1.8 5.2 4 7.4 8.2 2.6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              <span
                className={[
                  "flex-1 text-[14px] leading-relaxed",
                  t.done ? "text-ink-faint line-through decoration-ink-faint/60" : "text-ink",
                ].join(" ")}
              >
                {t.text}
              </span>
              <button
                type="button"
                onClick={() => onDelete(t.id)}
                aria-label="删除待办"
                className="flex h-7 w-7 items-center justify-center rounded-full text-ink-faint opacity-0 transition-all hover:bg-vermilion/10 hover:text-vermilion focus-visible:opacity-100 group-hover:opacity-100"
              >
                <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden>
                  <path d="M2 2l6 6M8 2 2 8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                </svg>
              </button>
            </li>
          ))}
        </ul>

        <form onSubmit={submit} className="mt-1 flex items-center gap-2 border-t border-edge/70 px-3 pt-2">
          <span className="font-mono text-[13px] text-ink-faint" aria-hidden>＋</span>
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={`添加到 ${parseISO(date).getMonth() + 1}月${parseISO(date).getDate()}日…`}
            className="h-10 flex-1 bg-transparent text-[14px] text-ink placeholder:text-ink-faint/80"
            aria-label="新待办"
          />
          <button
            type="submit"
            disabled={!draft.trim() || busy}
            className="h-10 rounded-full px-4 text-[13px] text-ink-soft transition-colors hover:bg-ink hover:text-sheet disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-ink-soft"
          >
            添加
          </button>
        </form>
      </div>
    </section>
  );
}
