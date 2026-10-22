-- Run once in Supabase Dashboard > SQL Editor to add fields required by
-- the student profile and the admin user directory.
alter table public.users
  add column if not exists status text not null default 'active';

alter table public.students
  add column if not exists year_of_study smallint,
  add column if not exists gender text;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.users'::regclass
      and conname = 'users_status_check'
  ) then
    alter table public.users
      add constraint users_status_check check (status in ('active', 'suspended'));
  end if;
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.students'::regclass
      and conname = 'students_year_of_study_check'
  ) then
    alter table public.students
      add constraint students_year_of_study_check
      check (year_of_study is null or year_of_study between 1 and 8);
  end if;
end;
$$;
