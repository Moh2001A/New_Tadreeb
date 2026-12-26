-- Tadreeb: account changes the site needs (step 3). Run once, after 02_login_by_number.sql.

begin;

-- The student changes the registered courses. A course with an open request or a finished training stays.
create function public.save_my_courses(p_courses text[]) returns text[]
language plpgsql security definer set search_path = '' as $$
declare
  me public.students;
  chosen text[];
  locked text;
begin
  select * into me from public.students
  where user_id = (select auth.uid()) and status = 'approved' for update;
  if not found then raise exception 'حسابك غير مفعّل.' using errcode = '42501'; end if;

  -- Kept in the registration form's order; anything outside the specialty is refused.
  if not coalesce(p_courses, '{}') <@ private.courses_for(me.specialization) then
    raise exception 'المساق غير متاح لتخصصك.';
  end if;
  select array_agg(c order by n) into chosen
  from unnest(private.courses_for(me.specialization)) with ordinality as t (c, n) where c = any (p_courses);
  if chosen is null then raise exception 'اختر مساقاً واحداً على الأقل.'; end if;

  select c into locked from unnest(me.courses) c
  where c <> all (chosen) and (
    exists (select 1 from public.applications a
      where a.student_id = me.user_id and a.course = c and a.status not in ('rejected', 'withdrawn'))
    or exists (select 1 from public.external_requests r
      where r.student_id = me.user_id and r.course = c and r.status not in ('rejected', 'withdrawn')))
  limit 1;
  if locked is not null then raise exception 'لا يمكن إلغاء «%» لأن لديك طلباً أو تدريباً فيه.', locked; end if;

  update public.students set courses = chosen where user_id = me.user_id;
  return chosen;
end $$;

-- A rejected student corrects the details and sends the request again from the same account.
create function public.register_student_again(
  p_full_name text, p_university text, p_university_id text, p_specialization text, p_courses text[], p_phone text
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
begin
  update public.students
  set university = p_university, university_id = btrim(p_university_id), specialization = p_specialization,
      courses = p_courses, status = 'pending', review_note = '', reviewed_at = null, created_at = now()
  where user_id = me and status = 'rejected';
  if not found then raise exception 'لا يوجد طلب مرفوض لإعادة إرساله.'; end if;
  update public.profiles set full_name = btrim(p_full_name), phone = coalesce(p_phone, '') where id = me;
  perform private.notify_admins('approval', 'أعاد طالب إرسال طلب التسجيل',
    format('%s (%s) - %s', btrim(p_full_name), btrim(p_university_id), p_specialization),
    '/admin/students?status=requests', 'student:' || me);
exception when unique_violation then
  raise exception 'هذا الرقم الجامعي مسجل مسبقاً في هذه الجامعة.';
end $$;

-- Deletes the organization together with its login account.
create function public.delete_organization(p_organization bigint) returns void
language plpgsql security definer set search_path = '' as $$
declare
  owner uuid;
begin
  if not private.is_admin() then raise exception 'هذه الصلاحية للمشرف فقط.' using errcode = '42501'; end if;
  if exists (select 1 from public.applications
    where organization_id = p_organization and status in ('accepted', 'in_training')) then
    raise exception 'لا يمكن حذف الجهة الآن: لديها طلاب حاليون.';
  end if;
  select owner_id into owner from public.organizations where id = p_organization for update;
  if not found then raise exception 'جهة التدريب غير موجودة.'; end if;
  delete from public.organizations where id = p_organization;
  delete from auth.users where id = owner;
end $$;

revoke delete on public.organizations from authenticated;
revoke all on function
  public.save_my_courses(text[]), public.delete_organization(bigint),
  public.register_student_again(text, text, text, text, text[], text)
  from public, anon, authenticated;
grant execute on function
  public.save_my_courses(text[]), public.delete_organization(bigint),
  public.register_student_again(text, text, text, text, text[], text)
  to authenticated;

commit;
