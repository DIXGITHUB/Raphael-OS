-- Esquema completo de Raphael OS (tablas con prefijo ros_, aisladas con RLS + Realtime).

drop table if exists public.ros_habit_logs cascade;
drop table if exists public.ros_habits cascade;
drop table if exists public.ros_tasks cascade;
drop table if exists public.ros_goals cascade;
drop table if exists public.ros_money cascade;
drop table if exists public.ros_saving_goals cascade;
drop table if exists public.ros_books cascade;
drop table if exists public.ros_notes cascade;
drop table if exists public.ros_settings cascade;

create table public.ros_settings (
  user_id uuid primary key references auth.users on delete cascade,
  name text not null default 'Raphael',
  avatar text,
  accent text not null default '#d97706',
  sections jsonb not null default '[]'::jsonb,
  home_cards jsonb not null default '[]'::jsonb,
  lead_minutes int not null default 10,
  rest_seconds int not null default 120,
  photo_start date not null default current_date,
  photo_time time not null default '10:00',
  vlog_time time not null default '21:00',
  money_categories jsonb not null default '{}'::jsonb,
  lucius jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table public.ros_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null,
  note text not null default '',
  date date,
  time time,
  priority smallint not null default 2,
  repeat text not null default 'none' check (repeat in ('none','daily','days','weekly')),
  repeat_days smallint[] not null default '{}',
  done_at timestamptz,
  done_dates text[] not null default '{}',
  sort int not null default 0,
  created_at timestamptz not null default now()
);

create table public.ros_habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null,
  emoji text not null default '🐾',
  color text not null default '#d97706',
  days smallint[] not null default '{1,2,3,4,5,6,7}',
  time time,
  goal_type text not null default 'bool' check (goal_type in ('bool','count')),
  goal_amount numeric not null default 1,
  unit text not null default '',
  room text not null default 'estudio',
  weekly_target int,
  special boolean not null default false,
  subtitle text not null default '',
  archived boolean not null default false,
  sort int not null default 0,
  created_at timestamptz not null default now()
);

create table public.ros_habit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  habit_id uuid not null references public.ros_habits on delete cascade,
  date date not null,
  amount numeric not null default 1,
  unique (user_id, habit_id, date)
);

create table public.ros_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null,
  note text not null default '',
  kind text not null default 'month' check (kind in ('month','year','long')),
  due date,
  measure text not null default 'bool' check (measure in ('bool','number','steps')),
  target numeric not null default 1,
  current numeric not null default 0,
  unit text not null default '',
  steps jsonb not null default '[]'::jsonb,
  done_at timestamptz,
  sort int not null default 0,
  created_at timestamptz not null default now()
);

create table public.ros_saving_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null,
  target numeric not null check (target > 0),
  created_at timestamptz not null default now()
);

create table public.ros_money (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  kind text not null check (kind in ('income','expense','saving','reinvest')),
  amount numeric not null check (amount >= 0),
  date date not null default current_date,
  category text not null default '',
  note text not null default '',
  saving_goal_id uuid references public.ros_saving_goals on delete set null,
  created_at timestamptz not null default now()
);

create table public.ros_books (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null,
  author text not null default '',
  pages int not null default 0,
  current_page int not null default 0,
  status text not null default 'reading' check (status in ('want','reading','done')),
  rating smallint check (rating between 1 and 5),
  notes text not null default '',
  category text not null default '',
  finished_at date,
  created_at timestamptz not null default now()
);

create table public.ros_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null default '',
  body text not null default '',
  date date not null default current_date,
  tags text[] not null default '{}',
  diary boolean not null default false,
  mood text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

do $$
declare t text;
begin
  for t in select unnest(array[
    'ros_settings','ros_tasks','ros_habits','ros_habit_logs',
    'ros_goals','ros_saving_goals','ros_money','ros_books','ros_notes'
  ]) loop
    execute format('alter table public.%I enable row level security', t);
    execute format('alter table public.%I force row level security', t);
    execute format('drop policy if exists "dueno" on public.%I', t);
    execute format('create policy "dueno" on public.%I for all using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
    begin
      execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object then null;
    end;
  end loop;
end $$;
