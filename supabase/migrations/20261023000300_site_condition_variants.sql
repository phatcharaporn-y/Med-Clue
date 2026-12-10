-- Allow one case scenario to provide several skin-condition patterns.
-- The application can choose among equally weighted patterns for each attempt
-- and persist the selected pattern with the game session.

create table if not exists public.scenario_site_condition_sets (
  id uuid primary key default gen_random_uuid(),
  scenario_id uuid not null references public.case_scenarios(id) on delete cascade,
  pattern_code text not null,
  display_name text not null,
  is_first_play_default boolean not null default false,
  selection_weight numeric(6,3) not null default 1 check (selection_weight > 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (scenario_id, pattern_code),
  unique (id, scenario_id)
);

create unique index if not exists scenario_site_condition_sets_first_default_idx
  on public.scenario_site_condition_sets(scenario_id)
  where is_first_play_default;

create table if not exists public.scenario_site_condition_set_sites (
  id uuid primary key default gen_random_uuid(),
  condition_set_id uuid not null references public.scenario_site_condition_sets(id) on delete cascade,
  site_code text not null references public.injection_sites(site_code),
  is_normal boolean not null,
  injection_allowed boolean not null,
  condition_code text not null,
  condition_description text not null,
  score_points smallint not null default 0 check (score_points >= 0),
  unique (condition_set_id, site_code)
);

create index if not exists scenario_site_condition_set_sites_site_idx
  on public.scenario_site_condition_set_sites(site_code);

alter table public.game_sessions
  add column if not exists selected_site_condition_set_id uuid;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'game_sessions_site_condition_set_scenario_fkey'
      and conrelid = 'public.game_sessions'::regclass
  ) then
    alter table public.game_sessions
      add constraint game_sessions_site_condition_set_scenario_fkey
      foreign key (selected_site_condition_set_id, scenario_id)
      references public.scenario_site_condition_sets(id, scenario_id);
  end if;
end;
$$;

create index if not exists game_sessions_site_condition_set_idx
  on public.game_sessions(selected_site_condition_set_id);

alter table public.scenario_site_condition_sets enable row level security;
alter table public.scenario_site_condition_set_sites enable row level security;
revoke all on public.scenario_site_condition_sets, public.scenario_site_condition_set_sites from anon;
grant select, insert, update, delete
  on public.scenario_site_condition_sets, public.scenario_site_condition_set_sites to authenticated;

drop policy if exists scenario_site_condition_sets_authenticated_read
  on public.scenario_site_condition_sets;
drop policy if exists scenario_site_condition_sets_admin_manage
  on public.scenario_site_condition_sets;
create policy scenario_site_condition_sets_authenticated_read
  on public.scenario_site_condition_sets for select to authenticated using (true);
create policy scenario_site_condition_sets_admin_manage
  on public.scenario_site_condition_sets for all to authenticated
  using ((select private.is_medclue_admin()))
  with check ((select private.is_medclue_admin()));

drop policy if exists scenario_site_condition_set_sites_authenticated_read
  on public.scenario_site_condition_set_sites;
drop policy if exists scenario_site_condition_set_sites_admin_manage
  on public.scenario_site_condition_set_sites;
create policy scenario_site_condition_set_sites_authenticated_read
  on public.scenario_site_condition_set_sites for select to authenticated using (true);
create policy scenario_site_condition_set_sites_admin_manage
  on public.scenario_site_condition_set_sites for all to authenticated
  using ((select private.is_medclue_admin()))
  with check ((select private.is_medclue_admin()));

-- Each pattern contains all six sites. The baseline has one safe site, the
-- second pattern moves it to the left arm, and the third has two safe sites.
insert into public.scenario_site_condition_sets
  (scenario_id, pattern_code, display_name, is_first_play_default, selection_weight)
select s.id, pattern.pattern_code, pattern.display_name,
  pattern.is_first_play_default, pattern.selection_weight
from public.case_scenarios s
join public.game_cases c on c.id = s.case_id
cross join (values
  ('BASELINE', 'ต้นขาขวาเป็นจุดปกติ', false, 1.000::numeric),
  ('LEFT_ARM_SAFE', 'ต้นแขนซ้ายเป็นจุดปกติ', false, 1.000::numeric),
  ('TWO_SAFE_SITES', 'มีจุดปกติสองตำแหน่ง', false, 1.000::numeric),
  ('RIGHT_ARM_SAFE', 'ต้นแขนขวาเป็นจุดปกติ', false, 1.000::numeric),
  ('RIGHT_ABDOMEN_SAFE', 'หน้าท้องขวาเป็นจุดปกติ', false, 1.000::numeric),
  ('LEFT_THIGH_SAFE', 'ต้นขาซ้ายเป็นจุดปกติ', false, 1.000::numeric)
) pattern(pattern_code, display_name, is_first_play_default, selection_weight)
where c.case_code = 'EASY_CASE_01' and s.variant_code = 'BASELINE'
on conflict (scenario_id, pattern_code) do update set
  display_name = excluded.display_name,
  is_first_play_default = excluded.is_first_play_default,
  selection_weight = excluded.selection_weight,
  is_active = true;

with site_patterns(pattern_code, site_code, is_normal, injection_allowed,
  condition_code, condition_description, score_points) as (
  values
    ('BASELINE', 'LEFT_UPPER_ARM', false, false, 'REDNESS', 'พบรอยแดงบริเวณต้นแขนซ้าย', 8::smallint),
    ('BASELINE', 'RIGHT_UPPER_ARM', false, false, 'BRUISING', 'พบรอยช้ำเล็กน้อยบริเวณต้นแขนขวา', 8::smallint),
    ('BASELINE', 'LEFT_ABDOMEN', false, false, 'BRUISING', 'พบรอยช้ำบริเวณหน้าท้องซ้าย', 10::smallint),
    ('BASELINE', 'RIGHT_ABDOMEN', false, false, 'REDNESS', 'พบรอยแดงบริเวณหน้าท้องขวา', 10::smallint),
    ('BASELINE', 'RIGHT_THIGH', true, true, 'NORMAL', 'ผิวหนังเรียบ ไม่พบรอยแดง รอยช้ำ หรือแผล', 25::smallint),
    ('BASELINE', 'LEFT_THIGH', false, false, 'SCRATCH', 'พบรอยเกาบริเวณต้นขาซ้าย', 8::smallint),
    ('LEFT_ARM_SAFE', 'LEFT_UPPER_ARM', true, true, 'NORMAL', 'ผิวหนังเรียบ ไม่พบรอยแดง รอยช้ำ หรือแผล', 25::smallint),
    ('LEFT_ARM_SAFE', 'RIGHT_UPPER_ARM', false, false, 'BRUISING', 'พบรอยช้ำเล็กน้อยบริเวณต้นแขนขวา', 8::smallint),
    ('LEFT_ARM_SAFE', 'LEFT_ABDOMEN', false, false, 'BRUISING', 'พบรอยช้ำบริเวณหน้าท้องซ้าย', 10::smallint),
    ('LEFT_ARM_SAFE', 'RIGHT_ABDOMEN', false, false, 'REDNESS', 'พบรอยแดงบริเวณหน้าท้องขวา', 10::smallint),
    ('LEFT_ARM_SAFE', 'RIGHT_THIGH', false, false, 'SCRATCH', 'พบรอยเกาบริเวณต้นขาขวา', 8::smallint),
    ('LEFT_ARM_SAFE', 'LEFT_THIGH', false, false, 'SCRATCH', 'พบรอยเกาบริเวณต้นขาซ้าย', 8::smallint),
    ('RIGHT_ARM_SAFE', 'LEFT_UPPER_ARM', false, false, 'REDNESS', 'พบรอยแดงบริเวณต้นแขนซ้าย', 8::smallint),
    ('RIGHT_ARM_SAFE', 'RIGHT_UPPER_ARM', true, true, 'NORMAL', 'ผิวหนังเรียบ ไม่พบรอยแดง รอยช้ำ หรือแผล', 25::smallint),
    ('RIGHT_ARM_SAFE', 'LEFT_ABDOMEN', false, false, 'BRUISING', 'พบรอยช้ำบริเวณหน้าท้องซ้าย', 10::smallint),
    ('RIGHT_ARM_SAFE', 'RIGHT_ABDOMEN', false, false, 'REDNESS', 'พบรอยแดงบริเวณหน้าท้องขวา', 10::smallint),
    ('RIGHT_ARM_SAFE', 'RIGHT_THIGH', false, false, 'SCRATCH', 'พบรอยเกาบริเวณต้นขาขวา', 8::smallint),
    ('RIGHT_ARM_SAFE', 'LEFT_THIGH', false, false, 'SCRATCH', 'พบรอยเกาบริเวณต้นขาซ้าย', 8::smallint),
    ('RIGHT_ABDOMEN_SAFE', 'LEFT_UPPER_ARM', false, false, 'REDNESS', 'พบรอยแดงบริเวณต้นแขนซ้าย', 8::smallint),
    ('RIGHT_ABDOMEN_SAFE', 'RIGHT_UPPER_ARM', false, false, 'BRUISING', 'พบรอยช้ำเล็กน้อยบริเวณต้นแขนขวา', 8::smallint),
    ('RIGHT_ABDOMEN_SAFE', 'LEFT_ABDOMEN', false, false, 'BRUISING', 'พบรอยช้ำบริเวณหน้าท้องซ้าย', 10::smallint),
    ('RIGHT_ABDOMEN_SAFE', 'RIGHT_ABDOMEN', true, true, 'NORMAL', 'ผิวหนังเรียบ ไม่พบรอยแดง รอยช้ำ หรือแผล', 25::smallint),
    ('RIGHT_ABDOMEN_SAFE', 'RIGHT_THIGH', false, false, 'SCRATCH', 'พบรอยเกาบริเวณต้นขาขวา', 8::smallint),
    ('RIGHT_ABDOMEN_SAFE', 'LEFT_THIGH', false, false, 'SCRATCH', 'พบรอยเกาบริเวณต้นขาซ้าย', 8::smallint),
    ('LEFT_THIGH_SAFE', 'LEFT_UPPER_ARM', false, false, 'REDNESS', 'พบรอยแดงบริเวณต้นแขนซ้าย', 8::smallint),
    ('LEFT_THIGH_SAFE', 'RIGHT_UPPER_ARM', false, false, 'BRUISING', 'พบรอยช้ำเล็กน้อยบริเวณต้นแขนขวา', 8::smallint),
    ('LEFT_THIGH_SAFE', 'LEFT_ABDOMEN', false, false, 'BRUISING', 'พบรอยช้ำบริเวณหน้าท้องซ้าย', 10::smallint),
    ('LEFT_THIGH_SAFE', 'RIGHT_ABDOMEN', false, false, 'REDNESS', 'พบรอยแดงบริเวณหน้าท้องขวา', 10::smallint),
    ('LEFT_THIGH_SAFE', 'RIGHT_THIGH', false, false, 'SCRATCH', 'พบรอยเกาบริเวณต้นขาขวา', 8::smallint),
    ('LEFT_THIGH_SAFE', 'LEFT_THIGH', true, true, 'NORMAL', 'ผิวหนังเรียบ ไม่พบรอยแดง รอยช้ำ หรือแผล', 25::smallint),
    ('TWO_SAFE_SITES', 'LEFT_UPPER_ARM', false, false, 'REDNESS', 'พบรอยแดงบริเวณต้นแขนซ้าย', 8::smallint),
    ('TWO_SAFE_SITES', 'RIGHT_UPPER_ARM', false, false, 'BRUISING', 'พบรอยช้ำเล็กน้อยบริเวณต้นแขนขวา', 8::smallint),
    ('TWO_SAFE_SITES', 'LEFT_ABDOMEN', true, true, 'NORMAL', 'ผิวหนังเรียบ ไม่พบรอยแดง รอยช้ำ หรือแผล', 25::smallint),
    ('TWO_SAFE_SITES', 'RIGHT_ABDOMEN', false, false, 'REDNESS', 'พบรอยแดงบริเวณหน้าท้องขวา', 10::smallint),
    ('TWO_SAFE_SITES', 'RIGHT_THIGH', true, true, 'NORMAL', 'ผิวหนังเรียบ ไม่พบรอยแดง รอยช้ำ หรือแผล', 25::smallint),
    ('TWO_SAFE_SITES', 'LEFT_THIGH', false, false, 'SCRATCH', 'พบรอยเกาบริเวณต้นขาซ้าย', 8::smallint)
)
insert into public.scenario_site_condition_set_sites
  (condition_set_id, site_code, is_normal, injection_allowed, condition_code,
   condition_description, score_points)
select sets.id, site_patterns.site_code, site_patterns.is_normal,
  site_patterns.injection_allowed, site_patterns.condition_code,
  site_patterns.condition_description, site_patterns.score_points
from site_patterns
join public.scenario_site_condition_sets sets
  on sets.pattern_code = site_patterns.pattern_code
join public.case_scenarios s on s.id = sets.scenario_id and s.variant_code = 'BASELINE'
join public.game_cases c on c.id = s.case_id and c.case_code = 'EASY_CASE_01'
on conflict (condition_set_id, site_code) do update set
  is_normal = excluded.is_normal,
  injection_allowed = excluded.injection_allowed,
  condition_code = excluded.condition_code,
  condition_description = excluded.condition_description,
  score_points = excluded.score_points;
