-- Emails about an organization's registration: received and waiting, accepted, or rejected.
-- Run in the SQL Editor after 05_status_emails.sql (running it again is safe). The "password was changed"
-- email of 11_password_changed_email.sql already covers the organizations.
begin;

create or replace function private.mail_organization_status() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  address text := (select p.email from public.profiles p where p.id = new.owner_id);
  hello text := 'مرحباً ' || new.name || '،';
begin
  if new.status = 'pending' then
    perform private.send_mail(address, 'طلب تسجيل جهتكم قيد الانتظار', array[hello,
      'وصلنا طلب تسجيل جهتكم في بوابة التدريب الميداني، وهو الآن بانتظار مراجعة المشرف الأكاديمي.',
      'سنرسل لكم رسالة على هذا البريد عند صدور القرار.']);
  elsif new.status = 'approved' then
    perform private.send_mail(address, 'تم قبول طلب تسجيل جهتكم', array[hello,
      'قبل المشرف الأكاديمي طلب تسجيل جهتكم في بوابة التدريب الميداني، وتم تفعيل حسابكم.',
      'يمكنكم الآن تسجيل الدخول بهذا البريد واستخدام بوابة جهة التدريب.']);
  else
    perform private.send_mail(address, 'لم يتم قبول طلب تسجيل جهتكم', array[hello,
      'راجع المشرف الأكاديمي طلب تسجيل جهتكم في بوابة التدريب الميداني ولم يتم قبوله.',
      'السبب: ' || new.review_note,
      'يمكنكم تسجيل الدخول لتصحيح البيانات وإرسال الطلب من جديد.']);
  end if;
  return null;
exception when others then
  -- The registration and the decision matter more than the email.
  raise warning 'organization email: %', sqlerrm;
  return null;
end $$;

drop trigger if exists organizations_mail_new on public.organizations;
drop trigger if exists organizations_mail_status on public.organizations;
-- An organization without an account (owner) has nobody to write to.
create trigger organizations_mail_new after insert on public.organizations
  for each row when (new.owner_id is not null) execute function private.mail_organization_status();
create trigger organizations_mail_status after update of status on public.organizations
  for each row when (new.owner_id is not null and old.status is distinct from new.status)
  execute function private.mail_organization_status();

revoke all on function private.mail_organization_status() from public, anon, authenticated;

commit;
