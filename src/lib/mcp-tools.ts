import type { SupabaseClient } from "@supabase/supabase-js";
import {
  addTodo,
  deleteEntry,
  deleteTodo,
  getEntry,
  listTodos,
  monthOverview,
  saveEntry,
  searchDiary,
  todayInTz,
  toggleTodo,
} from "./diary";
import { formatCN, weekdayCN } from "./dates";

export type ToolMeta = {
  name: string;
  title: string;
  description: string;
  inputSchema: Record<string, unknown>;
};

const DATE_PROP = {
  type: "string",
  description:
    "日期，格式 YYYY-MM-DD。省略则表示今天（服务端按 Asia/Shanghai 时区）。",
  pattern: "^\\d{4}-\\d{2}-\\d{2}$",
};

/**
 * 日记本对外暴露的全部工具（WebMCP 页面内注册 + /api/mcp HTTP 端点共用）。
 * 覆盖用户在界面上能做的每一件事：读写某天日记、增删改待办、月历概览。
 */
export const DIARY_TOOLS: ToolMeta[] = [
  {
    name: "get_today",
    title: "获取今天",
    description:
      "返回今天的日期（Asia/Shanghai）、星期，以及今天的日记内容与待办列表。开屏内容即今日日记。",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "get_diary",
    title: "读取某天日记",
    description: "读取指定日期的日记正文。省略 date 则读取今天。",
    inputSchema: {
      type: "object",
      properties: { date: { ...DATE_PROP } },
      additionalProperties: false,
    },
  },
  {
    name: "write_diary",
    title: "写日记",
    description:
      "为指定日期写日记。mode=replace（默认）覆盖正文，mode=append 在已有正文后追加。可以给过去或未来的任何日期写。",
    inputSchema: {
      type: "object",
      properties: {
        content: { type: "string", description: "日记正文，纯文本" },
        date: { ...DATE_PROP },
        mode: {
          type: "string",
          enum: ["replace", "append"],
          description: "replace 覆盖（默认），append 追加",
        },
      },
      required: ["content"],
      additionalProperties: false,
    },
  },
  {
    name: "delete_diary",
    title: "删除某天日记",
    description: "删除指定日期的日记正文（不删除该日待办）。",
    inputSchema: {
      type: "object",
      properties: { date: { ...DATE_PROP } },
      required: ["date"],
      additionalProperties: false,
    },
  },
  {
    name: "add_todo",
    title: "添加待办",
    description: "给指定日期添加一条待办事项。省略 date 则添加到今天。",
    inputSchema: {
      type: "object",
      properties: {
        text: { type: "string", description: "待办内容" },
        date: { ...DATE_PROP },
      },
      required: ["text"],
      additionalProperties: false,
    },
  },
  {
    name: "list_todos",
    title: "列出待办",
    description: "列出指定日期的全部待办事项（含完成状态）。省略 date 则列出今天。",
    inputSchema: {
      type: "object",
      properties: { date: { ...DATE_PROP } },
      additionalProperties: false,
    },
  },
  {
    name: "toggle_todo",
    title: "完成/取消待办",
    description:
      "切换某条待办的完成状态；也可用 done 参数直接指定状态。todo_id 从 list_todos 或 add_todo 的返回中获得。",
    inputSchema: {
      type: "object",
      properties: {
        todo_id: { type: "string", description: "待办 id" },
        done: { type: "boolean", description: "省略则在完成/未完成间切换" },
      },
      required: ["todo_id"],
      additionalProperties: false,
    },
  },
  {
    name: "delete_todo",
    title: "删除待办",
    description: "删除一条待办事项。",
    inputSchema: {
      type: "object",
      properties: { todo_id: { type: "string", description: "待办 id" } },
      required: ["todo_id"],
      additionalProperties: false,
    },
  },
  {
    name: "month_overview",
    title: "月历概览",
    description:
      "返回某年某月每一天是否有日记、待办数量与完成数，用于渲染日历上的标记。省略参数则为本月。",
    inputSchema: {
      type: "object",
      properties: {
        year: { type: "integer", description: "年份，如 2026" },
        month: { type: "integer", minimum: 1, maximum: 12, description: "月份 1-12" },
      },
      additionalProperties: false,
    },
  },
  {
    name: "search_diary",
    title: "搜索日记",
    description: "全文关键词搜索日记正文，按日期倒序返回匹配的日期与片段。",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "搜索关键词" },
        limit: { type: "integer", minimum: 1, maximum: 50, description: "返回条数，默认 20" },
      },
      required: ["query"],
      additionalProperties: false,
    },
  },
];

function normalizeDate(date?: string): string {
  if (!date) return todayInTz();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new Error(`日期格式应为 YYYY-MM-DD，收到：${date}`);
  }
  return date;
}

function excerpt(content: string, max = 120): string {
  const t = content.trim();
  return t.length > max ? t.slice(0, max) + "…" : t;
}

/**
 * 执行一个工具调用，返回 JSON 字符串（WebMCP 的 execute 解析为字符串；
 * HTTP 端点把它放进 MCP content 里）。失败时抛 Error。
 */
export async function callDiaryTool(
  sb: SupabaseClient,
  name: string,
  args: Record<string, unknown> = {}
): Promise<string> {
  const ok = (data: Record<string, unknown>) =>
    JSON.stringify({ ok: true, ...data });

  switch (name) {
    case "get_today": {
      const date = todayInTz();
      const [entry, todos] = await Promise.all([getEntry(sb, date), listTodos(sb, date)]);
      return ok({
        date,
        weekday: weekdayCN(date),
        date_cn: formatCN(date),
        entry: entry ? { content: entry.content, updated_at: entry.updated_at } : null,
        todos,
      });
    }
    case "get_diary": {
      const date = normalizeDate(args.date as string | undefined);
      const entry = await getEntry(sb, date);
      return ok({
        date,
        entry: entry ? { content: entry.content, updated_at: entry.updated_at } : null,
      });
    }
    case "write_diary": {
      const content = (args.content as string) ?? "";
      if (typeof content !== "string" || !content.trim()) {
        throw new Error("content 不能为空");
      }
      const date = normalizeDate(args.date as string | undefined);
      const mode = args.mode === "append" ? "append" : "replace";
      const entry = await saveEntry(sb, date, content, mode);
      return ok({
        date,
        mode,
        excerpt: excerpt(entry.content),
        updated_at: entry.updated_at,
      });
    }
    case "delete_diary": {
      const date = normalizeDate(args.date as string | undefined);
      await deleteEntry(sb, date);
      return ok({ date, deleted: true });
    }
    case "add_todo": {
      const text = (args.text as string) ?? "";
      const date = normalizeDate(args.date as string | undefined);
      const todo = await addTodo(sb, date, text);
      return ok({ todo });
    }
    case "list_todos": {
      const date = normalizeDate(args.date as string | undefined);
      const todos = await listTodos(sb, date);
      return ok({ date, todos });
    }
    case "toggle_todo": {
      const todoId = args.todo_id as string;
      if (!todoId) throw new Error("缺少 todo_id");
      const todo = await toggleTodo(
        sb,
        todoId,
        typeof args.done === "boolean" ? (args.done as boolean) : undefined
      );
      return ok({ todo });
    }
    case "delete_todo": {
      const todoId = args.todo_id as string;
      if (!todoId) throw new Error("缺少 todo_id");
      await deleteTodo(sb, todoId);
      return ok({ todo_id: todoId, deleted: true });
    }
    case "month_overview": {
      const now = new Date();
      const year = Number(args.year ?? now.getFullYear());
      const month = Number(args.month ?? now.getMonth() + 1);
      if (!Number.isInteger(year) || year < 1900 || year > 2200) {
        throw new Error("year 不合法");
      }
      if (!Number.isInteger(month) || month < 1 || month > 12) {
        throw new Error("month 应为 1-12");
      }
      const marks = await monthOverview(sb, year, month);
      return ok({ year, month, days: marks });
    }
    case "search_diary": {
      const query = (args.query as string) ?? "";
      const limit = Number(args.limit ?? 20);
      const hits = await searchDiary(sb, query, limit);
      return ok({
        query,
        count: hits.length,
        results: hits.map((h) => ({
          entry_date: h.entry_date,
          excerpt: excerpt(h.content, 160),
          updated_at: h.updated_at,
        })),
      });
    }
    default:
      throw new Error(`未知工具：${name}`);
  }
}

export const DIARY_TOOL_NAMES = new Set(DIARY_TOOLS.map((t) => t.name));
