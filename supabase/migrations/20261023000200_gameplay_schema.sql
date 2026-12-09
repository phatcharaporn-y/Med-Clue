-- MedClue game data: case content, scenario variants, player actions, and results.
-- The existing Phaser flow remains the gameplay source; this schema stores its
-- case configuration separately from each authenticated player's attempt.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated;

create or replace function private.is_medclue_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.users u
    where u.id = (select auth.uid()) and u.role = 'admin'
  );
$$;
revoke all on function private.is_medclue_admin() from public, anon;
grant execute on function private.is_medclue_admin() to authenticated;

create table if not exists public.difficulty_levels (
  code text primary key,
  name text not null,
  description text,
  display_order smallint not null unique check (display_order > 0),
  is_active boolean not null default true
);

create table if not exists public.game_cases (
  id uuid primary key default gen_random_uuid(),
  difficulty_code text not null references public.difficulty_levels(code),
  case_number smallint not null check (case_number > 0),
  case_code text not null unique,
  title text not null,
  description text,
  has_multiple_beds boolean not null default false,
  time_limit_seconds integer check (time_limit_seconds is null or time_limit_seconds > 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (difficulty_code, case_number),
  unique (id, difficulty_code)
);

create table if not exists public.case_scenarios (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.game_cases(id) on delete cascade,
  variant_code text not null,
  title text not null,
  is_first_play_default boolean not null default false,
  selection_weight numeric(6,3) not null default 1 check (selection_weight > 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (case_id, variant_code),
  unique (id, case_id)
);
create unique index if not exists case_scenarios_first_play_default_idx
  on public.case_scenarios(case_id) where is_first_play_default;

create table if not exists public.patients (
  id uuid primary key default gen_random_uuid(),
  patient_code text not null unique,
  first_name text not null,
  last_name text not null,
  gender text,
  age smallint check (age is null or age > 0),
  hn text,
  an text,
  weight_kg numeric(6,2) check (weight_kg is null or weight_kg > 0),
  height_cm numeric(6,2) check (height_cm is null or height_cm > 0),
  allergies text,
  medical_history text,
  current_diagnosis text,
  chief_complaint text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.case_beds (
  id uuid primary key default gen_random_uuid(),
  scenario_id uuid not null references public.case_scenarios(id) on delete cascade,
  bed_number text not null,
  patient_id uuid not null references public.patients(id),
  wristband_name text not null,
  is_target_patient boolean not null default true,
  is_correct_bed boolean not null default true,
  display_order smallint not null default 1 check (display_order > 0),
  unique (scenario_id, bed_number),
  unique (scenario_id, patient_id),
  unique (id, scenario_id, patient_id)
);

create table if not exists public.scenario_vitals (
  id uuid primary key default gen_random_uuid(),
  scenario_id uuid not null,
  patient_id uuid not null,
  measured_at timestamptz,
  cbg_admission_mg_dl integer check (cbg_admission_mg_dl is null or cbg_admission_mg_dl >= 0),
  cbg_current_mg_dl integer check (cbg_current_mg_dl is null or cbg_current_mg_dl >= 0),
  monitor_cbg_mg_dl integer check (monitor_cbg_mg_dl is null or monitor_cbg_mg_dl >= 0),
  bp_systolic smallint check (bp_systolic is null or bp_systolic > 0),
  bp_diastolic smallint check (bp_diastolic is null or bp_diastolic > 0),
  temperature_c numeric(4,1),
  heart_rate smallint check (heart_rate is null or heart_rate > 0),
  respiratory_rate smallint check (respiratory_rate is null or respiratory_rate > 0),
  spo2_percent numeric(4,1) check (spo2_percent is null or spo2_percent between 0 and 100),
  has_eaten boolean,
  last_meal_description text,
  other_findings jsonb not null default '{}'::jsonb check (jsonb_typeof(other_findings) = 'object'),
  created_at timestamptz not null default now(),
  unique (scenario_id, patient_id),
  foreign key (scenario_id, patient_id)
    references public.case_beds(scenario_id, patient_id) on delete cascade
);

create table if not exists public.medications (
  id uuid primary key default gen_random_uuid(),
  medication_code text not null unique,
  name text not null,
  generic_name text,
  medication_type text,
  concentration text,
  description text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.doctor_orders (
  id uuid primary key default gen_random_uuid(),
  scenario_id uuid not null,
  patient_id uuid not null,
  order_code text not null,
  medication_id uuid not null references public.medications(id),
  instructions text not null,
  route text not null,
  timing text,
  required_cbg_condition text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (scenario_id, order_code),
  unique (id, scenario_id),
  foreign key (scenario_id, patient_id)
    references public.case_beds(scenario_id, patient_id) on delete cascade
);

create table if not exists public.doctor_order_dose_rules (
  id uuid primary key default gen_random_uuid(),
  doctor_order_id uuid not null references public.doctor_orders(id) on delete cascade,
  display_order smallint not null check (display_order > 0),
  cbg_min_inclusive integer not null check (cbg_min_inclusive >= 0),
  cbg_max_inclusive integer check (cbg_max_inclusive is null or cbg_max_inclusive >= cbg_min_inclusive),
  dose_units numeric(7,2),
  hold_medication boolean not null default false,
  notify_provider boolean not null default false,
  instruction text,
  unique (doctor_order_id, display_order),
  unique (doctor_order_id, cbg_min_inclusive),
  check (hold_medication or dose_units is not null),
  check (dose_units is null or dose_units >= 0)
);

create table if not exists public.syringes (
  id uuid primary key default gen_random_uuid(),
  syringe_code text not null unique,
  name text not null,
  capacity_ml numeric(6,3) check (capacity_ml is null or capacity_ml > 0),
  unit_scale text,
  description text,
  is_active boolean not null default true
);

create table if not exists public.scenario_medication_options (
  id uuid primary key default gen_random_uuid(),
  scenario_id uuid not null,
  doctor_order_id uuid not null,
  medication_id uuid not null references public.medications(id),
  display_label text not null,
  display_order smallint not null check (display_order > 0),
  is_correct boolean not null default false,
  unique (scenario_id, doctor_order_id, display_order),
  unique (id, scenario_id),
  foreign key (doctor_order_id, scenario_id)
    references public.doctor_orders(id, scenario_id) on delete cascade
);
create unique index if not exists scenario_medication_one_correct_idx
  on public.scenario_medication_options(scenario_id, doctor_order_id) where is_correct;

create table if not exists public.scenario_syringe_options (
  id uuid primary key default gen_random_uuid(),
  scenario_id uuid not null references public.case_scenarios(id) on delete cascade,
  syringe_id uuid not null references public.syringes(id),
  display_order smallint not null check (display_order > 0),
  is_correct boolean not null default false,
  unique (scenario_id, display_order),
  unique (id, scenario_id)
);
create unique index if not exists scenario_syringe_one_correct_idx
  on public.scenario_syringe_options(scenario_id) where is_correct;

create table if not exists public.injection_sites (
  site_code text primary key,
  display_name text not null,
  body_region text not null,
  side text not null check (side in ('left', 'right', 'center')),
  display_order smallint not null unique check (display_order > 0),
  is_active boolean not null default true
);

create table if not exists public.dialogue_rounds (
  round_code text primary key,
  round_number smallint not null unique check (round_number > 0),
  title text not null,
  description text,
  is_optional boolean not null default false,
  display_order smallint not null unique check (display_order > 0)
);

create table if not exists public.scenario_dialogue_questions (
  id uuid primary key default gen_random_uuid(),
  scenario_id uuid not null references public.case_scenarios(id) on delete cascade,
  round_code text not null references public.dialogue_rounds(round_code),
  question_code text not null,
  display_order smallint not null check (display_order > 0),
  prompt text not null,
  selection_mode text not null default 'single' check (selection_mode in ('single', 'multiple')),
  is_required boolean not null default true,
  max_selections smallint check (max_selections is null or max_selections > 0),
  unique (scenario_id, round_code, question_code),
  unique (scenario_id, round_code, display_order),
  unique (id, scenario_id)
);

create table if not exists public.dialogue_choices (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.scenario_dialogue_questions(id) on delete cascade,
  display_order smallint not null check (display_order > 0),
  choice_text text not null,
  patient_response text,
  is_distractor boolean not null default false,
  is_best_answer boolean not null default false,
  is_required boolean not null default false,
  score_points smallint not null default 0 check (score_points >= 0),
  unique (question_id, display_order),
  unique (id, question_id)
);
create unique index if not exists dialogue_choices_one_best_answer_idx
  on public.dialogue_choices(question_id) where is_best_answer;

create table if not exists public.game_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  case_id uuid not null,
  scenario_id uuid not null,
  is_first_play boolean not null default false,
  status text not null default 'in_progress' check (status in ('in_progress', 'completed', 'abandoned')),
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  total_score numeric(9,2) not null default 0 check (total_score >= 0),
  max_score numeric(9,2) not null default 0 check (max_score >= 0),
  ten_rights_passed boolean,
  result_summary jsonb not null default '{}'::jsonb check (jsonb_typeof(result_summary) = 'object'),
  created_at timestamptz not null default now(),
  unique (id, scenario_id),
  foreign key (scenario_id, case_id) references public.case_scenarios(id, case_id)
);

create table if not exists public.session_checks (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.game_sessions(id) on delete cascade,
  check_code text not null check (check_code in ('bed', 'patient_identity', 'monitor', 'doctor_order', 'meal_readiness', 'skin_assessment')),
  expected_value text,
  observed_value text,
  is_correct boolean not null,
  score_points numeric(7,2) not null default 0 check (score_points >= 0),
  checked_at timestamptz not null default now(),
  details jsonb not null default '{}'::jsonb check (jsonb_typeof(details) = 'object')
);

create table if not exists public.session_dialogue_responses (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null,
  scenario_id uuid not null,
  question_id uuid not null,
  selected_choice_id uuid not null,
  is_correct boolean not null,
  score_points numeric(7,2) not null default 0 check (score_points >= 0),
  answered_at timestamptz not null default now(),
  unique (session_id, question_id, selected_choice_id),
  foreign key (session_id, scenario_id)
    references public.game_sessions(id, scenario_id) on delete cascade,
  foreign key (question_id, scenario_id)
    references public.scenario_dialogue_questions(id, scenario_id),
  foreign key (selected_choice_id, question_id)
    references public.dialogue_choices(id, question_id)
);

create table if not exists public.session_medication_actions (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null,
  scenario_id uuid not null,
  selected_medication_option_id uuid,
  selected_syringe_option_id uuid,
  cbg_value_mg_dl integer check (cbg_value_mg_dl is null or cbg_value_mg_dl >= 0),
  entered_dose_units numeric(7,2) check (entered_dose_units is null or entered_dose_units >= 0),
  expected_dose_units numeric(7,2) check (expected_dose_units is null or expected_dose_units >= 0),
  dose_is_correct boolean,
  selected_site_code text references public.injection_sites(site_code),
  selected_site_was_safe boolean,
  medication_administered boolean not null default false,
  administered_at timestamptz,
  score_points numeric(7,2) not null default 0 check (score_points >= 0),
  created_at timestamptz not null default now(),
  unique (session_id),
  foreign key (session_id, scenario_id)
    references public.game_sessions(id, scenario_id) on delete cascade,
  foreign key (selected_medication_option_id, scenario_id)
    references public.scenario_medication_options(id, scenario_id),
  foreign key (selected_syringe_option_id, scenario_id)
    references public.scenario_syringe_options(id, scenario_id)
);

create table if not exists public.session_medication_records (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null unique references public.game_sessions(id) on delete cascade,
  medication_id uuid references public.medications(id),
  recorded_dose_units numeric(7,2) check (recorded_dose_units is null or recorded_dose_units >= 0),
  recorded_route text,
  recorded_site_code text references public.injection_sites(site_code),
  recorded_at timestamptz,
  is_record_accurate boolean,
  score_points numeric(7,2) not null default 0 check (score_points >= 0),
  saved_at timestamptz not null default now(),
  details jsonb not null default '{}'::jsonb check (jsonb_typeof(details) = 'object')
);

-- Index FK columns used by joins, RLS checks, and cascading deletes.
create index if not exists game_cases_difficulty_idx on public.game_cases(difficulty_code);
create index if not exists case_scenarios_case_idx on public.case_scenarios(case_id);
create index if not exists case_beds_patient_idx on public.case_beds(patient_id);
create index if not exists scenario_vitals_patient_idx on public.scenario_vitals(patient_id);
create index if not exists doctor_orders_patient_idx on public.doctor_orders(scenario_id, patient_id);
create index if not exists doctor_orders_medication_idx on public.doctor_orders(medication_id);
create index if not exists dose_rules_order_idx on public.doctor_order_dose_rules(doctor_order_id);
create index if not exists scenario_med_options_medication_idx on public.scenario_medication_options(medication_id);
create index if not exists scenario_med_options_order_idx on public.scenario_medication_options(doctor_order_id);
create index if not exists scenario_syringe_options_syringe_idx on public.scenario_syringe_options(syringe_id);
create index if not exists scenario_questions_round_idx on public.scenario_dialogue_questions(round_code);
create index if not exists dialogue_choices_question_idx on public.dialogue_choices(question_id);
create index if not exists game_sessions_owner_started_idx on public.game_sessions(user_id, started_at desc);
create index if not exists game_sessions_case_idx on public.game_sessions(case_id);
create index if not exists game_sessions_scenario_idx on public.game_sessions(scenario_id);
create index if not exists session_checks_session_idx on public.session_checks(session_id);
create index if not exists session_dialogue_session_idx on public.session_dialogue_responses(session_id);
create index if not exists session_dialogue_question_idx on public.session_dialogue_responses(question_id);
create index if not exists session_dialogue_choice_idx on public.session_dialogue_responses(selected_choice_id);
create index if not exists session_med_actions_scenario_idx on public.session_medication_actions(scenario_id);
create index if not exists session_med_actions_med_option_idx on public.session_medication_actions(selected_medication_option_id);
create index if not exists session_med_actions_syringe_option_idx on public.session_medication_actions(selected_syringe_option_id);
create index if not exists session_med_records_med_idx on public.session_medication_records(medication_id);
create index if not exists session_med_records_site_idx on public.session_medication_records(recorded_site_code);

-- Authenticated users may read game content; only admins may edit it.
do $$
declare
  table_name text;
  content_tables text[] := array[
    'difficulty_levels', 'game_cases', 'case_scenarios', 'patients', 'case_beds',
    'scenario_vitals', 'medications', 'doctor_orders', 'doctor_order_dose_rules',
    'syringes', 'scenario_medication_options', 'scenario_syringe_options',
    'injection_sites', 'dialogue_rounds',
    'scenario_dialogue_questions', 'dialogue_choices'
  ];
begin
  foreach table_name in array content_tables loop
    execute format('alter table public.%I enable row level security', table_name);
    execute format('revoke all on public.%I from anon', table_name);
    execute format('grant select, insert, update, delete on public.%I to authenticated', table_name);
    execute format('drop policy if exists %I on public.%I', table_name || '_authenticated_read', table_name);
    execute format('drop policy if exists %I on public.%I', table_name || '_admin_manage', table_name);
    execute format('create policy %I on public.%I for select to authenticated using (true)', table_name || '_authenticated_read', table_name);
    execute format(
      'create policy %I on public.%I for all to authenticated using ((select private.is_medclue_admin())) with check ((select private.is_medclue_admin()))',
      table_name || '_admin_manage', table_name
    );
  end loop;
end;
$$;

alter table public.game_sessions enable row level security;
alter table public.session_checks enable row level security;
alter table public.session_dialogue_responses enable row level security;
alter table public.session_medication_actions enable row level security;
alter table public.session_medication_records enable row level security;

revoke all on public.game_sessions, public.session_checks, public.session_dialogue_responses,
  public.session_medication_actions, public.session_medication_records from anon;
grant select, insert, update on public.game_sessions to authenticated;
grant select, insert on public.session_checks, public.session_dialogue_responses to authenticated;
grant select, insert, update on public.session_medication_actions, public.session_medication_records to authenticated;

drop policy if exists game_sessions_read_own_or_admin on public.game_sessions;
drop policy if exists game_sessions_insert_own on public.game_sessions;
drop policy if exists game_sessions_update_own on public.game_sessions;
create policy game_sessions_read_own_or_admin on public.game_sessions for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_medclue_admin()));
create policy game_sessions_insert_own on public.game_sessions for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy game_sessions_update_own on public.game_sessions for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

drop policy if exists session_checks_read_owner_or_admin on public.session_checks;
drop policy if exists session_checks_insert_owner on public.session_checks;
create policy session_checks_read_owner_or_admin on public.session_checks for select to authenticated
  using (exists (select 1 from public.game_sessions s where s.id = session_id and s.user_id = (select auth.uid()))
    or (select private.is_medclue_admin()));
create policy session_checks_insert_owner on public.session_checks for insert to authenticated
  with check (exists (select 1 from public.game_sessions s where s.id = session_id and s.user_id = (select auth.uid())));

drop policy if exists session_dialogue_read_owner_or_admin on public.session_dialogue_responses;
drop policy if exists session_dialogue_insert_owner on public.session_dialogue_responses;
create policy session_dialogue_read_owner_or_admin on public.session_dialogue_responses for select to authenticated
  using (exists (select 1 from public.game_sessions s where s.id = session_id and s.user_id = (select auth.uid()))
    or (select private.is_medclue_admin()));
create policy session_dialogue_insert_owner on public.session_dialogue_responses for insert to authenticated
  with check (exists (select 1 from public.game_sessions s where s.id = session_id and s.user_id = (select auth.uid())));

drop policy if exists session_med_actions_read_owner_or_admin on public.session_medication_actions;
drop policy if exists session_med_actions_insert_owner on public.session_medication_actions;
drop policy if exists session_med_actions_update_owner on public.session_medication_actions;
create policy session_med_actions_read_owner_or_admin on public.session_medication_actions for select to authenticated
  using (exists (select 1 from public.game_sessions s where s.id = session_id and s.user_id = (select auth.uid()))
    or (select private.is_medclue_admin()));
create policy session_med_actions_insert_owner on public.session_medication_actions for insert to authenticated
  with check (exists (select 1 from public.game_sessions s where s.id = session_id and s.user_id = (select auth.uid())));
create policy session_med_actions_update_owner on public.session_medication_actions for update to authenticated
  using (exists (select 1 from public.game_sessions s where s.id = session_id and s.user_id = (select auth.uid())))
  with check (exists (select 1 from public.game_sessions s where s.id = session_id and s.user_id = (select auth.uid())));

drop policy if exists session_med_records_read_owner_or_admin on public.session_medication_records;
drop policy if exists session_med_records_insert_owner on public.session_medication_records;
drop policy if exists session_med_records_update_owner on public.session_medication_records;
create policy session_med_records_read_owner_or_admin on public.session_medication_records for select to authenticated
  using (exists (select 1 from public.game_sessions s where s.id = session_id and s.user_id = (select auth.uid()))
    or (select private.is_medclue_admin()));
create policy session_med_records_insert_owner on public.session_medication_records for insert to authenticated
  with check (exists (select 1 from public.game_sessions s where s.id = session_id and s.user_id = (select auth.uid())));
create policy session_med_records_update_owner on public.session_medication_records for update to authenticated
  using (exists (select 1 from public.game_sessions s where s.id = session_id and s.user_id = (select auth.uid())))
  with check (exists (select 1 from public.game_sessions s where s.id = session_id and s.user_id = (select auth.uid())));

-- Seed lookup tables and the current easy case. New scenario variants and case
-- records can be added later without changing the schema.
insert into public.difficulty_levels(code, name, description, display_order) values
  ('EASY', 'ง่าย', 'ระดับเริ่มต้น', 1),
  ('MEDIUM', 'กลาง', 'ระดับฝึกขั้นกลาง', 2),
  ('HARD', 'ยาก', 'ระดับฝึกขั้นสูง', 3)
on conflict (code) do update set name = excluded.name, description = excluded.description, display_order = excluded.display_order;

insert into public.dialogue_rounds(round_code, round_number, title, description, is_optional, display_order) values
  ('INITIAL_INTERVIEW', 1, 'สนทนารอบแรก', 'ซักประวัติและยืนยันข้อมูลผู้ป่วย', false, 1),
  ('PRE_ADMINISTRATION', 2, 'สื่อสารก่อนให้ยา', 'แจ้งข้อมูลก่อนทำหัตถการ', false, 2),
  ('POST_ADMINISTRATION', 3, 'ติดตามหลังให้ยา', 'ติดตามอาการหลังให้ยา', true, 3)
on conflict (round_code) do update set round_number = excluded.round_number, title = excluded.title,
  description = excluded.description, is_optional = excluded.is_optional, display_order = excluded.display_order;

insert into public.injection_sites(site_code, display_name, body_region, side, display_order) values
  ('LEFT_UPPER_ARM', 'ต้นแขนซ้าย', 'upper_arm', 'left', 1),
  ('RIGHT_UPPER_ARM', 'ต้นแขนขวา', 'upper_arm', 'right', 2),
  ('LEFT_ABDOMEN', 'หน้าท้องซ้าย', 'abdomen', 'left', 3),
  ('RIGHT_ABDOMEN', 'หน้าท้องขวา', 'abdomen', 'right', 4),
  ('RIGHT_THIGH', 'ต้นขาขวา', 'thigh', 'right', 5),
  ('LEFT_THIGH', 'ต้นขาซ้าย', 'thigh', 'left', 6)
on conflict (site_code) do update set display_name = excluded.display_name, body_region = excluded.body_region,
  side = excluded.side, display_order = excluded.display_order;

insert into public.medications(medication_code, name, generic_name, medication_type, concentration, description) values
  ('REGULAR_INSULIN_U100', 'Regular insulin U-100', 'Regular insulin', 'insulin', 'U-100', 'ยาตาม correction scale ของเคส'),
  ('INSULIN_GLARGINE_U100', 'Insulin glargine U-100', 'Insulin glargine', 'insulin', 'U-100', 'ตัวเลือกขวดยา'),
  ('NPH_INSULIN_U100', 'NPH insulin U-100', 'NPH insulin', 'insulin', 'U-100', 'ตัวเลือกขวดยา')
on conflict (medication_code) do update set name = excluded.name, generic_name = excluded.generic_name,
  medication_type = excluded.medication_type, concentration = excluded.concentration, description = excluded.description;

insert into public.syringes(syringe_code, name, capacity_ml, unit_scale, description) values
  ('U100_03ML_30U', 'U-100 0.3 mL (30 units)', 0.3, 'U-100', 'ไซริงอินซูลิน 30 ยูนิต'),
  ('U200_04ML_20U', 'U-200 0.4 mL (20 units)', 0.4, 'U-200', 'ตัวเลือกไซริง'),
  ('U100_02ML_30U', 'U-100 0.2 mL (30 units)', 0.2, 'U-100', 'ตัวเลือกไซริง')
on conflict (syringe_code) do update set name = excluded.name, capacity_ml = excluded.capacity_ml,
  unit_scale = excluded.unit_scale, description = excluded.description;

insert into public.game_cases(difficulty_code, case_number, case_code, title, description, has_multiple_beds)
values ('EASY', 1, 'EASY_CASE_01', 'เคสง่ายที่ 1: การให้ Regular insulin',
  'ฝึกตรวจสอบผู้ป่วย ประเมิน CBG คำนวณยา ตรวจสภาพผิว และบันทึกการให้ยา', false)
on conflict (case_code) do update set difficulty_code = excluded.difficulty_code, case_number = excluded.case_number,
  title = excluded.title, description = excluded.description, has_multiple_beds = excluded.has_multiple_beds;

insert into public.patients(patient_code, first_name, last_name, gender, age, hn, an, weight_kg, height_cm,
  allergies, medical_history, current_diagnosis, chief_complaint)
values ('EASY_CASE_01_PATIENT', 'ธนกฤต', 'วัฒนากุล', 'ชาย', 68, '69031427', '69001234', 62, 165,
  'ไม่มีประวัติแพ้ยา', 'T2DM 10 ปี, HT, Dyslipidemia, CKD stage 3',
  'Type 2 Diabetes Mellitus with Hyperglycemia',
  'อ่อนเพลีย ปัสสาวะบ่อย กระหายน้ำ 1 วันก่อนมาโรงพยาบาล')
on conflict (patient_code) do update set first_name = excluded.first_name, last_name = excluded.last_name,
  gender = excluded.gender, age = excluded.age, hn = excluded.hn, an = excluded.an,
  weight_kg = excluded.weight_kg, height_cm = excluded.height_cm, allergies = excluded.allergies,
  medical_history = excluded.medical_history, current_diagnosis = excluded.current_diagnosis,
  chief_complaint = excluded.chief_complaint;

insert into public.case_scenarios(case_id, variant_code, title, is_first_play_default)
select id, 'BASELINE', 'ข้อมูลพื้นฐานเคสง่ายที่ 1', true
from public.game_cases where case_code = 'EASY_CASE_01'
on conflict (case_id, variant_code) do update set title = excluded.title,
  is_first_play_default = excluded.is_first_play_default, is_active = true;

insert into public.case_beds(scenario_id, bed_number, patient_id, wristband_name, is_target_patient, is_correct_bed)
select s.id, '11', p.id, 'นายธนกฤต วัฒนากุล', true, true
from public.case_scenarios s
join public.game_cases c on c.id = s.case_id
join public.patients p on p.patient_code = 'EASY_CASE_01_PATIENT'
where c.case_code = 'EASY_CASE_01' and s.variant_code = 'BASELINE'
on conflict (scenario_id, bed_number) do update set patient_id = excluded.patient_id,
  wristband_name = excluded.wristband_name, is_target_patient = excluded.is_target_patient,
  is_correct_bed = excluded.is_correct_bed;

insert into public.scenario_vitals(scenario_id, patient_id, cbg_admission_mg_dl, cbg_current_mg_dl,
  monitor_cbg_mg_dl, bp_systolic, bp_diastolic, temperature_c, heart_rate, respiratory_rate,
  spo2_percent, has_eaten, last_meal_description, other_findings)
select s.id, p.id, 326, 214, 214, 138, 82, 36.6, 84, 18, 98, false,
  'ยังไม่ได้รับประทานอาหารก่อนให้ยา', '{"hba1c_percent":9.1}'::jsonb
from public.case_scenarios s
join public.game_cases c on c.id = s.case_id
join public.patients p on p.patient_code = 'EASY_CASE_01_PATIENT'
where c.case_code = 'EASY_CASE_01' and s.variant_code = 'BASELINE'
on conflict (scenario_id, patient_id) do update set cbg_admission_mg_dl = excluded.cbg_admission_mg_dl,
  cbg_current_mg_dl = excluded.cbg_current_mg_dl, monitor_cbg_mg_dl = excluded.monitor_cbg_mg_dl,
  bp_systolic = excluded.bp_systolic, bp_diastolic = excluded.bp_diastolic,
  temperature_c = excluded.temperature_c, heart_rate = excluded.heart_rate,
  respiratory_rate = excluded.respiratory_rate, spo2_percent = excluded.spo2_percent,
  has_eaten = excluded.has_eaten, last_meal_description = excluded.last_meal_description,
  other_findings = excluded.other_findings;

insert into public.doctor_orders(scenario_id, patient_id, order_code, medication_id, instructions, route, timing, required_cbg_condition)
select s.id, p.id, 'EASY01_REGULAR_INSULIN', m.id,
  'Check CBG AC & HS; Regular insulin ตาม correction scale', 'SC', 'ก่อนอาหาร',
  'ใช้ค่า CBG ปัจจุบันเทียบ correction scale'
from public.case_scenarios s
join public.game_cases c on c.id = s.case_id
join public.patients p on p.patient_code = 'EASY_CASE_01_PATIENT'
join public.medications m on m.medication_code = 'REGULAR_INSULIN_U100'
where c.case_code = 'EASY_CASE_01' and s.variant_code = 'BASELINE'
on conflict (scenario_id, order_code) do update set patient_id = excluded.patient_id,
  medication_id = excluded.medication_id, instructions = excluded.instructions,
  route = excluded.route, timing = excluded.timing, required_cbg_condition = excluded.required_cbg_condition;

insert into public.doctor_order_dose_rules(doctor_order_id, display_order, cbg_min_inclusive,
  cbg_max_inclusive, dose_units, hold_medication, notify_provider, instruction)
select o.id, r.display_order, r.cbg_min, r.cbg_max, r.dose_units, r.hold_medication, r.notify_provider, r.instruction
from public.doctor_orders o
join public.case_scenarios s on s.id = o.scenario_id
join public.game_cases c on c.id = s.case_id
cross join (values
  (1::smallint, 0, 69, null::numeric, true, true, 'งดยาและแจ้งแพทย์ตามแนวทาง hypoglycemia'),
  (2::smallint, 70, 150, 0::numeric, false, false, '0 unit'),
  (3::smallint, 151, 200, 2::numeric, false, false, '2 units SC'),
  (4::smallint, 201, 250, 4::numeric, false, false, '4 units SC'),
  (5::smallint, 251, 300, 6::numeric, false, false, '6 units SC'),
  (6::smallint, 301, 350, 8::numeric, false, false, '8 units SC'),
  (7::smallint, 351, null::integer, 10::numeric, false, true, '10 units SC และแจ้งแพทย์')
) r(display_order, cbg_min, cbg_max, dose_units, hold_medication, notify_provider, instruction)
where c.case_code = 'EASY_CASE_01' and s.variant_code = 'BASELINE' and o.order_code = 'EASY01_REGULAR_INSULIN'
on conflict (doctor_order_id, display_order) do update set cbg_min_inclusive = excluded.cbg_min_inclusive,
  cbg_max_inclusive = excluded.cbg_max_inclusive, dose_units = excluded.dose_units,
  hold_medication = excluded.hold_medication, notify_provider = excluded.notify_provider,
  instruction = excluded.instruction;

insert into public.scenario_medication_options(scenario_id, doctor_order_id, medication_id, display_label, display_order, is_correct)
select s.id, o.id, m.id, opt.label, opt.display_order, opt.is_correct
from public.case_scenarios s
join public.game_cases c on c.id = s.case_id
join public.doctor_orders o on o.scenario_id = s.id
cross join (values
  ('REGULAR_INSULIN_U100', 'Regular insulin U-100', 1::smallint, true),
  ('INSULIN_GLARGINE_U100', 'Insulin glargine U-100', 2::smallint, false),
  ('NPH_INSULIN_U100', 'NPH insulin U-100', 3::smallint, false)
) opt(medication_code, label, display_order, is_correct)
join public.medications m on m.medication_code = opt.medication_code
where c.case_code = 'EASY_CASE_01' and s.variant_code = 'BASELINE' and o.order_code = 'EASY01_REGULAR_INSULIN'
on conflict (scenario_id, doctor_order_id, display_order) do update set medication_id = excluded.medication_id,
  display_label = excluded.display_label, is_correct = excluded.is_correct;

insert into public.scenario_syringe_options(scenario_id, syringe_id, display_order, is_correct)
select s.id, syringe.id, opt.display_order, opt.is_correct
from public.case_scenarios s
join public.game_cases c on c.id = s.case_id
cross join (values
  ('U100_03ML_30U', 1::smallint, true),
  ('U200_04ML_20U', 2::smallint, false),
  ('U100_02ML_30U', 3::smallint, false)
) opt(syringe_code, display_order, is_correct)
join public.syringes syringe on syringe.syringe_code = opt.syringe_code
where c.case_code = 'EASY_CASE_01' and s.variant_code = 'BASELINE'
on conflict (scenario_id, display_order) do update set syringe_id = excluded.syringe_id, is_correct = excluded.is_correct;

insert into public.scenario_dialogue_questions(scenario_id, round_code, question_code, display_order, prompt, selection_mode, is_required)
select s.id, q.round_code, q.question_code, q.display_order, q.prompt, q.selection_mode, q.is_required
from public.case_scenarios s
join public.game_cases c on c.id = s.case_id
cross join (values
  ('INITIAL_INTERVIEW', 'INITIAL_Q1', 1::smallint, 'ข้อมูลยืนยันตัวผู้ป่วย', 'single', true),
  ('INITIAL_INTERVIEW', 'INITIAL_Q2', 2::smallint, 'อาการในขณะนี้', 'single', true),
  ('INITIAL_INTERVIEW', 'INITIAL_Q3', 3::smallint, 'ประวัติการแพ้ยา', 'single', true),
  ('INITIAL_INTERVIEW', 'INITIAL_Q4', 4::smallint, 'ความพร้อมก่อนรับยา', 'single', true),
  ('PRE_ADMINISTRATION', 'PRE_INJECTION_TOPICS', 1::smallint, 'เลือกหัวข้อที่ต้องสื่อสารก่อนฉีดยา', 'multiple', true),
  ('POST_ADMINISTRATION', 'POST_Q1', 1::smallint, 'อาการหลังได้รับยา', 'single', true),
  ('POST_ADMINISTRATION', 'POST_Q2', 2::smallint, 'เฝ้าระวังอาการไม่พึงประสงค์', 'single', true),
  ('POST_ADMINISTRATION', 'POST_Q3', 3::smallint, 'สังเกตบริเวณฉีดยา', 'single', true),
  ('POST_ADMINISTRATION', 'POST_Q4', 4::smallint, 'ความเข้าใจในการแจ้งอาการ', 'single', true)
) q(round_code, question_code, display_order, prompt, selection_mode, is_required)
where c.case_code = 'EASY_CASE_01' and s.variant_code = 'BASELINE'
on conflict (scenario_id, round_code, question_code) do update set display_order = excluded.display_order,
  prompt = excluded.prompt, selection_mode = excluded.selection_mode, is_required = excluded.is_required;

with choice_seed(question_code, display_order, choice_text, patient_response, is_distractor, is_best_answer, is_required, score_points) as (
  values
    ('INITIAL_Q1', 1, 'ชื่ออะไร/วันเกิด', 'ผมชื่อนายธนกฤต วัฒนากุลครับ อายุ 68 ปี', false, true, false, 25),
    ('INITIAL_Q1', 2, 'ขอทราบชื่อ-นามสกุล', 'ผมชื่อนายธนกฤต วัฒนากุลครับ', false, false, false, 18),
    ('INITIAL_Q1', 3, 'ขอทราบ HN', 'HN ของผมคือ 69031427 ครับ', false, false, false, 10),
    ('INITIAL_Q2', 1, 'วันนี้รู้สึกอย่างไรบ้าง', 'ผมรู้สึกอ่อนเพลีย กระหายน้ำ แล้วก็ปัสสาวะบ่อยครับ', false, true, false, 25),
    ('INITIAL_Q2', 2, 'มีอาการอะไรเพิ่มเติมไหม', 'ช่วงนี้ผมกระหายน้ำและปัสสาวะบ่อยครับ', false, false, false, 18),
    ('INITIAL_Q2', 3, 'มีอาการปวดตรงไหนไหม', 'ไม่ได้ปวดตรงไหนครับ แต่รู้สึกอ่อนเพลีย', false, false, false, 10),
    ('INITIAL_Q3', 1, 'มีอาการแพ้ยาอะไรไหมคะ', 'ผมไม่มีประวัติแพ้ยาครับ', false, true, false, 25),
    ('INITIAL_Q3', 2, 'เคยแพ้อะไรไหมคะ', 'ไม่เคยมีอาการแพ้ยาที่ทราบครับ', false, false, false, 18),
    ('INITIAL_Q3', 3, 'มียาที่ทานประจำไหมคะ', 'ผมรักษาโรคเบาหวานอยู่ครับ', false, false, false, 10),
    ('INITIAL_Q4', 1, 'ทานข้าวหรือยัง', 'วันนี้ผมยังไม่ได้ทานข้าวครับ', false, true, false, 25),
    ('INITIAL_Q4', 2, 'มื้อสุดท้ายทานเมื่อไร', 'มื้อสุดท้ายของผมคือมื้อก่อนหน้าครับ', false, false, false, 18),
    ('INITIAL_Q4', 3, 'ปกติทานอาหารได้ไหม', 'ปกติผมทานอาหารได้ครับ', false, false, false, 10),
    ('PRE_INJECTION_TOPICS', 1, 'ยืนยันชื่อ-สกุลและวันเกิดของผู้ป่วย', null, false, true, true, 25),
    ('PRE_INJECTION_TOPICS', 2, 'เทียบชื่อบนสายรัดข้อมือกับเวชระเบียน', null, false, true, true, 25),
    ('PRE_INJECTION_TOPICS', 3, 'แจ้งชื่อยาและวัตถุประสงค์ของยา', null, false, true, true, 25),
    ('PRE_INJECTION_TOPICS', 4, 'ถามเรื่องทั่วไปที่ไม่เกี่ยวกับการฉีดยา', null, true, false, false, 0),
    ('PRE_INJECTION_TOPICS', 5, 'ถามว่าผู้ป่วยชอบอาหารชนิดใด', null, true, false, false, 0),
    ('PRE_INJECTION_TOPICS', 6, 'แจ้งผลข้างเคียงและอาการน้ำตาลต่ำ', null, false, true, true, 25),
    ('PRE_INJECTION_TOPICS', 7, 'ถามเรื่องสภาพอากาศวันนี้', null, true, false, false, 0),
    ('PRE_INJECTION_TOPICS', 8, 'ถามเรื่องรายการโทรทัศน์ที่ชอบ', null, true, false, false, 0),
    ('POST_Q1', 1, 'หลังฉีดยารู้สึกเป็นอย่างไรบ้าง', 'ตอนนี้ผมรู้สึกปกติดีครับ', false, true, false, 25),
    ('POST_Q1', 2, 'อยากพักผ่อนไหมครับ', 'ขอพักสักครู่ก็ดีครับ', false, false, false, 18),
    ('POST_Q1', 3, 'หิวข้าวหรือยังครับ', 'ยังไม่ค่อยหิวครับ', false, false, false, 10),
    ('POST_Q2', 1, 'มีใจสั่น มือสั่น เหงื่อออก หรือหน้ามืดไหม', 'ไม่มีอาการเหล่านี้ครับ', false, true, false, 25),
    ('POST_Q2', 2, 'รู้สึกเวียนหัวไหมครับ', 'ไม่เวียนหัวครับ', false, false, false, 18),
    ('POST_Q2', 3, 'รู้สึกง่วงไหมครับ', 'ไม่ง่วงครับ', false, false, false, 10),
    ('POST_Q3', 1, 'บริเวณที่ฉีดปวด บวม หรือแดงไหม', 'บริเวณที่ฉีดไม่ปวด ไม่บวมครับ', false, true, false, 25),
    ('POST_Q3', 2, 'ยังจำได้ไหมว่าฉีดตรงไหน', 'จำได้ครับ', false, false, false, 18),
    ('POST_Q3', 3, 'รู้สึกเย็นตรงที่ฉีดไหม', 'ไม่รู้สึกเย็นครับ', false, false, false, 10),
    ('POST_Q4', 1, 'ถ้ามีอาการผิดปกติจะแจ้งพยาบาลทันทีนะครับ เข้าใจไหม', 'เข้าใจครับ ถ้ามีอาการจะรีบแจ้งพยาบาล', false, true, false, 25),
    ('POST_Q4', 2, 'มีอะไรอยากถามเพิ่มเติมไหมครับ', 'ตอนนี้ยังไม่มีครับ', false, false, false, 18),
    ('POST_Q4', 3, 'พักผ่อนได้เลยนะครับ', 'ครับ ขอบคุณครับ', false, false, false, 10)
)
insert into public.dialogue_choices(question_id, display_order, choice_text, patient_response, is_distractor,
  is_best_answer, is_required, score_points)
select q.id, seed.display_order, seed.choice_text, seed.patient_response, seed.is_distractor,
  seed.is_best_answer, seed.is_required, seed.score_points
from choice_seed seed
join public.scenario_dialogue_questions q on q.question_code = seed.question_code
join public.case_scenarios s on s.id = q.scenario_id and s.variant_code = 'BASELINE'
join public.game_cases c on c.id = s.case_id
where c.case_code = 'EASY_CASE_01'
on conflict (question_id, display_order) do update set choice_text = excluded.choice_text,
  patient_response = excluded.patient_response, is_distractor = excluded.is_distractor,
  is_best_answer = excluded.is_best_answer, is_required = excluded.is_required, score_points = excluded.score_points;

