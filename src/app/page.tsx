"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { getSupabase } from "@/lib/supabase";
import { parseISO, todayISO, shiftMonth, pad2 } from "@/lib/dates";
import {
  addTodo as addTodoOp,
  deleteTodo as deleteTodoOp,
  getEntry,
  listTodos,
  monthOverview,
  saveEntry,
  toggleTodo as toggleTodoOp,
  type DayMark,
  type Todo,
} from "@/lib/diary";
import { registerDiaryWebMCP } from "@/lib/webmcp";
import AuthForm from "@/components/AuthForm";
import Clock from "@/components/Clock";
import MiniCalendar from "@/components/MiniCalendar";
import MonthCalendar from "@/components/MonthCalendar";
import DiaryEditor, { type SaveState } from "@/components/DiaryEditor";
import TodoPanel from "@/components/TodoPanel";

export default function Home() {
  // —— 账号 ——
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // —— 日期与日历 ——
  const [selectedDate, setSelectedDate] = useState<string>(() => todayISO());
  const [view, setView] = useState(() => {
    const t = new Date();
    return { year: t.getFullYear(), month: t.getMonth() + 1 };
  });
  const [marks, setMarks] = useState<Record<string, DayMark>>({});

  // —— 当日内容 ——
  const [diaryText, setDiaryText] = useState("");
  const [todos, setTodos] = useState<Todo[]>([]);
  const [loadingDay, setLoadingDay] = useState(false);
  const baselineRef = useRef("");
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [pageError, setPageError] = useState<string | null>(null);

  // —— 会话 ——
  useEffect(() => {
    const sb = getSupabase();
    sb.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
      setAuthReady(true);
    });
    const { data: sub } = sb.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  // —— 读取某天内容 ——
  const loadDay = useCallback(async () => {
    if (!user) return;
    setLoadingDay(true);
    try {
      const sb = getSupabase();
      const [entry, list] = await Promise.all([
        getEntry(sb, selectedDate),
        listTodos(sb, selectedDate),
      ]);
      setDiaryText(entry?.content ?? "");
      baselineRef.current = entry?.content ?? "";
      setTodos(list);
      setSaveState("idle");
      setPageError(null);
    } catch (e) {
      setPageError(e instanceof Error ? e.message : "读取失败");
    } finally {
      setLoadingDay(false);
    }
  }, [user, selectedDate]);

  // —— 月历标记 ——
  const loadMarks = useCallback(async () => {
    if (!user) return;
    try {
      setMarks(await monthOverview(getSupabase(), view.year, view.month));
    } catch (e) {
      setPageError(e instanceof Error ? e.message : "读取日历失败");
    }
  }, [user, view.year, view.month]);

  useEffect(() => {
    void loadDay();
  }, [loadDay]);

  useEffect(() => {
    void loadMarks();
  }, [loadMarks]);

  // —— 自动保存 ——
  const flushSave = useCallback(async () => {
    if (!user || diaryText === baselineRef.current) return;
    const snapshot = diaryText;
    const date = selectedDate;
    setSaveState("saving");
    try {
      await saveEntry(getSupabase(), date, snapshot);
      baselineRef.current = snapshot;
      const d = new Date();
      setSavedAt(`${pad2(d.getHours())}:${pad2(d.getMinutes())}`);
      setSaveState("saved");
      void loadMarks();
    } catch (e) {
      setSaveState("error");
      setPageError(e instanceof Error ? e.message : "保存失败");
    }
  }, [user, diaryText, selectedDate, loadMarks]);

  useEffect(() => {
    if (!user || diaryText === baselineRef.current) return;
    setSaveState("pending");
    const t = window.setTimeout(() => void flushSave(), 900);
    return () => window.clearTimeout(t);
  }, [user, diaryText, selectedDate, flushSave]);

  // —— WebMCP：登录后把全部功能注册给浏览器内智能体 ——
  useEffect(() => {
    if (!user) return;
    const cleanup = registerDiaryWebMCP(getSupabase(), {
      onChanged: () => {
        void loadDay();
        void loadMarks();
      },
    });
    return cleanup;
  }, [user, loadDay, loadMarks]);

  // —— 交互 ——
  const selectDate = useCallback(
    async (date: string) => {
      if (date === selectedDate) return;
      if (diaryText !== baselineRef.current) {
        await flushSave();
      }
      const d = parseISO(date);
      if (d.getFullYear() !== view.year || d.getMonth() + 1 !== view.month) {
        setView({ year: d.getFullYear(), month: d.getMonth() + 1 });
      }
      setSelectedDate(date);
    },
    [selectedDate, diaryText, flushSave, view.year, view.month]
  );

  const backToToday = useCallback(() => {
    const t = todayISO();
    const d = parseISO(t);
    setView({ year: d.getFullYear(), month: d.getMonth() + 1 });
    void selectDate(t);
  }, [selectDate]);

  const shiftView = useCallback((delta: number) => {
    setView((v) => shiftMonth(v.year, v.month, delta));
  }, []);

  const handleAddTodo = useCallback(
    async (text: string) => {
      await addTodoOp(getSupabase(), selectedDate, text);
      await loadDay();
      await loadMarks();
    },
    [selectedDate, loadDay, loadMarks]
  );

  const handleToggleTodo = useCallback(
    async (id: string) => {
      await toggleTodoOp(getSupabase(), id);
      await loadDay();
      await loadMarks();
    },
    [loadDay, loadMarks]
  );

  const handleDeleteTodo = useCallback(
    async (id: string) => {
      await deleteTodoOp(getSupabase(), id);
      await loadDay();
      await loadMarks();
    },
    [loadDay, loadMarks]
  );

  const handleAuth = useCallback(
    async (mode: "login" | "register", email: string, password: string) => {
      setAuthBusy(true);
      setAuthError(null);
      const sb = getSupabase();
      try {
        if (mode === "login") {
          const { error } = await sb.auth.signInWithPassword({ email, password });
          if (error) throw error;
        } else {
          const { data, error } = await sb.auth.signUp({ email, password });
          if (error) throw error;
          if (!data.session) {
            throw new Error("注册成功，请查收确认邮件后再登录");
          }
        }
      } catch (e) {
        setAuthError(
          e instanceof Error ? e.message.replace(/^AuthApiError:\s*/, "") : "出错了"
        );
      } finally {
        setAuthBusy(false);
      }
    },
    []
  );

  const handleSignOut = useCallback(async () => {
    await getSupabase().auth.signOut();
    setUser(null);
  }, []);

  // —— 渲染 ——
  if (!authReady) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4">
        <div className="seal h-[64px] w-[64px] text-[26px] opacity-70" aria-hidden>
          记
        </div>
        <p className="font-mono text-[11px] tracking-[0.22em] text-ink-faint">
          正在打开日记本…
        </p>
      </div>
    );
  }

  if (!user) {
    return (
      <AuthForm busy={authBusy} error={authError} onSubmit={handleAuth} />
    );
  }

  return (
    <div className="min-h-screen">
      {/* 顶栏：小日历 + 时间显示器 + 账号 */}
      <header className="sticky top-0 z-20 border-b border-edge/70 bg-paper/90 backdrop-blur-sm">
        <div className="mx-auto flex w-full max-w-4xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <div className="flex items-center gap-3 sm:gap-5">
            <div className="flex items-center gap-2.5">
              <div className="seal flex h-[34px] w-[34px] items-center justify-center text-[14px]" aria-hidden>
                记
              </div>
              <div className="hidden sm:block">
                <div className="text-[14px] font-bold leading-none tracking-[0.22em] text-ink">
                  日记本
                </div>
                <div className="mt-1 font-mono text-[8px] tracking-[0.22em] text-ink-faint">
                  DIARY
                </div>
              </div>
            </div>
            <div className="hidden h-8 w-px bg-edge sm:block" aria-hidden />
            <MiniCalendar
              year={view.year}
              month={view.month}
              selected={selectedDate}
              marks={marks}
              onSelect={(d) => void selectDate(d)}
              onShift={shiftView}
            />
            <div className="hidden h-8 w-px bg-edge sm:block" aria-hidden />
            <Clock />
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden max-w-[160px] truncate font-mono text-[10px] text-ink-faint md:inline">
              {user.email}
            </span>
            <button
              type="button"
              onClick={handleSignOut}
              className="rounded-full border border-edge px-3 py-1.5 text-[11px] tracking-[0.12em] text-ink-soft transition-colors hover:border-ink-faint hover:text-ink"
            >
              退出
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl px-4 pb-20 pt-8 sm:px-6">
        <DiaryEditor
          date={selectedDate}
          text={diaryText}
          saveState={saveState}
          savedAt={savedAt}
          onChange={setDiaryText}
          onRetry={() => void flushSave()}
          onBackToToday={backToToday}
        />

        <TodoPanel
          date={selectedDate}
          todos={todos}
          onAdd={handleAddTodo}
          onToggle={handleToggleTodo}
          onDelete={handleDeleteTodo}
        />

        <MonthCalendar
          year={view.year}
          month={view.month}
          selected={selectedDate}
          marks={marks}
          onSelect={(d) => void selectDate(d)}
          onShift={shiftView}
          onBackToToday={backToToday}
        />

        <footer className="mt-14 border-t border-edge/70 pt-6 text-center font-mono text-[10px] leading-relaxed tracking-[0.14em] text-ink-faint">
          日记本 · 每天一页
          <br className="sm:hidden" />
          <span className="hidden sm:inline"> · </span>
          数据按账号隔离 · WebMCP /api/mcp
        </footer>
      </main>

      {pageError && (
        <div
          className="fixed bottom-5 left-1/2 z-30 -translate-x-1/2 rounded-full border border-vermilion/30 bg-sheet px-4 py-2 text-[12px] text-vermilion shadow-sheet"
          role="alert"
        >
          {pageError}
          <button
            type="button"
            onClick={() => setPageError(null)}
            className="ml-3 text-ink-faint hover:text-ink"
            aria-label="关闭"
          >
            ×
          </button>
        </div>
      )}
    </div>
  );
}
