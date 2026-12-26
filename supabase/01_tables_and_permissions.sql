-- Tadreeb: tables and permissions (step 1).
-- Run once in Supabase > SQL Editor. It is one transaction: if anything fails, nothing is saved.
--
-- Rules used everywhere:
--   * Every table has row level security. What is not allowed below is refused.
--   * A visitor can only read the published announcements.
--   * Accepting, rejecting, grading, etc. go through functions, never by writing the row directly.
--   * Nobody can register as an administrator (see private.make_admin at the end).

begin;

create schema if not exists private;
revoke all on schema private from public;

-- ---------------------------------------------------------------- fixed lists

create function private.is_specialty(value text) returns boolean
language sql immutable set search_path = '' as $$
  select value in (
    'الهيدروليك والنيوماتيك', 'إلكترونيات صناعية وتحكم', 'التصميم والمونتاج',
    'تصميم جرافيكي للفضائيات', 'البرمجيات وقواعد البيانات')
$$;

create function private.are_specialties(list text[]) returns boolean
language sql immutable set search_path = '' as $$
  select coalesce(bool_and(private.is_specialty(x)), true) from unnest(list) x
$$;

-- The courses a specialty may register in (same rule as the registration form).
create function private.courses_for(specialty text) returns text[]
language sql immutable set search_path = '' as $$
  select case
    when specialty = 'التصميم والمونتاج' then array['تدريب ميداني 1', 'تدريب ميداني 2']
    when specialty in ('الهيدروليك والنيوماتيك', 'إلكترونيات صناعية وتحكم') then array['تدريب ميداني', 'ورشة هندسية']
    else array['تدريب ميداني'] end
$$;

-- ---------------------------------------------------------------- tables

-- One row per account. The password itself is kept (hashed) by Supabase Auth.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null check (role in ('student', 'provider', 'admin')),
  full_name text not null check (char_length(btrim(full_name)) between 2 and 200),
  email text not null,
  phone text not null default '' check (phone = '' or phone ~ '^05[69][0-9]{7}$'),
  created_at timestamptz not null default now()
);

create table public.students (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  university text not null check (university = 'كلية الدراسات المتوسطة - جامعة الأزهر'),
  university_id text not null check (university_id ~ '^[0-9]{6,12}$'),
  specialization text not null check (private.is_specialty(specialization)),
  courses text[] not null check (cardinality(courses) > 0 and courses <@ private.courses_for(specialization)),
  photo_path text not null default '',
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  review_note text not null default '',
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index students_university_id_key on public.students (university, university_id) where status <> 'rejected';

create table public.organizations (
  id bigint generated always as identity primary key,
  owner_id uuid unique references public.profiles (id) on delete set null,
  name text not null check (char_length(btrim(name)) between 2 and 200),
  type text not null default '',
  city text not null default '',
  address text not null default '',
  location text not null default '',
  email text not null default '',
  phone text not null default '',
  contact_name text not null default '',
  bio text not null default '',
  capacity integer not null default 0 check (capacity >= 0),
  offers text[] not null default array['training']
    check (cardinality(offers) > 0 and offers <@ array['training', 'workshop']),
  specializations text[] not null default '{}' check (private.are_specialties(specializations)),
  logo_path text not null default '',
  document_path text not null default '',
  document_name text not null default '',
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  review_note text not null default '',
  reviewed_at timestamptz,
  resubmitted_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.field_supervisors (
  id bigint generated always as identity primary key,
  organization_id bigint not null references public.organizations (id) on delete cascade,
  name text not null check (char_length(btrim(name)) >= 3),
  title text not null check (btrim(title) <> ''),
  specialization text not null check (private.is_specialty(specialization)),
  email text not null,
  phone text not null check (phone ~ '^05[69][0-9]{7}$'),
  created_at timestamptz not null default now(),
  unique (organization_id, email),
  unique (organization_id, phone)
);

-- Field training opportunities and workshops (kind).
create table public.opportunities (
  id bigint generated always as identity primary key,
  organization_id bigint not null references public.organizations (id) on delete cascade,
  kind text not null default 'training' check (kind in ('training', 'workshop')),
  title text not null check (btrim(title) <> ''),
  description text not null default '',
  requirements text not null default '',
  specialization text not null check (private.is_specialty(specialization)),
  supervisor_id bigint references public.field_supervisors (id) on delete set null,
  supervisor_name text not null default '',
  mode text not null default 'حضوري',
  location text not null default '',
  period text not null default '',
  start_time time,
  end_time time,
  start_date date,
  end_date date,
  application_deadline date, -- shown to the student only; it never closes the applications
  required_hours integer check (required_hours > 0),
  seats integer not null default 1 check (seats > 0),
  seats_taken integer not null default 0,
  image_path text not null default '',
  status text not null default 'draft' check (status in ('draft', 'published', 'closed')),
  closure_reason text not null default '',
  created_at timestamptz not null default now(),
  constraint opportunities_seats_available check (seats_taken between 0 and seats),
  constraint opportunities_dates check (end_date >= start_date),
  constraint opportunities_times check (end_time > start_time),
  constraint opportunities_workshop_specialty
    check (kind <> 'workshop' or 'ورشة هندسية' = any (private.courses_for(specialization)))
);

create table public.applications (
  id bigint generated always as identity primary key,
  student_id uuid not null references public.students (user_id) on delete cascade,
  course text not null,
  opportunity_id bigint references public.opportunities (id) on delete set null,
  organization_id bigint references public.organizations (id) on delete set null,
  -- Copies, so the student's record stays readable if the opportunity is deleted later.
  kind text not null check (kind in ('training', 'workshop')),
  opportunity_title text not null,
  organization_name text not null,
  status text not null default 'submitted'
    check (status in ('submitted', 'accepted', 'in_training', 'rejected', 'withdrawn', 'completed')),
  status_reason text not null default '',
  ended_by_provider boolean not null default false,
  supervisor_id bigint references public.field_supervisors (id) on delete set null,
  supervisor_name text not null default '',
  start_date date,
  end_date date,
  completed_hours integer,
  evaluation jsonb,
  -- The signed form the provider uploads at the end.
  form_path text not null default '',
  form_name text not null default '',
  form_note text not null default '',
  form_status text not null default '' check (form_status in ('', 'submitted', 'returned', 'approved')),
  form_return_note text not null default '',
  form_uploaded_at timestamptz,
  submitted_at timestamptz not null default now(),
  accepted_at timestamptz,
  withdrawn_at timestamptz,
  completed_at timestamptz,
  updated_at timestamptz not null default now()
);
create unique index applications_one_open_per_course on public.applications (student_id, course)
  where status in ('submitted', 'accepted', 'in_training');

-- Opportunities a student found outside the portal, waiting for the administration.
create table public.external_requests (
  id bigint generated always as identity primary key,
  student_id uuid not null references public.students (user_id) on delete cascade,
  course text not null,
  kind text not null check (kind in ('training', 'workshop')),
  organization_name text not null check (btrim(organization_name) <> ''),
  organization_type text not null default '',
  department text not null default '',
  location text not null default '',
  contact_person text not null default '',
  contact_phone text not null default '',
  details jsonb not null default '{}',
  start_date date,
  end_date date,
  required_hours integer,
  status text not null default 'pending'
    check (status in ('pending', 'under_review', 'needs_changes', 'approved', 'rejected', 'withdrawn')),
  admin_note text not null default '',
  -- The administration already showed or removed this organization in "الجهات المقترحة".
  suggestion_settled boolean not null default false,
  evaluation jsonb,
  completed_hours integer,
  completed_at timestamptz,
  withdrawn_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index external_requests_one_open_per_course on public.external_requests (student_id, course)
  where status in ('pending', 'under_review', 'needs_changes', 'approved') and completed_at is null;

-- Signed forms the student uploads for an external training.
create table public.student_forms (
  id bigint generated always as identity primary key,
  request_id bigint not null references public.external_requests (id) on delete cascade,
  code text not null default '',
  file_path text not null,
  file_name text not null default '',
  status text not null default 'submitted' check (status in ('submitted', 'returned', 'approved')),
  return_note text not null default '',
  uploaded_at timestamptz not null default now(),
  unique (request_id, code)
);

create table public.suggested_organizations (
  id bigint generated always as identity primary key,
  name text not null check (btrim(name) <> ''),
  type text not null default '',
  location text not null default '',
  phone text not null default '',
  contact_person text not null default '',
  field text not null default '',
  note text not null default '',
  offers text[] not null default array['training'] check (offers <@ array['training', 'workshop']),
  specializations text[] not null default '{}' check (private.are_specialties(specializations)),
  source text not null default 'admin' check (source in ('admin', 'student')),
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);

-- Workshops and announcements on the home page.
create table public.events (
  id bigint generated always as identity primary key,
  type text not null default 'announcement' check (type in ('workshop', 'announcement')),
  title text not null check (btrim(title) <> ''),
  description text not null default '',
  date date,
  time text not null default '',
  location text not null default '',
  audience text not null default '',
  tag text not null default '',
  image_path text not null default '',
  status text not null default 'draft' check (status in ('draft', 'published')),
  created_at timestamptz not null default now()
);

create table public.notifications (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null default 'training',
  title text not null,
  message text not null default '',
  target text not null default '',
  ref text not null default '', -- what it is about, e.g. "application:12"
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- A conversation has two sides. No organization = student with the administration,
-- no student = organization with the administration.
create table public.conversations (
  id bigint generated always as identity primary key,
  student_id uuid references public.students (user_id) on delete cascade,
  organization_id bigint references public.organizations (id) on delete cascade,
  created_at timestamptz not null default now(),
  check (student_id is not null or organization_id is not null),
  unique nulls not distinct (student_id, organization_id)
);

create table public.messages (
  id bigint generated always as identity primary key,
  conversation_id bigint not null references public.conversations (id) on delete cascade,
  sender_id uuid references public.profiles (id) on delete set null,
  sender_role text not null check (sender_role in ('student', 'provider', 'admin')),
  body text not null default '' check (char_length(body) <= 5000),
  attachments jsonb not null default '[]',
  reply_to bigint references public.messages (id) on delete set null,
  read_at timestamptz,
  edited_at timestamptz,
  deleted_at timestamptz,
  pinned_at timestamptz,
  created_at timestamptz not null default now()
);

create index on public.field_supervisors (organization_id);
create index on public.opportunities (organization_id);
create index on public.opportunities (supervisor_id);
create index on public.opportunities (status, kind);
create index on public.applications (opportunity_id);
create index on public.applications (organization_id, status);
create index on public.applications (supervisor_id);
create index on public.applications (student_id);
create index on public.external_requests (student_id);
create index on public.external_requests (status);
create index on public.notifications (user_id, created_at desc);
create index on public.conversations (organization_id);
create index on public.messages (conversation_id, created_at);
create index on public.messages (sender_id);
create index on public.messages (reply_to);

-- ---------------------------------------------------------------- who is asking

create function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'admin')
$$;

create function private.is_approved_student() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.students where user_id = (select auth.uid()) and status = 'approved')
$$;

-- The organization of the signed-in provider, only after the administration approved it.
create function private.my_organization() returns bigint
language sql stable security definer set search_path = '' as $$
  select id from public.organizations where owner_id = (select auth.uid()) and status = 'approved'
$$;

-- A provider sees a student only while the student has an application with them that was not withdrawn.
create function private.is_my_applicant(student uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.applications a
    where a.student_id = student and a.organization_id = private.my_organization() and a.status <> 'withdrawn')
$$;

create function private.i_applied_to(opportunity bigint) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.applications where opportunity_id = opportunity and student_id = (select auth.uid()))
$$;

create function private.can_read_conversation(conversation bigint) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.conversations c
    where c.id = conversation
      and case
        -- With the administration.
        when c.student_id is null or c.organization_id is null then
          private.is_admin() or c.student_id = (select auth.uid()) or c.organization_id = private.my_organization()
        -- Student and organization: hidden from both once the student withdrew.
        else (c.student_id = (select auth.uid()) or c.organization_id = private.my_organization())
          and exists (
            select 1 from public.applications a
            where a.student_id = c.student_id and a.organization_id = c.organization_id and a.status <> 'withdrawn')
      end)
$$;

-- ---------------------------------------------------------------- notifications

create function private.notify(
  recipient uuid, kind text, title text, message text, target text default '', ref text default ''
) returns void
language sql security definer set search_path = '' as $$
  insert into public.notifications (user_id, kind, title, message, target, ref)
  select recipient, kind, title, message, target, ref where recipient is not null
$$;

create function private.notify_admins(kind text, title text, message text, target text default '', ref text default '')
returns void
language sql security definer set search_path = '' as $$
  insert into public.notifications (user_id, kind, title, message, target, ref)
  select p.id, notify_admins.kind, notify_admins.title, notify_admins.message, notify_admins.target, notify_admins.ref
  from public.profiles p where p.role = 'admin'
$$;

-- ---------------------------------------------------------------- automatic rules

-- A new account: read the registration form's fields and leave the request waiting for approval.
-- The fields come from the browser, so the role can only be student or provider here.
create function private.on_account_created() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  form jsonb := coalesce(new.raw_user_meta_data, '{}');
  account_role text := form ->> 'role';
begin
  -- Accounts added from the Supabase dashboard have no form and get no access by themselves.
  if account_role is null or account_role not in ('student', 'provider') then
    return new;
  end if;

  insert into public.profiles (id, role, full_name, email, phone)
  values (new.id, account_role, btrim(form ->> 'full_name'), lower(new.email), coalesce(form ->> 'phone', ''));

  if account_role = 'student' then
    insert into public.students (user_id, university, university_id, specialization, courses)
    values (
      new.id, form ->> 'university', btrim(form ->> 'university_id'), form ->> 'specialization',
      array(select jsonb_array_elements_text(form -> 'courses')));
    perform private.notify_admins('approval', 'طلب تسجيل طالب جديد',
      format('%s (%s) - %s', btrim(form ->> 'full_name'), form ->> 'university_id', form ->> 'specialization'),
      '/admin/students?status=requests', 'student:' || new.id);
  else
    insert into public.organizations (owner_id, name, type, city, address, location, email, phone, bio, offers)
    values (
      new.id, btrim(form ->> 'full_name'), coalesce(form ->> 'type', ''), coalesce(form ->> 'city', ''),
      coalesce(form ->> 'address', ''), concat_ws(' - ', nullif(form ->> 'city', ''), nullif(form ->> 'address', '')),
      lower(new.email), coalesce(form ->> 'phone', ''), coalesce(form ->> 'description', ''),
      array(select jsonb_array_elements_text(form -> 'offers')));
    perform private.notify_admins('organization', 'طلب تسجيل جهة تدريب جديدة',
      btrim(form ->> 'full_name') || ' أرسلت طلب انضمام بانتظار اعتمادك.',
      '/admin/training-organizations', 'organization:' || new.id);
  end if;
  return new;
end $$;

create trigger tadreeb_account_created after insert on auth.users
  for each row execute function private.on_account_created();

create function private.on_account_email_changed() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles set email = lower(new.email) where id = new.id;
  return new;
end $$;

create trigger tadreeb_account_email_changed after update of email on auth.users
  for each row when (old.email is distinct from new.email) execute function private.on_account_email_changed();

-- The seats follow the applications. The table's own check refuses a seat that does not exist,
-- even when two students are accepted at the same moment.
create function private.on_application_seat() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  holding constant text[] := array['accepted', 'in_training', 'completed'];
begin
  if tg_op <> 'INSERT' and old.status = any (holding) then
    update public.opportunities set seats_taken = seats_taken - 1 where id = old.opportunity_id;
  end if;
  if tg_op <> 'DELETE' and new.status = any (holding) then
    update public.opportunities set seats_taken = seats_taken + 1 where id = new.opportunity_id;
  end if;
  return null;
end $$;

create trigger applications_seat_added after insert or delete on public.applications
  for each row execute function private.on_application_seat();
create trigger applications_seat_changed after update of status, opportunity_id on public.applications
  for each row when (old.status is distinct from new.status or old.opportunity_id is distinct from new.opportunity_id)
  execute function private.on_application_seat();

create function private.on_opportunity_saved() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and new.organization_id <> old.organization_id then
    raise exception 'لا يمكن نقل الفرصة إلى جهة أخرى.';
  end if;
  if new.supervisor_id is null then
    new.supervisor_name := '';
  else
    select s.name into new.supervisor_name from public.field_supervisors s
    where s.id = new.supervisor_id and s.organization_id = new.organization_id;
    if not found then raise exception 'المشرف الميداني غير موجود لدى هذه الجهة.'; end if;
  end if;
  return new;
end $$;

create trigger opportunities_saved before insert or update on public.opportunities
  for each row execute function private.on_opportunity_saved();

create function private.on_opportunity_deleted() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.applications where opportunity_id = old.id and status <> 'withdrawn') then
    raise exception 'لا يمكن حذف فرصة عليها طلبات طلاب.';
  end if;
  return old;
end $$;

create trigger opportunities_deleted before delete on public.opportunities
  for each row execute function private.on_opportunity_deleted();

create function private.on_supervisor_deleted() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  -- Deleting the whole organization removes its supervisors with it.
  if not exists (select 1 from public.organizations where id = old.organization_id) then
    return old;
  end if;
  if exists (select 1 from public.applications where supervisor_id = old.id and status in ('accepted', 'in_training')) then
    raise exception 'لا يمكن حذف المشرف الآن: لديه طلاب حاليون.';
  end if;
  if exists (select 1 from public.opportunities where supervisor_id = old.id and status = 'published') then
    raise exception 'المشرف محدد في فرصة منشورة. اختر مشرفاً آخر لها أولاً.';
  end if;
  return old;
end $$;

create trigger field_supervisors_deleted before delete on public.field_supervisors
  for each row execute function private.on_supervisor_deleted();

create function private.touch() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger applications_touch before update on public.applications
  for each row execute function private.touch();
create trigger external_requests_touch before update on public.external_requests
  for each row execute function private.touch();

-- ---------------------------------------------------------------- functions the portal calls

-- For the registration form: is this university ID already used? Answers yes or no only.
create function public.is_university_id_taken(p_university text, p_university_id text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.students
    where university = p_university and university_id = btrim(p_university_id) and status <> 'rejected')
$$;

create function public.review_student(p_student uuid, p_approve boolean, p_note text default '') returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'هذه الصلاحية للمشرف فقط.' using errcode = '42501'; end if;
  if p_approve is null then raise exception 'حدد القرار.'; end if;
  if not p_approve and btrim(coalesce(p_note, '')) = '' then raise exception 'اكتب سبب الرفض.'; end if;

  update public.students
  set status = case when p_approve then 'approved' else 'rejected' end,
      review_note = case when p_approve then '' else btrim(p_note) end,
      reviewed_at = now()
  where user_id = p_student and status <> 'approved';
  if not found then raise exception 'الطلب غير موجود أو تم قبوله مسبقاً.'; end if;

  if p_approve then
    perform private.notify(p_student, 'announcement', 'تم قبول طلب تسجيلك في بوابة التدريب الميداني',
      'تم تفعيل حسابك. يمكنك الآن تصفح الفرص والتقديم عليها.', '/student/opportunities');
  end if;
end $$;

create function public.review_organization(p_organization bigint, p_approve boolean, p_note text default '') returns void
language plpgsql security definer set search_path = '' as $$
declare
  owner uuid;
begin
  if not private.is_admin() then raise exception 'هذه الصلاحية للمشرف فقط.' using errcode = '42501'; end if;
  if p_approve is null then raise exception 'حدد القرار.'; end if;
  if not p_approve and btrim(coalesce(p_note, '')) = '' then raise exception 'اكتب سبب الرفض.'; end if;

  update public.organizations
  set status = case when p_approve then 'approved' else 'rejected' end,
      review_note = case when p_approve then '' else btrim(p_note) end,
      reviewed_at = now()
  where id = p_organization
  returning owner_id into owner;
  if not found then raise exception 'جهة التدريب غير موجودة.'; end if;

  if p_approve then
    perform private.notify(owner, 'organization', 'تم اعتماد جهتكم',
      'يمكنكم الآن نشر الفرص واستقبال طلبات الطلاب.', '/training-provider/dashboard');
  end if;
end $$;

-- A rejected organization sends its request again after correcting its details.
create function public.resubmit_my_organization() returns void
language plpgsql security definer set search_path = '' as $$
declare
  organization public.organizations;
begin
  update public.organizations
  set status = 'pending', review_note = '', resubmitted_at = now()
  where owner_id = (select auth.uid()) and status = 'rejected'
  returning * into organization;
  if not found then raise exception 'لا يوجد طلب مرفوض لإعادة إرساله.'; end if;
  perform private.notify_admins('organization', 'أعادت جهة تدريب إرسال طلبها',
    organization.name || ' بانتظار مراجعتك.', '/admin/training-organizations', 'organization:' || organization.id);
end $$;

-- Turns an account into the academic supervisor. Only from the SQL Editor, never from the site.
create function private.make_admin(account_email text, account_name text) returns text
language plpgsql set search_path = '' as $$
declare
  account uuid;
begin
  select id into account from auth.users where lower(email) = lower(btrim(account_email));
  if account is null then raise exception 'لا يوجد حساب بهذا البريد: %', account_email; end if;
  if exists (select 1 from public.profiles where id = account and role <> 'admin') then
    raise exception 'هذا البريد مستخدم لحساب طالب أو جهة. استخدم بريداً آخر للمشرف.';
  end if;
  insert into public.profiles (id, role, full_name, email)
  values (account, 'admin', account_name, lower(btrim(account_email)))
  on conflict (id) do update set full_name = excluded.full_name;
  return 'تم: ' || account_email || ' صار مشرفاً.';
end $$;

-- ---------------------------------------------------------------- row level security

alter table public.profiles enable row level security;
alter table public.students enable row level security;
alter table public.organizations enable row level security;
alter table public.field_supervisors enable row level security;
alter table public.opportunities enable row level security;
alter table public.applications enable row level security;
alter table public.external_requests enable row level security;
alter table public.student_forms enable row level security;
alter table public.suggested_organizations enable row level security;
alter table public.events enable row level security;
alter table public.notifications enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;

create policy "read own, admin, or my applicant" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select private.is_admin()) or private.is_my_applicant(id));
create policy "edit own" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "read own, admin, or my applicant" on public.students for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()) or private.is_my_applicant(user_id));
create policy "edit own" on public.students for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "read own, admin, or approved for students" on public.organizations for select to authenticated
  using (owner_id = (select auth.uid()) or (select private.is_admin())
    or (status = 'approved' and (select private.is_approved_student())));
create policy "edit own or admin" on public.organizations for update to authenticated
  using (owner_id = (select auth.uid()) or (select private.is_admin()))
  with check (owner_id = (select auth.uid()) or (select private.is_admin()));
create policy "admin deletes" on public.organizations for delete to authenticated
  using ((select private.is_admin()));

create policy "organization manages its supervisors" on public.field_supervisors for all to authenticated
  using (organization_id = (select private.my_organization()))
  with check (organization_id = (select private.my_organization()));
create policy "admin reads" on public.field_supervisors for select to authenticated
  using ((select private.is_admin()));

create policy "organization manages its opportunities" on public.opportunities for all to authenticated
  using (organization_id = (select private.my_organization()))
  with check (organization_id = (select private.my_organization()));
create policy "admin reads" on public.opportunities for select to authenticated
  using ((select private.is_admin()));
create policy "students read published or applied to" on public.opportunities for select to authenticated
  using ((select private.is_approved_student()) and (status = 'published' or private.i_applied_to(id)));

create policy "read own, admin, or sent to my organization" on public.applications for select to authenticated
  using (student_id = (select auth.uid()) or (select private.is_admin())
    or (organization_id = (select private.my_organization()) and status <> 'withdrawn'));

create policy "read own or admin" on public.external_requests for select to authenticated
  using (student_id = (select auth.uid()) or (select private.is_admin()));

create policy "read own or admin" on public.student_forms for select to authenticated
  using (exists (select 1 from public.external_requests r where r.id = request_id));

create policy "admin manages" on public.suggested_organizations for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "students read shown" on public.suggested_organizations for select to authenticated
  using (not hidden and (select private.is_approved_student()));

create policy "everyone reads published" on public.events for select to anon, authenticated
  using (status = 'published');
create policy "admin manages" on public.events for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

create policy "read own" on public.notifications for select to authenticated
  using (user_id = (select auth.uid()));
create policy "mark own as read" on public.notifications for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "participants read" on public.conversations for select to authenticated
  using (private.can_read_conversation(id));
create policy "participants read" on public.messages for select to authenticated
  using (private.can_read_conversation(conversation_id));

-- ---------------------------------------------------------------- what the site may ask for at all

revoke all on all tables in schema public from public, anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;
revoke all on all functions in schema private from public, anon, authenticated;

grant usage on schema public to anon, authenticated;
grant usage on schema private to authenticated;
grant execute on function
  private.is_admin(), private.is_approved_student(), private.my_organization(),
  private.is_my_applicant(uuid), private.i_applied_to(bigint), private.can_read_conversation(bigint),
  -- used by the tables' checks
  private.is_specialty(text), private.are_specialties(text[]), private.courses_for(text)
  to authenticated;

grant select on public.events to anon;
grant select on
  public.profiles, public.students, public.organizations, public.field_supervisors, public.opportunities,
  public.applications, public.external_requests, public.student_forms, public.suggested_organizations,
  public.events, public.notifications, public.conversations, public.messages
  to authenticated;

-- Only these columns can be written from the site. Statuses and seats are not among them,
-- except an opportunity's own status (draft, published, closed).
grant update (phone) on public.profiles to authenticated;
grant update (photo_path) on public.students to authenticated;
grant update (is_read) on public.notifications to authenticated;
grant update (name, type, city, address, location, email, phone, contact_name, bio, capacity, offers,
  specializations, logo_path, document_path, document_name) on public.organizations to authenticated;
grant delete on public.organizations to authenticated;
grant insert, update, delete on public.field_supervisors to authenticated;
grant insert (organization_id, kind, title, description, requirements, specialization, supervisor_id, mode, location,
    period, start_time, end_time, start_date, end_date, application_deadline, required_hours, seats, image_path,
    status, closure_reason),
  update (title, description, requirements, specialization, supervisor_id, mode, location,
    period, start_time, end_time, start_date, end_date, application_deadline, required_hours, seats, image_path,
    status, closure_reason),
  delete on public.opportunities to authenticated;
grant insert, update, delete on public.suggested_organizations, public.events to authenticated;

-- The server key (never in the site) for maintenance and server functions.
grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;

grant execute on function public.is_university_id_taken(text, text) to anon, authenticated;
grant execute on function
  public.review_student(uuid, boolean, text), public.review_organization(bigint, boolean, text),
  public.resubmit_my_organization()
  to authenticated;

-- ---------------------------------------------------------------- files

-- "images": logos and opportunity pictures, anyone with the link can see them.
-- "files": documents, signed forms and student photos, private.
-- Every account writes only inside a folder named with its own id.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('images', 'images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('files', 'files', false, 5242880, array[
    'image/jpeg', 'image/png', 'image/webp', 'application/pdf', 'text/plain', 'application/zip',
    'application/x-zip-compressed', 'application/msword', 'application/vnd.ms-excel', 'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation']);

create policy "tadreeb read own files or admin" on storage.objects for select to authenticated
  using (bucket_id in ('images', 'files')
    and ((storage.foldername(name))[1] = (select auth.uid())::text or (select private.is_admin())));
create policy "tadreeb add own files" on storage.objects for insert to authenticated
  with check ((storage.foldername(name))[1] = (select auth.uid())::text
    and (bucket_id = 'files' and exists (select 1 from public.profiles where id = (select auth.uid()))
      or bucket_id = 'images' and ((select private.my_organization()) is not null or (select private.is_admin()))));
create policy "tadreeb delete own files" on storage.objects for delete to authenticated
  using (bucket_id in ('images', 'files') and (storage.foldername(name))[1] = (select auth.uid())::text);

commit;

-- The academic supervisor's account, after this file succeeds:
--   1. Supabase > Authentication > Users > Add user (your email and a password only you know).
--   2. Run this line with your email and name:
--      select private.make_admin('you@example.com', 'اسم المشرف');
