-- Emails about a student's registration: received and waiting, accepted, or rejected.
-- Run once in the SQL Editor, after 04_training.sql. Nothing is sent until private.set_mail is called:
--   select private.set_mail('the sender address verified in Brevo', 'the Brevo API key');
begin;

create extension if not exists pg_net with schema extensions;

-- The sender and the key are kept encrypted in Supabase Vault, never in the code.
create function private.set_mail(p_sender text, p_key text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  item record;
  saved uuid;
begin
  if p_sender !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then raise exception 'عنوان المرسل غير صحيح.'; end if;
  if btrim(coalesce(p_key, '')) !~ '^xkeysib-' then
    raise exception 'مفتاح Brevo المطلوب هو مفتاح API ويبدأ بـ xkeysib-';
  end if;
  for item in select * from (values ('mail_sender', btrim(p_sender)), ('brevo_api_key', btrim(p_key))) as v (name, value) loop
    select id into saved from vault.secrets where name = item.name;
    if found then
      perform vault.update_secret(saved, item.value);
    else
      perform vault.create_secret(item.value, item.name);
    end if;
  end loop;
  return 'تم حفظ إعدادات الإيميل.';
end $$;

create function private.html(value text) returns text
language sql immutable set search_path = '' as $$
  select replace(replace(replace(replace(coalesce(value, ''), '&', '&amp;'), '<', '&lt;'), '>', '&gt;'), '"', '&quot;')
$$;

-- pg_net sends after the change is saved, so a slow or failed email never holds the student or the supervisor.
create function private.send_mail(p_to text, p_name text, p_subject text, p_lines text[]) returns void
language plpgsql security definer set search_path = '' as $$
declare
  sender text := (select decrypted_secret from vault.decrypted_secrets where name = 'mail_sender');
  key text := (select decrypted_secret from vault.decrypted_secrets where name = 'brevo_api_key');
begin
  if sender is null or key is null or coalesce(p_to, '') = '' then return; end if;
  perform net.http_post(
    url := 'https://api.brevo.com/v3/smtp/email',
    headers := jsonb_build_object('api-key', key, 'Content-Type', 'application/json', 'Accept', 'application/json'),
    body := jsonb_build_object(
      'sender', jsonb_build_object('name', 'بوابة التدريب الميداني', 'email', sender),
      'to', jsonb_build_array(jsonb_build_object('email', p_to, 'name', left(p_name, 70))),
      'subject', p_subject,
      'htmlContent',
        '<div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;font-size:15px;line-height:1.9;color:#172033;text-align:right">'
        || (select string_agg('<p style="margin:0 0 12px">' || replace(private.html(line), E'\n', '<br>') || '</p>', '' order by n)
            from unnest(p_lines) with ordinality as l (line, n))
        || '<p style="margin:20px 0 0;font-size:12px;color:#64748B">بوابة التدريب الميداني - كلية الدراسات المتوسطة - جامعة الأزهر</p></div>'),
    timeout_milliseconds := 10000);
end $$;

create function private.mail_student_status() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  person public.profiles;
  hello text;
begin
  select * into person from public.profiles where id = new.user_id;
  if not found then return null; end if;
  hello := 'مرحباً ' || person.full_name || '،';

  if new.status = 'pending' then
    perform private.send_mail(person.email, person.full_name, 'طلب تسجيلك قيد الانتظار', array[hello,
      'وصلنا طلب تسجيلك في بوابة التدريب الميداني بالرقم الجامعي ' || new.university_id || '، وهو الآن بانتظار مراجعة المشرف الأكاديمي.',
      'سنرسل لك رسالة على هذا البريد عند صدور القرار.']);
  elsif new.status = 'approved' then
    perform private.send_mail(person.email, person.full_name, 'تم قبول طلب تسجيلك', array[hello,
      'قبل المشرف الأكاديمي طلب تسجيلك في بوابة التدريب الميداني، وتم تفعيل حسابك.',
      'يمكنك الآن تسجيل الدخول برقمك الجامعي ' || new.university_id || ' وتصفح الفرص والتقديم عليها.']);
  else
    perform private.send_mail(person.email, person.full_name, 'لم يتم قبول طلب تسجيلك', array[hello,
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

revoke all on function private.set_mail(text, text), private.html(text), private.send_mail(text, text, text, text[]),
  private.mail_student_status() from public, anon, authenticated;

commit;
