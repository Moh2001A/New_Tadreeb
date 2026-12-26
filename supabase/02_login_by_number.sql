-- Tadreeb: log in with a number (step 2). Run once, after 01_tables_and_permissions.sql.
--
-- Supabase signs people in by email. The student types the university ID and the supervisor types
-- the staff number, so the site first asks this file's function for the account's email.
-- The email is given only when the password is right, and wrong passwords are limited.

begin;

create extension if not exists pgcrypto with schema extensions;

create table private.staff_numbers (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  number text not null unique check (number ~ '^[0-9]{4,12}$')
);

create table private.login_failures (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  failures integer not null,
  since timestamptz not null
);

alter table private.staff_numbers enable row level security;
alter table private.login_failures enable row level security;
revoke all on private.staff_numbers, private.login_failures from public, anon, authenticated;

-- A student cannot register with a supervisor's number.
create function private.on_student_number() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from private.staff_numbers where number = new.university_id) then
    raise exception 'هذا الرقم مستخدم.';
  end if;
  return new;
end $$;

create trigger students_number before insert or update of university_id on public.students
  for each row execute function private.on_student_number();

create or replace function public.is_university_id_taken(p_university text, p_university_id text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
      select 1 from public.students
      where university = p_university and university_id = btrim(p_university_id) and status <> 'rejected')
    or exists (select 1 from private.staff_numbers where number = btrim(p_university_id))
$$;

-- The account's email when the number and the password are both right, otherwise null.
-- After 5 wrong passwords the number is refused for 15 minutes.
create function public.email_for_login(p_number text, p_password text) returns text
language plpgsql volatile security definer set search_path = '' as $$
declare
  account uuid;
  account_email text;
  hash text;
  recent integer;
begin
  select user_id into account from private.staff_numbers where number = btrim(p_number);
  if account is null then
    -- A rejected student may have registered again with the same number: the open request comes first.
    select user_id into account from public.students where university_id = btrim(p_number)
    order by status = 'rejected', created_at desc limit 1;
  end if;
  if account is null then return null; end if;

  -- One attempt at a time per account, so parallel guesses are counted too.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(account::text, 0));

  select failures into recent from private.login_failures
  where user_id = account and since > now() - interval '15 minutes';
  if recent >= 5 then
    raise exception 'محاولات كثيرة بكلمة مرور خاطئة. حاول مرة أخرى بعد 15 دقيقة.' using errcode = 'P0429';
  end if;

  select u.email, u.encrypted_password into account_email, hash from auth.users u where u.id = account;
  if coalesce(hash, '') <> '' and extensions.crypt(coalesce(p_password, ''), hash) = hash then
    delete from private.login_failures where user_id = account;
    return account_email;
  end if;

  insert into private.login_failures as f (user_id, failures, since) values (account, 1, now())
  on conflict (user_id) do update set
    failures = case when f.since > now() - interval '15 minutes' then f.failures + 1 else 1 end,
    since = case when f.since > now() - interval '15 minutes' then f.since else now() end;
  return null;
end $$;

-- Gives a supervisor's account its staff number. Only from the SQL Editor.
create function private.set_staff_number(account_email text, staff_number text) returns text
language plpgsql set search_path = '' as $$
declare
  account uuid;
begin
  select id into account from public.profiles where email = lower(btrim(account_email)) and role = 'admin';
  if account is null then raise exception 'هذا الحساب ليس مشرفاً بعد. شغّل make_admin أولاً.'; end if;
  if exists (select 1 from public.students where university_id = btrim(staff_number)) then
    raise exception 'هذا الرقم مستخدم لطالب.';
  end if;
  insert into private.staff_numbers (user_id, number) values (account, btrim(staff_number))
  on conflict (user_id) do update set number = excluded.number;
  return 'تم: رقم الدخول للمشرف ' || btrim(staff_number);
end $$;

revoke all on function
  private.on_student_number(), private.set_staff_number(text, text), public.email_for_login(text, text)
  from public, anon, authenticated;
grant execute on function public.email_for_login(text, text) to anon, authenticated;

commit;
