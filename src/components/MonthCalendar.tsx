"use client";

import { monthMatrixISO, parseISO, todayISO, formatCN, weekdayCN } from "@/lib/dates";
import type { DayMark } from "@/lib/diary";

const WEEK = ["一", "二", "三", "四", "五", "六", "日"];

type Props = {
  year: number;
  month: number;
  selected: string;
  marks: Record<string, DayMark>;
  onSelect: (date: string) => void;
  onShift: (delta: number) => void;
  onBackToToday: () => void;
};

/** 输入框下方的完整日历：点任意日期即可为那天写日记、加待办 */
export default function MonthCalendar({
  year,
  month,
  selected,
  marks,
  onSelect,
  onShift,
  onBackToToday,
}: Props) {
  const today = todayISO();
  const rows = monthMatrixISO(year, month);

  return (
    <section className="mt-10" aria-label="日历">
      <div className="mb-3 flex items-end justify-between">
        <div>
          <h2 className="text-[15px] font-semibold tracking-[0.2em] text-ink-soft">
            日 历
          </h2>
          <p className="mt-1 text-[12px] text-ink-faint">
            点一个日子，给过去或未来写点什么
          </p>
        </div>
        <div className="flex items-center gap-2">
          {selected !== today && (
            <button
              type="button"
              onClick={onBackToToday}
              className="rounded-full border border-edge px-3 py-1.5 text-[12px] text-ink-soft transition-colors hover:border-ink-faint hover:text-ink"
            >
              回到今天
            </button>
          )}
          <div className="flex items-center gap-1 rounded-full border border-edge bg-sheet px-1 py-1">
            <button
              type="button"
              onClick={() => onShift(-1)}
              className="flex h-8 w-8 items-center justify-center rounded-full text-ink-soft transition-colors hover:bg-ink/[0.06] hover:text-ink"
              aria-label="上个月"
            >
              <svg width="12" height="12" viewBox="0 0 10 10" fill="none" aria-hidden>
                <path d="M6.5 1.5 3 5l3.5 3.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <div className="w-[110px] text-center font-mono text-[13px] tracking-wider text-ink tabular">
              {year}年{month}月
            </div>
            <button
              type="button"
              onClick={() => onShift(1)}
              className="flex h-8 w-8 items-center justify-center rounded-full text-ink-soft transition-colors hover:bg-ink/[0.06] hover:text-ink"
              aria-label="下个月"
            >
              <svg width="12" height="12" viewBox="0 0 10 10" fill="none" aria-hidden>
                <path d="M3.5 1.5 7 5l-3.5 3.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-edge bg-sheet p-3 shadow-sheet sm:p-5">
        <div className="grid grid-cols-7 gap-1 pb-2 text-center font-mono text-[11px] text-ink-faint">
          {WEEK.map((w) => (
            <div key={w}>{w}</div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {rows.flat().map((iso, i) => {
            if (!iso) return <div key={`e${i}`} />;
            const d = parseISO(iso).getDate();
            const isToday = iso === today;
            const isSel = iso === selected;
            const mark = marks[iso];
            const hasDiary = Boolean(mark?.hasDiary);
            const todoTotal = mark?.todoTotal ?? 0;

            return (
              <button
                key={iso}
                type="button"
                onClick={() => onSelect(iso)}
                aria-label={`${formatCN(iso)} ${weekdayCN(iso)}`}
                aria-current={isToday ? "date" : undefined}
                className={[
                  "group relative flex min-h-[52px] flex-col items-center justify-center gap-1 rounded-md border transition-all sm:min-h-[64px]",
                  isSel
                    ? "border-ink bg-ink text-sheet shadow-lift"
                    : isToday
                      ? "border-vermilion/55 bg-vermilion/[0.04] text-ink hover:border-vermilion/80"
                      : "border-transparent text-ink-soft hover:border-edge hover:bg-ink/[0.035]",
                ].join(" ")}
              >
                <span
                  className={[
                    "text-[14px] leading-none tabular sm:text-[15px]",
                    isSel ? "font-semibold" : isToday ? "font-semibold text-vermilion" : "",
                  ].join(" ")}
                >
                  {d}
                </span>
                <span className="flex h-[5px] items-center gap-[3px]" aria-hidden>
                  {hasDiary && (
                    <span
                      className={[
                        "h-[4px] w-[4px] rounded-full",
                        isSel ? "bg-sheet/85" : "bg-ink/60",
                      ].join(" ")}
                    />
                  )}
                  {todoTotal > 0 && (
                    <span
                      className={[
                        "h-[4px] w-[4px] rounded-full border",
                        isSel ? "border-sheet/85" : "border-ink-soft/80",
                      ].join(" ")}
                    />
                  )}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-3 flex items-center gap-4 border-t border-edge/70 pt-3 font-mono text-[10px] text-ink-faint">
          <span className="flex items-center gap-1.5">
            <span className="h-[4px] w-[4px] rounded-full bg-ink/60" /> 写了日记
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-[4px] w-[4px] rounded-full border border-ink-soft/80" /> 有待办
          </span>
          <span className="ml-auto">{formatCN(selected)} · {weekdayCN(selected)}</span>
        </div>
      </div>
    </section>
  );
}
