-- Run this entire block in Supabase > SQL Editor > New query

-- Enable RLS (Row Level Security) on all tables so users only see their own data

create table public.clients (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users not null,
  name text not null,
  created_at timestamptz default now()
);
alter table public.clients enable row level security;
create policy "users see own clients" on public.clients for all using (auth.uid() = user_id);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users not null,
  name text not null,
  client_id uuid references public.clients(id) on delete set null,
  created_at timestamptz default now()
);
alter table public.projects enable row level security;
create policy "users see own projects" on public.projects for all using (auth.uid() = user_id);

create table public.tasks (
  id bigint primary key generated always as identity,
  user_id uuid references auth.users not null,
  name text not null,
  raw_for text,
  category text,
  type text not null default 'work',
  date text not null,
  sessions jsonb default '[]'::jsonb,
  resolved boolean default false,
  client_id uuid references public.clients(id) on delete set null,
  project_id uuid references public.projects(id) on delete set null,
  labels text[] default '{}',
  created_at timestamptz default now()
);
alter table public.tasks enable row level security;
create policy "users see own tasks" on public.tasks for all using (auth.uid() = user_id);

create table public.mappings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users not null,
  task_name_key text not null,
  client_id uuid references public.clients(id) on delete set null,
  project_id uuid references public.projects(id) on delete set null,
  unique (user_id, task_name_key)
);
alter table public.mappings enable row level security;
create policy "users see own mappings" on public.mappings for all using (auth.uid() = user_id);
