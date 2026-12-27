-- The supervisor deletes a student with the login account and everything that belongs to it.
-- Run once in the SQL Editor, after 04_training.sql.
begin;

create function public.delete_student(p_student uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'هذه الصلاحية للمشرف فقط.' using errcode = '42501'; end if;
  perform 1 from public.students where user_id = p_student for update;
  if not found then raise exception 'الطالب غير موجود.'; end if;
  if exists (select 1 from public.applications
    where student_id = p_student and status in ('accepted', 'in_training')) then
    raise exception 'لا يمكن حذف الطالب الآن: لديه تدريب حالي. تلغي الجهة قبوله أو تنهي تدريبه أولاً.';
  end if;
  if exists (select 1 from public.external_requests
    where student_id = p_student and status = 'approved' and completed_at is null) then
    raise exception 'لا يمكن حذف الطالب الآن: لديه تدريب خارجي معتمد لم ينتهِ بعد.';
  end if;

  -- The other sides' notifications about this student.
  delete from public.notifications where ref = 'student:' || p_student
    or ref in (select 'application:' || id from public.applications where student_id = p_student)
    or ref in (select 'external:' || id from public.external_requests where student_id = p_student)
    or ref in (select 'message:' || m.id from public.messages m
      join public.conversations c on c.id = m.conversation_id where c.student_id = p_student);
  delete from auth.users where id = p_student;
end $$;

revoke all on function public.delete_student(uuid) from public, anon;
grant execute on function public.delete_student(uuid) to authenticated;

-- The files of a deleted account belong to nobody: the supervisor's page removes them.
create policy "tadreeb admin deletes leftover files" on storage.objects for delete to authenticated
  using (bucket_id in ('images', 'files') and (select private.is_admin())
    and not exists (select 1 from public.profiles p where p.id::text = (storage.foldername(name))[1]));

commit;
