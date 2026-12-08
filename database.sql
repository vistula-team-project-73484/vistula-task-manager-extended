-- Run in the SQL Editor of your NEW Supabase project.
create table categories (
  id bigint generated always as identity primary key,
  name text not null
);

create table tasks (
  id bigint generated always as identity primary key,
  title text not null,
  description text,
  completed boolean default false,
  category_id bigint references categories(id) on delete set null
);

alter table categories enable row level security;
alter table tasks enable row level security;

-- Demo policies: public read/write with the publishable key (demo data only)
create policy "categories select" on categories for select using (true);
create policy "categories insert" on categories for insert with check (true);
create policy "tasks select" on tasks for select using (true);
create policy "tasks insert" on tasks for insert with check (true);
create policy "tasks update" on tasks for update using (true) with check (true);
create policy "tasks delete" on tasks for delete using (true);

insert into categories (name) values ('University'), ('Work'), ('Personal');
insert into tasks (title, description, completed, category_id) values
  ('Finish REST assignment', 'Spring Boot CRUD', false, 1),
  ('Read lecture notes', null, true, 1),
  ('Send weekly report', 'To the team lead', false, 2),
  ('Buy groceries', null, false, 3);
