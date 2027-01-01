-- A field supervisor can cover more than one specialty.
-- Run in the SQL Editor after 04_training.sql (running it again is safe).
begin;

alter table public.field_supervisors add column if not exists specializations text[] not null default '{}';
update public.field_supervisors set specializations = array[specialization] where specializations = '{}';

alter table public.field_supervisors drop constraint if exists field_supervisors_specializations_check;
alter table public.field_supervisors add constraint field_supervisors_specializations_check
  check (cardinality(specializations) > 0 and private.are_specialties(specializations));

-- "specialization" stays as the first one of the list, also for a page that was opened before this update.
create or replace function private.supervisor_specialties() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.specializations = '{}' or (tg_op = 'UPDATE' and new.specializations = old.specializations
      and new.specialization <> old.specialization) then
    new.specializations := array[new.specialization];
  end if;
  new.specialization := new.specializations[1];
  return new;
end $$;
drop trigger if exists field_supervisors_specialties on public.field_supervisors;
create trigger field_supervisors_specialties before insert or update on public.field_supervisors
  for each row execute function private.supervisor_specialties();

-- The same as in 04_training.sql, except that the supervisor may cover several specialties.
create or replace function public.decide_application(p_application bigint, p_accept boolean, p_reason text default '') returns void
language plpgsql security definer set search_path = '' as $$
declare
  sent public.applications := private.my_applicant_row(p_application);
  chosen public.opportunities;
  supervisor public.field_supervisors;
  reason text := btrim(coalesce(p_reason, ''));
begin
  if p_accept is null then raise exception 'حدد القرار.'; end if;
  if sent.status <> 'submitted' then raise exception 'تم اتخاذ قرار في هذا الطلب مسبقاً.'; end if;

  if not p_accept then
    if char_length(reason) < 10 then raise exception 'اكتب سبب رفض واضح (10 أحرف على الأقل).'; end if;
    update public.applications set status = 'rejected', status_reason = reason where id = sent.id;
    perform private.notify(sent.student_id, 'application', 'لم يُقبل طلبك',
      format('رفضت %s طلبك على «%s». السبب: %s. يمكنك التقديم من جديد.', sent.organization_name, sent.opportunity_title,
        rtrim(reason, ' .،')),
      private.course_link('/student/applications', sent.course), 'application:' || sent.id);
    return;
  end if;

  select * into chosen from public.opportunities o where o.id = sent.opportunity_id;
  if not found then raise exception 'فرصة التدريب غير موجودة.'; end if;
  -- The supervisor chosen on the opportunity, otherwise the first one who covers its specialty.
  select * into supervisor from public.field_supervisors s
  where s.organization_id = sent.organization_id
    and (s.id = chosen.supervisor_id or (chosen.supervisor_id is null and chosen.specialization = any (s.specializations)))
  order by s.id limit 1;

  begin
    update public.applications
    set status = 'accepted', status_reason = '', accepted_at = now(),
        start_date = chosen.start_date, end_date = chosen.end_date,
        supervisor_id = supervisor.id, supervisor_name = coalesce(supervisor.name, '')
    where id = sent.id;
  exception when check_violation then
    raise exception 'لا توجد مقاعد متاحة.';
  end;
  perform private.notify(sent.student_id, 'application', 'تم قبول طلبك',
    format('قبلت %s طلبك على «%s».', sent.organization_name, sent.opportunity_title)
      || coalesce(' ' || private.word(sent.kind, 'يبدأ التدريب', 'تبدأ الورشة') || ' ' || private.arabic_date(chosen.start_date) || '.', ''),
    private.course_link('/student/training-profile', sent.course), 'application:' || sent.id);
end $$;

commit;

notify pgrst, 'reload schema';
