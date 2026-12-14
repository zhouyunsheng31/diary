import type { SupabaseClient } from "@supabase/supabase-js";
import { pad2, todayISO } from "./dates";

export type Todo = {
  id: string;
  entry_date: string;
  text: string;
  done: boolean;
  position: number;
  created_at: string;
};

export type DayEntry = {
  entry_date: string;
  content: string;
  updated_at: string;
};

export type DayMark = {
  hasDiary: boolean;
  todoTotal: number;
  todoDone: number;
};

/** 服务端默认「今天」按用户时区（Asia/Shanghai）计算 */
export function todayInTz(tz = "Asia/Shanghai"): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

async function requireUser(sb: SupabaseClient): Promise<string> {
  const {
    data: { user },
    error,
  } = await sb.auth.getUser();
  if (error || !user) throw new Error("未登录或会话已过期，请先登录");
  return user.id;
}

export async function getEntry(
  sb: SupabaseClient,
  date: string
): Promise<DayEntry | null> {
  const { data, error } = await sb
    .from("diary_entries")
    .select("entry_date,content,updated_at")
    .eq("entry_date", date)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as DayEntry) ?? null;
}

export async function saveEntry(
  sb: SupabaseClient,
  date: string,
  content: string,
  mode: "replace" | "append" = "replace"
): Promise<DayEntry> {
  const uid = await requireUser(sb);
  let final = content;
  if (mode === "append") {
    const cur = await getEntry(sb, date);
    const prev = cur?.content ?? "";
    final = prev
      ? prev + (prev.endsWith("\n") ? "" : "\n") + content
      : content;
  }
  const { data, error } = await sb
    .from("diary_entries")
    .upsert(
      {
        user_id: uid,
        entry_date: date,
        content: final,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id,entry_date" }
    )
    .select("entry_date,content,updated_at")
    .single();
  if (error) throw new Error(error.message);
  return data as DayEntry;
}

export async function deleteEntry(
  sb: SupabaseClient,
  date: string
): Promise<void> {
  const { error } = await sb
    .from("diary_entries")
    .delete()
    .eq("entry_date", date);
  if (error) throw new Error(error.message);
}

export async function addTodo(
  sb: SupabaseClient,
  date: string,
  text: string
): Promise<Todo> {
  const uid = await requireUser(sb);
  const trimmed = text.trim();
  if (!trimmed) throw new Error("待办内容不能为空");
  const { data: maxRow } = await sb
    .from("todos")
    .select("position")
    .eq("entry_date", date)
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();
  const position = ((maxRow as { position: number } | null)?.position ?? -1) + 1;
  const { data, error } = await sb
    .from("todos")
    .insert({ user_id: uid, entry_date: date, text: trimmed, position })
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return data as Todo;
}

export async function listTodos(
  sb: SupabaseClient,
  date: string
): Promise<Todo[]> {
  const { data, error } = await sb
    .from("todos")
    .select("*")
    .eq("entry_date", date)
    .order("position", { ascending: true });
  if (error) throw new Error(error.message);
  return (data as Todo[]) ?? [];
}

export async function toggleTodo(
  sb: SupabaseClient,
  todoId: string,
  done?: boolean
): Promise<Todo> {
  const { data: cur, error: e0 } = await sb
    .from("todos")
    .select("*")
    .eq("id", todoId)
    .maybeSingle();
  if (e0) throw new Error(e0.message);
  if (!cur) throw new Error("待办不存在");
  const next = typeof done === "boolean" ? done : !(cur as Todo).done;
  const { data, error } = await sb
    .from("todos")
    .update({ done: next })
    .eq("id", todoId)
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return data as Todo;
}

export async function deleteTodo(
  sb: SupabaseClient,
  todoId: string
): Promise<void> {
  const { error } = await sb.from("todos").delete().eq("id", todoId);
  if (error) throw new Error(error.message);
}

export async function monthOverview(
  sb: SupabaseClient,
  year: number,
  month: number
): Promise<Record<string, DayMark>> {
  const start = `${year}-${pad2(month)}-01`;
  const end = `${year}-${pad2(month)}-${pad2(
    new Date(year, month, 0).getDate()
  )}`;
  const [entriesRes, todosRes] = await Promise.all([
    sb
      .from("diary_entries")
      .select("entry_date,content")
      .gte("entry_date", start)
      .lte("entry_date", end),
    sb
      .from("todos")
      .select("entry_date,done")
      .gte("entry_date", start)
      .lte("entry_date", end),
  ]);
  if (entriesRes.error) throw new Error(entriesRes.error.message);
  if (todosRes.error) throw new Error(todosRes.error.message);

  const marks: Record<string, DayMark> = {};
  const ensure = (d: string): DayMark => {
    if (!marks[d]) marks[d] = { hasDiary: false, todoTotal: 0, todoDone: 0 };
    return marks[d];
  };
  for (const e of (entriesRes.data ?? []) as { entry_date: string; content: string }[]) {
    if (e.content && e.content.trim()) ensure(e.entry_date).hasDiary = true;
  }
  for (const t of (todosRes.data ?? []) as { entry_date: string; done: boolean }[]) {
    const m = ensure(t.entry_date);
    m.todoTotal += 1;
    if (t.done) m.todoDone += 1;
  }
  return marks;
}

export type SearchHit = {
  entry_date: string;
  content: string;
  updated_at: string;
};

export async function searchDiary(
  sb: SupabaseClient,
  query: string,
  limit = 20
): Promise<SearchHit[]> {
  const q = query.trim().replace(/([%_\\])/g, "\\$1");
  if (!q) throw new Error("搜索内容不能为空");
  const { data, error } = await sb
    .from("diary_entries")
    .select("entry_date,content,updated_at")
    .ilike("content", `%${q}%`)
    .order("entry_date", { ascending: false })
    .limit(Math.min(Math.max(limit, 1), 50));
  if (error) throw new Error(error.message);
  return (data as SearchHit[]) ?? [];
}
