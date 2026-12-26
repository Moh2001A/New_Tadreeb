-- Emails about a student's registration: received and waiting, accepted, or rejected.
-- Run in the SQL Editor after 04_training.sql (running it again is safe). The emails go out through
-- status_emails.gs, and nothing is sent until private.set_mail is called:
--   select private.set_mail('the web app address of the script', 'the SECRET written in the script');
begin;

drop trigger if exists students_mail_new on public.students;
drop trigger if exists students_mail_status on public.students;
drop function if exists private.set_mail(text, text);
drop function if exists private.send_mail(text, text, text, text[]);

create extension if not exists pg_net with schema extensions;

-- The address and the secret are kept encrypted in Supabase Vault, never in the code.
create function private.set_mail(p_url text, p_secret text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  item record;
  saved uuid;
begin
  if btrim(coalesce(p_url, '')) !~ '^https://script\.google\.com/macros/s/[A-Za-z0-9_-]+/exec$' then
    raise exception 'انسخ رابط Web app من Google كاملاً، وآخره /exec';
  end if;
  if char_length(btrim(coalesce(p_secret, ''))) < 32 then raise exception 'كلمة السر قصيرة.'; end if;
  for item in select * from (values ('mail_url', btrim(p_url)), ('mail_secret', btrim(p_secret))) as v (name, value) loop
    select id into saved from vault.secrets where name = item.name;
    if found then
      perform vault.update_secret(saved, item.value);
    else
      perform vault.create_secret(item.value, item.name);
    end if;
  end loop;
  return 'تم حفظ إعدادات الإيميل.';
end $$;

create or replace function private.html(value text) returns text
language sql immutable set search_path = '' as $$
  select replace(replace(replace(replace(coalesce(value, ''), '&', '&amp;'), '<', '&lt;'), '>', '&gt;'), '"', '&quot;')
$$;

-- pg_net sends after the change is saved, so a slow or failed email never holds the student or the supervisor.
create or replace function private.send_mail(p_to text, p_subject text, p_lines text[]) returns void
language plpgsql security definer set search_path = '' as $$
declare
  address text := (select decrypted_secret from vault.decrypted_secrets where name = 'mail_url');
  secret text := (select decrypted_secret from vault.decrypted_secrets where name = 'mail_secret');
begin
  if address is null or secret is null or coalesce(p_to, '') = '' then return; end if;
  perform net.http_post(
    url := address,
    body := jsonb_build_object(
      'secret', secret,
      'sender', 'بوابة التدريب الميداني',
      'to', p_to,
      'subject', p_subject,
      'html',
        '<div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;font-size:15px;line-height:1.9;color:#172033;text-align:right">'
        || (select string_agg('<p style="margin:0 0 12px">' || replace(private.html(line), E'\n', '<br>') || '</p>', '' order by n)
            from unnest(p_lines) with ordinality as l (line, n))
        || '<p style="margin:20px 0 0;font-size:12px;color:#64748B">بوابة التدريب الميداني - كلية الدراسات المتوسطة - جامعة الأزهر</p></div>'),
    timeout_milliseconds := 30000);
end $$;

create or replace function private.mail_student_status() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  person public.profiles;
  hello text;
begin
  select * into person from public.profiles where id = new.user_id;
  if not found then return null; end if;
  hello := 'مرحباً ' || person.full_name || '،';

  if new.status = 'pending' then
    perform private.send_mail(person.email, 'طلب تسجيلك قيد الانتظار', array[hello,
      'وصلنا طلب تسجيلك في بوابة التدريب الميداني بالرقم الجامعي ' || new.university_id || '، وهو الآن بانتظار مراجعة المشرف الأكاديمي.',
      'سنرسل لك رسالة على هذا البريد عند صدور القرار.']);
  elsif new.status = 'approved' then
    perform private.send_mail(person.email, 'تم قبول طلب تسجيلك', array[hello,
      'قبل المشرف الأكاديمي طلب تسجيلك في بوابة التدريب الميداني، وتم تفعيل حسابك.',
      'يمكنك الآن تسجيل الدخول برقمك الجامعي ' || new.university_id || ' وتصفح الفرص والتقديم عليها.']);
  else
    perform private.send_mail(person.email, 'لم يتم قبول طلب تسجيلك', array[hello,
      'راجع المشرف الأكاديمي طلب تسجيلك في بوابة التدريب الميداني ولم يتم قبوله.',
      'السبب: ' || new.review_note,
      'يمكنك تصحيح بياناتك وإرسال الطلب من جديد من صفحة تسجيل الطالب بنفس البريد وكلمة المرور.']);
  end if;
  return null;
exception when others then
  -- The registration and the decision matter more than the email.
  raise warning 'status email: %', sqlerrm;
  return null;
end $$;

-- Deferred: the student's corrected name is saved before the email is written.
create constraint trigger students_mail_new after insert on public.students
  deferrable initially deferred for each row execute function private.mail_student_status();
create constraint trigger students_mail_status after update of status on public.students
  deferrable initially deferred for each row when (old.status is distinct from new.status)
  execute function private.mail_student_status();

revoke all on function private.set_mail(text, text), private.html(text), private.send_mail(text, text, text[]),
  private.mail_student_status() from public, anon, authenticated;

commit;
