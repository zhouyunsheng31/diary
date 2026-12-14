-- 日记本 · 初始化迁移
-- 多账号隔离：所有表带 user_id + RLS 策略（auth.uid() = user_id）

create table if not exists public.diary_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  entry_date date not null,
  content text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, entry_date)
);

create table if not exists public.todos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  entry_date date not null,
  text text not null,
  done boolean not null default false,
  position integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists diary_entries_user_date_idx
  on public.diary_entries (user_id, entry_date desc);

create index if not exists todos_user_date_idx
  on public.todos (user_id, entry_date, position);

-- 启用行级安全
alter table public.diary_entries enable row level security;
alter table public.todos enable row level security;

-- 日记表策略
create policy "diary_select_own" on public.diary_entries
  for select using (auth.uid() = user_id);
create policy "diary_insert_own" on public.diary_entries
  for insert with check (auth.uid() = user_id);
create policy "diary_update_own" on public.diary_entries
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "diary_delete_own" on public.diary_entries
  for delete using (auth.uid() = user_id);

-- 待办表策略
create policy "todos_select_own" on public.todos
  for select using (auth.uid() = user_id);
create policy "todos_insert_own" on public.todos
  for insert with check (auth.uid() = user_id);
create policy "todos_update_own" on public.todos
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "todos_delete_own" on public.todos
  for delete using (auth.uid() = user_id);
