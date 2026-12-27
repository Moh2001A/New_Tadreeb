-- "Your password was changed" email, for every account and however the password was changed
-- (the forgot-password link, or from inside the account).
-- Run in the SQL Editor after 05_status_emails.sql (running it again is safe).
begin;

create or replace function private.mail_password_changed() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform private.send_mail(new.email::text, 'تم تغيير كلمة المرور بنجاح', array[
    'مرحباً' || coalesce(' ' || (select p.full_name from public.profiles p where p.id = new.id), '') || '،',
    'تم تغيير كلمة مرور حسابك في بوابة التدريب الميداني بنجاح بتاريخ '
      || to_char(now() at time zone 'Asia/Gaza', 'YYYY/MM/DD') || ' الساعة '
      || to_char(now() at time zone 'Asia/Gaza', 'HH24:MI') || '.',
    'إذا لم تغيّرها أنت، اختر كلمة مرور جديدة فوراً من «نسيت كلمة المرور» في صفحة الدخول، وتواصل مع إدارة التدريب الميداني.']);
  return null;
exception when others then
  -- The new password matters more than the email.
  raise warning 'password email: %', sqlerrm;
  return null;
end $$;

drop trigger if exists users_mail_password on auth.users;
create trigger users_mail_password after update of encrypted_password on auth.users
  for each row when (coalesce(old.encrypted_password, '') <> '' and old.encrypted_password is distinct from new.encrypted_password)
  execute function private.mail_password_changed();

revoke all on function private.mail_password_changed() from public, anon, authenticated;

commit;
