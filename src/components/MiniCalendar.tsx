"use client";

import { monthMatrixISO, parseISO, todayISO } from "@/lib/dates";
import type { DayMark } from "@/lib/diary";

const WEEK = ["一", "二", "三", "四", "五", "六", "日"];

type Props = {
  year: number;
  month: number;
  selected: string;
  marks: Record<string, DayMark>;
  onSelect: (date: string) => void;
  onShift: (delta: number) => void;
};

/** 顶栏小日历：紧凑月视图，与下方大日历共用选中状态 */
export default function MiniCalendar({
  year,
  month,
  selected,
  marks,
  onSelect,
  onShift,
}: Props) {
  const today = todayISO();
  const rows = monthMatrixISO(year, month);

  return (
    <div className="w-[168px] select-none">
      <div className="mb-1 flex items-center justify-between">
        <button
          type="button"
          onClick={() => onShift(-1)}
          className="flex h-6 w-6 items-center justify-center rounded-full text-ink-faint transition-colors hover:bg-ink/[0.06] hover:text-ink"
          aria-label="上个月"
        >
          <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden>
            <path d="M6.5 1.5 3 5l3.5 3.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <div className="font-mono text-[11px] tracking-wider text-ink-soft tabular">
          {year}.{String(month).padStart(2, "0")}
        </div>
        <button
          type="button"
          onClick={() => onShift(1)}
          className="flex h-6 w-6 items-center justify-center rounded-full text-ink-faint transition-colors hover:bg-ink/[0.06] hover:text-ink"
          aria-label="下个月"
        >
          <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden>
            <path d="M3.5 1.5 7 5l-3.5 3.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>

      <div className="grid grid-cols-7 text-center font-mono text-[9px] text-ink-faint">
        {WEEK.map((w) => (
          <div key={w} className="py-0.5">{w}</div>
        ))}
      </div>

      <div className="grid grid-cols-7">
        {rows.flat().map((iso, i) => {
          if (!iso) return <div key={`e${i}`} className="h-[22px]" />;
          const d = parseISO(iso).getDate();
          const isToday = iso === today;
          const isSel = iso === selected;
          const hasDiary = marks[iso]?.hasDiary;
          return (
            <button
              key={iso}
              type="button"
              onClick={() => onSelect(iso)}
              className="group relative flex h-[22px] items-center justify-center"
              aria-label={iso}
              aria-current={isToday ? "date" : undefined}
            >
              <span
                className={[
                  "flex h-[19px] w-[19px] items-center justify-center rounded-full text-[10px] leading-none tabular transition-colors",
                  isSel
                    ? "bg-ink font-semibold text-sheet"
                    : isToday
                      ? "font-semibold text-vermilion ring-1 ring-vermilion/50"
                      : "text-ink-soft group-hover:bg-ink/[0.07] group-hover:text-ink",
                ].join(" ")}
              >
                {d}
              </span>
              {hasDiary && (
                <span
                  className={[
                    "absolute bottom-[1px] h-[3px] w-[3px] rounded-full",
                    isSel ? "bg-sheet/80" : "bg-ink/55",
                  ].join(" ")}
                  aria-hidden
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
