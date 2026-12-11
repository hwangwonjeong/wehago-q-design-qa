-- Q 디자인 검수 · Supabase 준비 (SQL Editor에 붙여 넣고 Run)
create table if not exists public.qa_docs (
  col text not null,
  id text not null,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (col, id)
);
alter table public.qa_docs enable row level security;
drop policy if exists "qa read" on public.qa_docs;
drop policy if exists "qa insert" on public.qa_docs;
drop policy if exists "qa update" on public.qa_docs;
drop policy if exists "qa delete" on public.qa_docs;
create policy "qa read"   on public.qa_docs for select to anon using (true);
create policy "qa insert" on public.qa_docs for insert to anon with check (true);
create policy "qa update" on public.qa_docs for update to anon using (true) with check (true);
create policy "qa delete" on public.qa_docs for delete to anon using (true);
alter table public.qa_docs replica identity full;
alter publication supabase_realtime add table public.qa_docs;
