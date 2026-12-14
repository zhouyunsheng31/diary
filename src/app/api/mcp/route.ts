import { NextRequest, NextResponse } from "next/server";
import { DIARY_TOOLS, callDiaryTool } from "@/lib/mcp-tools";
import { serverClientWithToken } from "@/lib/supabase";

export const runtime = "nodejs";

/**
 * MCP Streamable HTTP 端点 —— 让任何 MCP 客户端（Claude、Cursor、Gemini CLI…）
 * 都能调用日记本的全部功能。鉴权：Authorization: Bearer <Supabase access token>，
 * 数据按该用户隔离（与网页共用同一套 RLS）。
 *
 * 支持 JSON-RPC 2.0：initialize / notifications/initialized / ping /
 * tools/list / tools/call。
 */

const PROTOCOL_VERSION = "2025-06-18";
const SERVER_INFO = {
  name: "diary-webmcp",
  title: "日记本",
  version: "1.0.0",
};

type JsonRpcMessage = {
  jsonrpc?: string;
  id?: number | string | null;
  method?: string;
  params?: Record<string, unknown>;
};

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers":
    "Content-Type, Authorization, Mcp-Session-Id, MCP-Protocol-Version",
  "Access-Control-Max-Age": "86400",
};

function json(data: unknown, status = 200): NextResponse {
  return new NextResponse(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...CORS_HEADERS,
    },
  });
}

function rpcResult(id: JsonRpcMessage["id"], result: unknown) {
  return { jsonrpc: "2.0", id: id ?? null, result };
}

function rpcError(
  id: JsonRpcMessage["id"],
  code: number,
  message: string,
  data?: unknown
) {
  return {
    jsonrpc: "2.0",
    id: id ?? null,
    error: { code, message, ...(data !== undefined ? { data } : {}) },
  };
}

export async function GET() {
  return json({
    ...SERVER_INFO,
    transport: "streamable-http",
    protocol_version: PROTOCOL_VERSION,
    endpoint: "/api/mcp",
    tools: DIARY_TOOLS.map((t) => t.name),
    usage: {
      auth: "Authorization: Bearer <supabase access token>（登录接口返回的 access_token）",
      example: 'POST /api/mcp  {"jsonrpc":"2.0","id":1,"method":"tools/list"}',
    },
  });
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function POST(req: NextRequest) {
  // —— 鉴权：所有方法（含 initialize）都要求合法用户 token ——
  const header = req.headers.get("authorization") ?? "";
  const match = header.match(/^Bearer\s+(.+)$/i);
  const token = match?.[1]?.trim();

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return json(rpcError(null, -32700, "Parse error: 请求体不是合法 JSON"), 400);
  }

  const messages: JsonRpcMessage[] = Array.isArray(body)
    ? (body as JsonRpcMessage[])
    : [body as JsonRpcMessage];
  const firstId = messages[0]?.id ?? null;

  if (!token) {
    return json(
      rpcError(
        firstId,
        -32001,
        "Unauthorized: 请在 Authorization 头携带 Supabase access token（Bearer <token>）"
      ),
      401
    );
  }

  const sb = serverClientWithToken(token);
  const {
    data: { user },
  } = await sb.auth.getUser(token);
  if (!user) {
    return json(
      rpcError(firstId, -32001, "Unauthorized: token 无效或已过期"),
      401
    );
  }

  const responses: unknown[] = [];
  for (const msg of messages) {
    const { id, method, params } = msg ?? {};
    if (!method) continue;

    // 通知类消息（无 id）：接受但不回包
    if (method.startsWith("notifications/")) continue;

    try {
      switch (method) {
        case "initialize": {
          responses.push(
            rpcResult(id, {
              protocolVersion: PROTOCOL_VERSION,
              capabilities: { tools: { listChanged: false } },
              serverInfo: SERVER_INFO,
              instructions:
                "日记本 MCP：write_diary 写日记（任意日期，replace/append），add_todo 添加待办，get_diary/list_todos 读取，month_overview 月历标记，search_diary 搜索。所有数据仅属于当前登录用户。",
            })
          );
          break;
        }
        case "ping": {
          responses.push(rpcResult(id, {}));
          break;
        }
        case "tools/list": {
          responses.push(
            rpcResult(id, {
              tools: DIARY_TOOLS.map((t) => ({
                name: t.name,
                title: t.title,
                description: t.description,
                inputSchema: t.inputSchema,
              })),
            })
          );
          break;
        }
        case "tools/call": {
          const p = (params ?? {}) as {
            name?: string;
            arguments?: Record<string, unknown>;
          };
          if (!p.name) {
            responses.push(rpcError(id, -32602, "缺少工具名 name"));
            break;
          }
          try {
            const text = await callDiaryTool(sb, p.name, p.arguments ?? {});
            responses.push(
              rpcResult(id, {
                content: [{ type: "text", text }],
                isError: false,
              })
            );
          } catch (e) {
            const msg = e instanceof Error ? e.message : String(e);
            responses.push(
              rpcResult(id, {
                content: [{ type: "text", text: JSON.stringify({ ok: false, error: msg }) }],
                isError: true,
              })
            );
          }
          break;
        }
        default: {
          responses.push(rpcError(id, -32601, `Method not found: ${method}`));
        }
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      responses.push(rpcError(id, -32603, `Internal error: ${msg}`));
    }
  }

  // 单条请求回单条响应；批量请求（老客户端）回数组
  if (Array.isArray(body)) return json(responses);
  return json(responses[0] ?? rpcError(null, -32603, "空请求"));
}
