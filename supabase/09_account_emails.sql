-- "Forgot password" and "change my email" messages, sent through the same Gmail script as 05_status_emails.sql.
-- Run in the SQL Editor after 05_status_emails.sql (running it again is safe), then turn it on:
--   Authentication > Hooks > Send Email hook > Postgres > schema public > function send_account_email
begin;

create or replace function private.url_encode(value text) returns text
language sql immutable set search_path = '' as $$
  select coalesce(string_agg(case when c ~ '^[A-Za-z0-9._~-]$' then c
    else regexp_replace(upper(encode(convert_to(c, 'UTF8'), 'hex')), '(..)', '%\1', 'g') end, '' order by n), '')
  from regexp_split_to_table(value, '') with ordinality as l (c, n)
$$;

-- The template of every email; p_label and p_url add a button under the lines.
create or replace function private.send_mail(p_to text, p_subject text, p_lines text[], p_label text, p_url text)
returns void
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
        || case when p_url is null then '' else
          '<p style="margin:20px 0"><a href="' || private.html(p_url)
          || '" style="display:inline-block;background:#103B9B;color:#ffffff;text-decoration:none;font-weight:bold;padding:10px 24px;border-radius:8px">'
          || private.html(p_label) || '</a></p>' end
        || '<p style="margin:20px 0 0;font-size:12px;color:#64748B">بوابة التدريب الميداني - كلية الدراسات المتوسطة - جامعة الأزهر</p></div>'),
    timeout_milliseconds := 30000);
end $$;

create or replace function private.send_mail(p_to text, p_subject text, p_lines text[]) returns void
language sql security definer set search_path = '' as $$
  select private.send_mail(p_to, p_subject, p_lines, null, null)
$$;

-- Supabase calls this instead of its own mailer. An "error" in the answer is shown to the person.
create or replace function public.send_account_email(event jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  mail jsonb := event -> 'email_data';
  kind text := mail ->> 'email_action_type';
  email text := event -> 'user' ->> 'email';
  new_email text := event -> 'user' ->> 'new_email';
  hello text := 'مرحباً' || coalesce(' ' || (select p.full_name from public.profiles p
    where p.id::text = event -> 'user' ->> 'id'), '') || '،';
  link text := 'https://cbaruckfirypgihcmkyx.supabase.co/auth/v1/verify?type=' || kind
    || '&redirect_to=' || private.url_encode(coalesce(mail ->> 'redirect_to', '')) || '&token=';
  ignore constant text := 'إذا لم تطلب ذلك، تجاهل هذه الرسالة ولن يتغير شيء في حسابك.';
begin
  -- "Your password was changed" and similar notices are not used by the portal.
  if kind like '%\_notification' then return '{}'; end if;
  if (select count(*) from vault.secrets where name in ('mail_url', 'mail_secret')) < 2 then
    raise exception 'mail settings are missing';
  end if;

  if kind = 'recovery' then
    perform private.send_mail(email, 'إعادة تعيين كلمة المرور', array[hello,
      'وصلنا طلب لإعادة تعيين كلمة مرور حسابك في بوابة التدريب الميداني. اضغط الزر لاختيار كلمة مرور جديدة.',
      'الرابط يعمل مرة واحدة ولمدة محدودة. ' || ignore],
      'اختيار كلمة مرور جديدة', link || (mail ->> 'token_hash'));
  elsif kind = 'email_change' then
    -- Supabase's naming: token_hash belongs to the new address, token_hash_new to the current one.
    perform private.send_mail(new_email, 'تأكيد البريد الإلكتروني الجديد', array[hello,
      'اضغط الزر لتأكيد هذا البريد لحسابك في بوابة التدريب الميداني.', ignore],
      'تأكيد البريد', link || (mail ->> 'token_hash'));
    if coalesce(mail ->> 'token_hash_new', '') <> '' then
      perform private.send_mail(email, 'تأكيد تغيير البريد الإلكتروني', array[hello,
        'وصلنا طلب لتغيير بريد حسابك إلى ' || new_email || '. اضغط الزر للموافقة على التغيير.', ignore],
        'الموافقة على التغيير', link || (mail ->> 'token_hash_new'));
    end if;
  else
    raise exception 'unexpected email type %', kind;
  end if;
  return '{}';
exception when others then
  raise warning 'account email: %', sqlerrm;
  return jsonb_build_object('error', jsonb_build_object('http_code', 500,
    'message', 'تعذر إرسال البريد الإلكتروني الآن. حاول لاحقاً أو تواصل مع إدارة التدريب الميداني.'));
end $$;

revoke all on function private.url_encode(text), private.send_mail(text, text, text[], text, text),
  private.send_mail(text, text, text[]), public.send_account_email(jsonb) from public, anon, authenticated;
grant usage on schema public to supabase_auth_admin;
grant execute on function public.send_account_email(jsonb) to supabase_auth_admin;

commit;
