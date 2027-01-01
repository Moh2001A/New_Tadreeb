-- A student can also withdraw a proposal (external opportunity) that is not approved yet.
-- Until now only an approved external training could be left.
-- Run in the SQL Editor after 04_training.sql (running it again is safe).
begin;

create or replace function public.withdraw_external_request(p_request bigint) returns void
language plpgsql security definer set search_path = '' as $$
declare
  mine public.external_requests;
begin
  select * into mine from public.external_requests r
  where r.id = p_request and r.student_id = (select auth.uid()) for update;
  if not found then raise exception 'طلب التدريب غير موجود.'; end if;
  if mine.status not in ('pending', 'under_review', 'needs_changes', 'approved') or mine.completed_at is not null then
    raise exception 'تغيّرت حالة طلبك. حدّث الصفحة وحاول مرة أخرى.';
  end if;
  if exists (select 1 from public.student_forms f where f.request_id = mine.id) then
    raise exception 'أُرسلت استمارة تقييمك، ولا يمكنك الانسحاب الآن.';
  end if;
  update public.external_requests set status = 'withdrawn', withdrawn_at = now() where id = mine.id;
  if mine.status <> 'approved' then
    -- Nothing is left for the supervisors to review.
    delete from public.notifications n using public.profiles p
    where p.id = n.user_id and p.role = 'admin' and n.ref = 'external:' || mine.id;
    return;
  end if;
  perform private.notify_admins('training', 'انسحب طالب من تدريبه',
    format('انسحب %s من تدريبه الخارجي لدى %s.', (select p.full_name from public.profiles p where p.id = mine.student_id),
      mine.organization_name), '/admin/external-training-requests', 'external:' || mine.id);
end $$;

commit;
