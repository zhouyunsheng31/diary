# 日记本

> 🌐 线上地址：<https://diary-seven-brown.vercel.app> · 仓库：<https://github.com/zhouyunsheng31/diary>

一个纯粹的日记本 Web 应用：每天一页，日历翻页，待办随行。

- **首屏即日记**：打开就是今天的输入框，写完自动保存到今天
- **小日历 + 时间显示器**：顶栏常驻紧凑月历与秒级时钟
- **完整日历**：输入框下方的月历，点任意日期（过去/未来）即可为那天写日记、加待办
- **多账号隔离**：Supabase Auth + Postgres RLS，每个账号只能看到自己的内容
- **WebMCP**：所有功能都可被 AI 智能体调用（页面内 WebMCP + 远程 MCP 端点）

## 技术栈

Next.js 15 (App Router) · TypeScript · Tailwind CSS · Supabase（Auth + Postgres）· Vercel

## 本地开发

```bash
npm install
cp .env.example .env.local   # 填入 Supabase URL / anon key
npm run dev
```

## 环境变量

| 变量 | 说明 |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase 项目 URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon（publishable）key |

数据库结构见 `supabase/migrations/0001_init.sql`（建表 + RLS）。

## WebMCP / MCP

日记本的每个功能都有对应的智能体工具：

| 工具 | 功能 |
| --- | --- |
| `get_today` | 今天日期 + 今日日记 + 今日待办 |
| `get_diary` | 读取某天日记 |
| `write_diary` | 写日记（任意日期，replace / append） |
| `delete_diary` | 删除某天日记 |
| `add_todo` | 给某天添加待办 |
| `list_todos` | 列出某天待办 |
| `toggle_todo` | 完成 / 取消待办 |
| `delete_todo` | 删除待办 |
| `month_overview` | 月历标记概览 |
| `search_diary` | 全文搜索日记 |

### 1) 页面内 WebMCP（浏览器智能体）

按 [W3C WebMCP 2026 规范](https://developer.chrome.com/docs/ai/webmcp/updates)在页面加载后通过
`document.modelContext.registerTool()` 注册上述全部工具（带 AbortSignal 注销、`waitForToolsUntil` 就绪通知）。
Gemini in Chrome 等浏览器内智能体可直接发现并调用，工具以当前登录用户身份执行，权限由 RLS 强制。

### 2) 远程 MCP 端点（任意 MCP 客户端）

`POST /api/mcp`（Streamable HTTP，JSON-RPC 2.0）：

```jsonc
// initialize
{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"my-client","version":"1.0"}}}

// tools/list, tools/call …
```

鉴权：`Authorization: Bearer <Supabase access token>`（登录接口返回的 `access_token`）。
`GET /api/mcp` 返回端点说明与工具清单。

## 账号隔离设计

- 每行数据带 `user_id`，两表均启用 RLS，策略为 `auth.uid() = user_id`
- 网页端、页面内 WebMCP、远程 MCP 三条通道共用同一套鉴权与隔离规则

## 设计说明

设计参考[花叔 Design](https://github.com/alchaincyf/huashu-design)的原则：纸张质感的真实设计语言、克制的动效、全站红色只干一件事（标记"今天"与日期印章）、空/载/错态都经过设计、1440 与 375 双档响应式。
