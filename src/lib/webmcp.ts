"use client";

import type { SupabaseClient } from "@supabase/supabase-js";
import { DIARY_TOOLS, callDiaryTool } from "./mcp-tools";

/**
 * WebMCP 页面内工具注册（2026 规范）：
 * - 入口 document.modelContext（navigator.modelContext 为旧版回退）
 * - registerTool({ name, title, description, inputSchema, execute })，返回 Promise
 * - 注销通过 AbortSignal（unregisterTool 已从规范移除）
 * - execute 接收解析后的参数对象，resolve 为字符串
 * - 工具继承当前登录用户的会话，权限最终由 Supabase RLS 强制
 */
export type WebMCPHooks = {
  /** 任何写操作成功后触发，用于刷新界面 */
  onChanged?: () => void;
};

type ModelContextLike = {
  registerTool: (
    tool: Record<string, unknown>,
    opts?: { signal?: AbortSignal }
  ) => Promise<void> | void;
  waitForToolsUntil?: (p: Promise<unknown>) => void;
};

function getModelContext(): ModelContextLike | null {
  if (typeof document === "undefined" && typeof navigator === "undefined") return null;
  const d = document as unknown as { modelContext?: ModelContextLike };
  const n = navigator as unknown as { modelContext?: ModelContextLike };
  return d.modelContext ?? n.modelContext ?? null;
}

export function webMCPSupported(): boolean {
  return Boolean(getModelContext()?.registerTool);
}

/** 注册全部日记本工具；返回 cleanup（abort 即注销） */
export function registerDiaryWebMCP(
  sb: SupabaseClient,
  hooks: WebMCPHooks = {}
): () => void {
  const mc = getModelContext();
  if (!mc?.registerTool) return () => {};

  const controller = new AbortController();

  const registerAll = async () => {
    for (const meta of DIARY_TOOLS) {
      const tool = {
        name: meta.name,
        title: meta.title,
        description: meta.description,
        inputSchema: meta.inputSchema,
        execute: async (input: unknown) => {
          // 兼容不同实现的参数形态：直接对象 / { arguments } / 带 signal 的合并对象
          const raw = (input ?? {}) as Record<string, unknown>;
          const args = (
            typeof raw.arguments === "object" && raw.arguments !== null
              ? raw.arguments
              : raw
          ) as Record<string, unknown>;
          delete args.signal;
          const text = await callDiaryTool(sb, meta.name, args);
          if (
            hooks.onChanged &&
            [
              "write_diary",
              "delete_diary",
              "add_todo",
              "toggle_todo",
              "delete_todo",
            ].includes(meta.name)
          ) {
            try {
              hooks.onChanged();
            } catch {
              /* 刷新失败不影响工具结果 */
            }
          }
          return text; // 规范：execute resolve 为字符串
        },
      };
      try {
        await mc.registerTool(tool, { signal: controller.signal });
      } catch {
        // 重复注册或不支持的字段导致的失败不应打断其它工具
      }
    }
    // 告知浏览器 agent：工具仍在注册中，全部就绪前先等待
    try {
      mc.waitForToolsUntil?.(Promise.resolve());
    } catch {
      /* 旧实现没有该方法 */
    }
  };

  void registerAll();

  return () => {
    controller.abort();
  };
}
