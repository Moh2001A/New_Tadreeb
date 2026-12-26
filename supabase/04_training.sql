-- Tadreeb: applications, forms, evaluation, proposals and messages (step 4).
-- Run once, after 03_accounts.sql. It is one transaction: if anything fails, nothing is saved.
--
-- The site cannot write these tables. Every step goes through a function below, which checks
-- who is asking and what state the record is in, then tells the other side.

begin;

alter table public.applications add column form_returned_at timestamptz;
alter table public.student_forms
  add column file_size integer not null default 0,
  add column returned_at timestamptz;
create index on public.messages using gin (attachments jsonb_path_ops);

-- The upload pages accept files up to 10 MB.
update storage.buckets
set file_size_limit = 10485760,
    allowed_mime_types = allowed_mime_types || array['image/gif', 'image/bmp', 'image/avif', 'image/heic', 'image/heif']
where id = 'files';

-- ---------------------------------------------------------------- small helpers

create function private.today() returns date
language sql stable set search_path = '' as $$ select (now() at time zone 'Asia/Gaza')::date $$;

create function private.arabic_date(day date) returns text
language sql immutable set search_path = '' as $$
  select extract(day from day)::int || ' ' ||
    (array['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر',
      'ديسمبر'])[extract(month from day)::int] || ' ' || extract(year from day)::int
$$;

create function private.arabic_time(value time) returns text
language sql immutable set search_path = '' as $$
  select to_char(value, 'FMHH12:MI') || case when value < '12:00' then ' ص' else ' م' end
$$;

create function private.course_kind(course text) returns text
language sql immutable set search_path = '' as $$
  select case when course like '%ورشة%' then 'workshop' else 'training' end
$$;

-- The wording for a field training or for a workshop.
create function private.word(kind text, training text, workshop text) returns text
language sql immutable set search_path = '' as $$ select case when kind = 'workshop' then workshop else training end $$;

-- A link that opens a student page on the course it is about.
create function private.course_link(path text, course text) returns text
language sql immutable set search_path = '' as $$ select path || '?course=' || course $$;

create function private.require_admin() returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'هذه الصلاحية للمشرف فقط.' using errcode = '42501'; end if;
end $$;

-- 'admin', 'student' or 'provider' for an account that may use the portal, otherwise null.
create function private.my_side() returns text
language sql stable security definer set search_path = '' as $$
  select case
    when private.is_admin() then 'admin'
    when private.is_approved_student() then 'student'
    when private.my_organization() is not null then 'provider' end
$$;

-- A file may be sent only by the account that uploaded it: the other side can then open it.
create function private.is_my_file(path text) returns boolean
language sql stable security definer set search_path = '' as $$
  select split_part(path, '/', 1) = (select auth.uid())::text
    and exists (select 1 from storage.objects o where o.bucket_id = 'files' and o.name = path)
$$;

create function private.owner_of(organization bigint) returns uuid
language sql stable security definer set search_path = '' as $$
  select owner_id from public.organizations where id = organization
$$;

-- ---------------------------------------------------------------- results

create function private.passed(evaluation jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select case
    when nullif(evaluation ->> 'score', '') is not null then (evaluation ->> 'score')::numeric >= 60
    when evaluation ->> 'result' in ('pass', 'fail') then evaluation ->> 'result' = 'pass' end
$$;

create function private.result_text(evaluation jsonb) returns text
language sql immutable set search_path = '' as $$
  select case
    when nullif(evaluation ->> 'score', '') is not null then (evaluation ->> 'score') || ' من 100'
    when private.passed(evaluation) then 'ناجح' else 'راسب' end
$$;

-- The evaluation to save: only the known fields, checked. `before` is the result being corrected.
create function private.checked_evaluation(evaluation jsonb, before jsonb default null) returns jsonb
language plpgsql stable set search_path = '' as $$
begin
  if jsonb_typeof(evaluation -> 'score') = 'number' then
    if (evaluation ->> 'score')::numeric not between 0 and 100 then
      raise exception 'أدخل علامة صحيحة من 0 إلى 100.';
    end if;
  elsif evaluation ->> 'result' is null or evaluation ->> 'result' not in ('pass', 'fail') then
    raise exception 'حدد نتيجة الطالب.';
  end if;
  return jsonb_strip_nulls(jsonb_build_object(
    'kind', case when jsonb_typeof(evaluation -> 'score') = 'number' then 'score' else 'pass' end,
    'score', case when jsonb_typeof(evaluation -> 'score') = 'number' then evaluation -> 'score' end,
    'result', case when jsonb_typeof(evaluation -> 'score') = 'number' then null else evaluation -> 'result' end,
    'note', left(btrim(coalesce(evaluation ->> 'note', '')), 2000),
    'by', 'admin',
    'at', coalesce(before -> 'at', to_jsonb(now())),
    'editedAt', case when before is not null then to_jsonb(now()) end));
end $$;

-- ---------------------------------------------------------------- the student applies

-- One open request, or one finished training, in each course.
create function private.require_free_course(student uuid, p_course text) returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if exists (select 1 from public.applications a
    where a.student_id = student and a.course = p_course and a.status not in ('rejected', 'withdrawn')) then
    raise exception 'لديك طلب قائم في هذا المساق، ولا يمكنك التقديم على جهة أخرى.';
  end if;
  if exists (select 1 from public.external_requests r
    where r.student_id = student and r.course = p_course and r.status in ('pending', 'under_review', 'approved')) then
    raise exception 'لديك اقتراح قائم لهذا المساق بالفعل.';
  end if;
end $$;

create function public.apply_to_opportunity(p_opportunity bigint, p_course text) returns bigint
language plpgsql security definer set search_path = '' as $$
declare
  me public.students;
  chosen public.opportunities;
  organization public.organizations;
  clash record;
  created bigint;
  item text := private.word(private.course_kind(p_course), 'الفرصة', 'الورشة');
begin
  -- Locking the student's row makes two quick clicks wait for each other.
  select * into me from public.students s
  where s.user_id = (select auth.uid()) and s.status = 'approved' for update;
  if not found then raise exception 'حسابك غير مفعّل.' using errcode = '42501'; end if;
  if p_course is null or p_course <> all (me.courses) then raise exception 'أنت غير مسجل في هذا المساق.'; end if;

  select * into chosen from public.opportunities o where o.id = p_opportunity;
  select * into organization from public.organizations g where g.id = chosen.organization_id and g.status = 'approved';
  if organization.id is null or chosen.status = 'draft' then raise exception 'هذه % غير متاحة.', item; end if;
  if chosen.specialization <> me.specialization or chosen.kind <> private.course_kind(p_course) then
    raise exception 'هذه % غير متاحة لتخصصك.', item;
  end if;
  if chosen.kind <> all (organization.offers) then raise exception 'لم تعد الجهة تقدّم هذه %.', item; end if;
  if chosen.status <> 'published' or chosen.seats_taken >= chosen.seats then
    raise exception 'أُغلق التقديم على هذه %.', item;
  end if;
  perform private.require_free_course(me.user_id, p_course);

  -- The other course's training must be another opportunity, at another time.
  if exists (select 1 from public.applications a
    where a.student_id = me.user_id and a.opportunity_id = chosen.id and a.status not in ('rejected', 'withdrawn')) then
    raise exception 'قدّمت على هذه % في مساقك الآخر. اختر غيرها لهذا المساق.', item;
  end if;
  select o.title, a.course, o.start_time, o.end_time into clash
  from public.applications a join public.opportunities o on o.id = a.opportunity_id
  where a.student_id = me.user_id and a.status in ('submitted', 'accepted', 'in_training')
    and coalesce(a.start_date, o.start_date) <= chosen.end_date
    and chosen.start_date <= coalesce(a.end_date, o.end_date)
    and o.start_time < chosen.end_time and chosen.start_time < o.end_time
  limit 1;
  if found then
    raise exception 'مواعيدها تتعارض مع «%» في مساق % (من % إلى %). اختر دواماً أو فترة مختلفة.',
      clash.title, clash.course, private.arabic_time(clash.start_time), private.arabic_time(clash.end_time);
  end if;

  insert into public.applications (student_id, course, opportunity_id, organization_id, kind, opportunity_title, organization_name)
  values (me.user_id, p_course, chosen.id, organization.id, chosen.kind, chosen.title, organization.name)
  returning id into created;

  perform private.notify(organization.owner_id, 'request',
    private.word(chosen.kind, 'طلب تدريب جديد', 'طلب ورشة جديد'),
    format('قدّم %s طلباً على «%s». راجع الطلب واتخذ قرارك.',
      (select p.full_name from public.profiles p where p.id = me.user_id), chosen.title),
    '/training-provider/requests', 'application:' || created);
  return created;
end $$;

-- For the provider a student who left is gone, with the notifications about them.
create function private.forget_student(left_one public.applications) returns void
language plpgsql security definer set search_path = '' as $$
declare
  owner uuid := private.owner_of(left_one.organization_id);
begin
  delete from public.notifications n where n.user_id = owner and n.ref = 'application:' || left_one.id;
  if not exists (select 1 from public.applications a
    where a.student_id = left_one.student_id and a.organization_id = left_one.organization_id and a.status <> 'withdrawn') then
    delete from public.notifications n where n.user_id = owner and n.ref in (
      select 'message:' || m.id from public.messages m join public.conversations c on c.id = m.conversation_id
      where c.student_id = left_one.student_id and c.organization_id = left_one.organization_id);
  end if;
end $$;

create function public.withdraw_application(p_application bigint) returns void
language plpgsql security definer set search_path = '' as $$
declare
  mine public.applications;
begin
  select * into mine from public.applications a
  where a.id = p_application and a.student_id = (select auth.uid()) for update;
  if not found then raise exception 'الطلب غير موجود.'; end if;
  if mine.status not in ('submitted', 'accepted', 'in_training') then
    raise exception 'تغيّرت حالة طلبك. حدّث الصفحة وحاول مرة أخرى.';
  end if;
  if mine.form_status <> '' then raise exception 'أُرسلت استمارة تقييمك، ولا يمكنك الانسحاب الآن.'; end if;

  update public.applications set status = 'withdrawn', status_reason = '', withdrawn_at = now() where id = mine.id;
  perform private.forget_student(mine);
  if mine.status <> 'submitted' then
    perform private.notify_admins('training', 'انسحب طالب من تدريبه',
      format('انسحب %s من «%s» لدى %s.', (select p.full_name from public.profiles p where p.id = mine.student_id),
        mine.opportunity_title, mine.organization_name),
      '/admin/students', 'application:' || mine.id);
  end if;
end $$;

-- ---------------------------------------------------------------- the provider's decisions

-- One of the applications sent to my organization, locked until the change is saved.
create function private.my_applicant_row(p_application bigint) returns public.applications
language plpgsql security definer set search_path = '' as $$
declare
  sent public.applications;
begin
  select * into sent from public.applications a
  where a.id = p_application and a.organization_id = private.my_organization() and a.status <> 'withdrawn' for update;
  if not found then raise exception 'الطلب غير موجود، أو سحبه الطالب.'; end if;
  return sent;
end $$;

create function public.decide_application(p_application bigint, p_accept boolean, p_reason text default '') returns void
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
  -- The supervisor chosen on the opportunity, otherwise the first one of its specialty.
  select * into supervisor from public.field_supervisors s
  where s.organization_id = sent.organization_id
    and (s.id = chosen.supervisor_id or (chosen.supervisor_id is null and s.specialization = chosen.specialization))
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

-- Starts the training for every accepted student of the opportunity. Returns how many started.
create function public.start_training(p_opportunity bigint) returns integer
language plpgsql security definer set search_path = '' as $$
declare
  chosen public.opportunities;
  student record;
  started integer := 0;
begin
  select * into chosen from public.opportunities o
  where o.id = p_opportunity and o.organization_id = private.my_organization() for update;
  if not found then raise exception 'الفرصة غير موجودة.'; end if;

  for student in
    update public.applications a
    set status = 'in_training',
        start_date = least(coalesce(a.start_date, private.today()), private.today()),
        end_date = greatest(a.end_date, private.today())
    where a.opportunity_id = chosen.id and a.status = 'accepted'
    returning a.*
  loop
    started := started + 1;
    perform private.notify(student.student_id, 'training',
      private.word(chosen.kind, 'بدأ تدريبك الميداني', 'بدأت ورشتك'),
      format('أعلنت %s بدء %s في «%s». يمكنك الآن متابعة %s.', student.organization_name,
        private.word(chosen.kind, 'التدريب', 'الورشة'), chosen.title, private.word(chosen.kind, 'تدريبك', 'ورشتك')),
      private.course_link('/student/training-profile', student.course), 'application:' || student.id);
  end loop;
  if started = 0 then raise exception 'لا يوجد طلاب مقبولون بانتظار البدء.'; end if;

  update public.opportunities
  set start_date = least(coalesce(start_date, private.today()), private.today()),
      end_date = greatest(end_date, private.today())
  where id = chosen.id;
  return started;
end $$;

-- Accepted students who have not started yet follow the opportunity's dates.
create function private.on_opportunity_dates_changed() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  student record;
begin
  for student in
    update public.applications a set start_date = new.start_date, end_date = new.end_date
    where a.opportunity_id = new.id and a.status = 'accepted' returning a.*
  loop
    perform private.notify(student.student_id, 'training',
      private.word(new.kind, 'تعديل موعد تدريبك', 'تعديل موعد ورشتك'),
      format('عدّلت %s موعد %s في «%s»: يبدأ %s وينتهي %s.', student.organization_name,
        private.word(new.kind, 'تدريبك', 'ورشتك'), new.title,
        coalesce(private.arabic_date(new.start_date), '—'), coalesce(private.arabic_date(new.end_date), '—')),
      private.course_link('/student/training-profile', student.course), 'application:' || student.id);
  end loop;
  return null;
end $$;

create trigger opportunities_dates_changed after update of start_date, end_date on public.opportunities
  for each row when (old.start_date is distinct from new.start_date or old.end_date is distinct from new.end_date)
  execute function private.on_opportunity_dates_changed();

-- Cancels an acceptance, or ends a training that already started. The seat is free again.
create function public.end_training(p_application bigint, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  sent public.applications := private.my_applicant_row(p_application);
  reason text := btrim(coalesce(p_reason, ''));
  started boolean := sent.status = 'in_training' or coalesce(sent.start_date <= private.today(), false);
  student_name text := (select p.full_name from public.profiles p where p.id = sent.student_id);
begin
  if char_length(reason) < 10 then raise exception 'اكتب سبباً واضحاً (10 أحرف على الأقل).'; end if;
  if sent.status not in ('accepted', 'in_training') then raise exception 'لم يعد هذا الطالب مقبولاً لديكم.'; end if;
  if sent.form_status <> '' then raise exception 'أُرسلت استمارة تقييم هذا الطالب للمشرف الأكاديمي.'; end if;

  update public.applications
  set status = 'withdrawn', status_reason = reason, ended_by_provider = true, withdrawn_at = now()
  where id = sent.id;
  perform private.forget_student(sent);
  reason := rtrim(reason, ' .،');
  perform private.notify(sent.student_id, 'training',
    case when started then private.word(sent.kind, 'أنهت الجهة تدريبك', 'أنهت الجهة ورشتك') else 'أُلغي قبولك' end,
    case when started
      then format('أنهت %s %s في «%s».', sent.organization_name, private.word(sent.kind, 'تدريبك', 'ورشتك'), sent.opportunity_title)
      else format('ألغت %s قبولك في «%s».', sent.organization_name, sent.opportunity_title) end
      || format(' السبب: %s. يمكنك التقديم من جديد.', reason),
    private.course_link(private.word(sent.kind, '/student/opportunities', '/student/workshops'), sent.course),
    'application:' || sent.id);
  perform private.notify_admins('training',
    case when started then 'أنهت جهة مشاركة طالب' else 'ألغت جهة قبول طالب' end,
    format('%s الطالب %s في «%s». السبب: %s.',
      case when started then format('أنهت %s مشاركة', sent.organization_name) else format('ألغت %s قبول', sent.organization_name) end,
      student_name, sent.opportunity_title, reason),
    '/admin/students', 'application:' || sent.id);
end $$;

-- ---------------------------------------------------------------- the provider's evaluation form

create function public.submit_application_form(p_application bigint, p_path text, p_name text, p_note text default '')
returns void
language plpgsql security definer set search_path = '' as $$
declare
  sent public.applications := private.my_applicant_row(p_application);
begin
  if sent.status not in ('accepted', 'in_training') then raise exception 'انتهى تدريب هذا الطالب.'; end if;
  if sent.status = 'accepted' and (sent.start_date is null or sent.start_date > private.today()) then
    raise exception 'لم يبدأ تدريب هذا الطالب بعد.';
  end if;
  if not coalesce(private.is_my_file(p_path), false) then raise exception 'تعذر العثور على الملف المرفوع.'; end if;

  update public.applications
  set form_path = p_path, form_name = left(coalesce(p_name, ''), 200), form_note = left(btrim(coalesce(p_note, '')), 2000),
      form_status = 'submitted', form_return_note = '', form_returned_at = null, form_uploaded_at = now()
  where id = sent.id;
  perform private.notify_admins('form',
    case when sent.form_status = 'returned' then 'أعادت جهة تدريب رفع استمارة' else 'استمارة تقييم جديدة من جهة تدريب' end,
    format('%s — استمارة تقييم الطالب %s. راجعها واعتمد النتيجة.', sent.organization_name,
      (select p.full_name from public.profiles p where p.id = sent.student_id)),
    '/admin/incoming-forms/APP:' || sent.id, 'application:' || sent.id);
end $$;

create function public.return_application_form(p_application bigint, p_note text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  sent public.applications;
  reason text := btrim(coalesce(p_note, ''));
begin
  perform private.require_admin();
  if reason = '' then raise exception 'اكتب سبب إعادة الاستمارة.'; end if;
  update public.applications
  set form_status = 'returned', form_return_note = reason, form_returned_at = now()
  where id = p_application and form_status = 'submitted' and status in ('accepted', 'in_training')
  returning * into sent;
  if not found then raise exception 'لا توجد استمارة بانتظار المراجعة لهذا الطالب.'; end if;
  perform private.notify(private.owner_of(sent.organization_id), 'form', 'أُعيدت استمارة تقييم للتعديل',
    format('أعاد المشرف الأكاديمي استمارة الطالب %s: %s. ارفع نسخة صحيحة.',
      (select p.full_name from public.profiles p where p.id = sent.student_id), rtrim(reason, ' .،')),
    '/training-provider/requests', 'application:' || sent.id);
end $$;

-- The supervisor's result. It ends the training; after that it corrects the saved result.
create function public.grade_application(p_application bigint, p_evaluation jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  sent public.applications;
  saved jsonb;
  ok boolean;
  result text;
begin
  perform private.require_admin();
  select * into sent from public.applications a where a.id = p_application for update;
  if not found then raise exception 'طلب التدريب غير موجود.'; end if;
  saved := private.checked_evaluation(p_evaluation, sent.evaluation);
  ok := private.passed(saved);
  result := private.result_text(saved);

  if sent.status = 'completed' then
    update public.applications set evaluation = saved where id = sent.id;
    perform private.notify(sent.student_id, 'training', 'تم تعديل نتيجتك',
      format('عدّل المشرف الأكاديمي نتيجتك في «%s»: النتيجة الآن %s.', sent.opportunity_title, result),
      private.course_link(case when ok then '/student/certificate' else '/student/training-profile' end, sent.course),
      'application:' || sent.id);
    return;
  end if;
  if sent.status not in ('accepted', 'in_training') or sent.form_status <> 'submitted' then
    raise exception 'بانتظار استمارة التقييم من جهة التدريب.';
  end if;

  update public.applications
  set evaluation = saved, status = 'completed', completed_at = now(), form_status = 'approved',
      completed_hours = coalesce((select o.required_hours from public.opportunities o where o.id = sent.opportunity_id), 120)
  where id = sent.id;
  perform private.notify(private.owner_of(sent.organization_id), 'evaluation', 'اعتُمدت نتيجة طالب وانتهى تدريبه',
    format('اعتمد المشرف الأكاديمي استمارة الطالب %s: النتيجة %s.',
      (select p.full_name from public.profiles p where p.id = sent.student_id), result),
    '/training-provider/requests', 'application:' || sent.id);
  perform private.notify(sent.student_id, 'training',
    case when ok then private.word(sent.kind, 'اكتمل تدريبك', 'اكتملت ورشتك') || ' — شهادتك جاهزة'
      else private.word(sent.kind, 'صدرت نتيجة تدريبك', 'صدرت نتيجة ورشتك') end,
    format('راجع المشرف الأكاديمي استمارة تقييمك من %s: النتيجة %s.', sent.organization_name, result)
      || case when ok then ' يمكنك الآن تحميل الشهادة.' else '' end,
    private.course_link(case when ok then '/student/certificate' else '/student/training-profile' end, sent.course),
    'application:' || sent.id);
end $$;

-- ---------------------------------------------------------------- opportunities the student found

-- A new proposal, or the same one sent again after the supervisor asked for a change.
create function public.send_external_request(p_course text, p_request jsonb) returns bigint
language plpgsql security definer set search_path = '' as $$
declare
  me public.students;
  before public.external_requests;
  saved public.external_requests;
  student_name text;
begin
  select * into me from public.students s
  where s.user_id = (select auth.uid()) and s.status = 'approved' for update;
  if not found then raise exception 'حسابك غير مفعّل.' using errcode = '42501'; end if;
  if p_course is null or p_course <> all (me.courses) then raise exception 'أنت غير مسجل في هذا المساق.'; end if;
  if octet_length(p_request::text) > 20000 then raise exception 'النص طويل جداً.'; end if;
  if btrim(coalesce(p_request ->> 'organizationName', '')) = '' or btrim(coalesce(p_request ->> 'department', '')) = ''
    or btrim(coalesce(p_request ->> 'location', '')) = '' then
    raise exception 'يرجى استكمال اسم الجهة والقسم وموقع الجهة.';
  end if;
  perform private.require_free_course(me.user_id, p_course);

  select * into before from public.external_requests r
  where r.student_id = me.user_id and r.course = p_course and r.status = 'needs_changes' for update;
  if not found then
    insert into public.external_requests (student_id, course, kind, organization_name)
    values (me.user_id, p_course, private.course_kind(p_course), btrim(p_request ->> 'organizationName'))
    returning * into saved;
  else
    saved := before;
  end if;
  update public.external_requests
  set organization_name = btrim(p_request ->> 'organizationName'),
      organization_type = btrim(coalesce(p_request ->> 'organizationType', '')),
      department = btrim(p_request ->> 'department'),
      location = btrim(p_request ->> 'location'),
      contact_person = btrim(coalesce(p_request ->> 'contactPerson', '')),
      contact_phone = btrim(coalesce(p_request ->> 'contactPhone', '')),
      details = jsonb_build_object('notes', btrim(coalesce(p_request ->> 'notes', ''))),
      start_date = nullif(p_request ->> 'startDate', '')::date,
      end_date = nullif(p_request ->> 'endDate', '')::date,
      required_hours = coalesce(nullif(p_request ->> 'requiredHours', '')::integer, 120),
      status = 'pending', admin_note = '',
      -- Another organization is a new suggestion for the supervisor to decide on.
      suggestion_settled = saved.suggestion_settled and saved.organization_name = btrim(p_request ->> 'organizationName')
  where id = saved.id returning * into saved;

  select p.full_name into student_name from public.profiles p where p.id = me.user_id;
  perform private.notify_admins('review',
    case when before.id is not null
      then format('أعاد طالب إرسال اقتراح %s بعد التعديل', private.word(saved.kind, 'فرصة', 'ورشة'))
      else private.word(saved.kind, 'طلب اعتماد فرصة خارجية جديد', 'طلب اعتماد ورشة جديد') end,
    format('%s — %s. راجع الطلب واتخذ قرارك.', student_name, saved.organization_name),
    '/admin/external-training-requests', 'external:' || saved.id);
  return saved.id;
end $$;

create function public.review_external_request(p_request bigint, p_status text, p_note text default '') returns void
language plpgsql security definer set search_path = '' as $$
declare
  sent public.external_requests;
  reason text := btrim(coalesce(p_note, ''));
begin
  perform private.require_admin();
  if p_status is null or p_status not in ('under_review', 'needs_changes', 'approved', 'rejected') then
    raise exception 'حالة غير صالحة.';
  end if;
  if p_status in ('needs_changes', 'rejected') and reason = '' then raise exception 'الملاحظة مطلوبة.'; end if;
  select * into sent from public.external_requests r where r.id = p_request for update;
  if not found then raise exception 'طلب التدريب غير موجود.'; end if;
  if sent.status in ('approved', 'rejected', 'withdrawn') then raise exception 'تم اتخاذ قرار نهائي لهذا الطلب.'; end if;
  -- While the proposal waited for changes the student may have applied elsewhere.
  if p_status = 'approved' and exists (select 1 from public.applications a
    where a.student_id = sent.student_id and a.course = sent.course and a.status not in ('rejected', 'withdrawn')) then
    raise exception 'لدى الطالب طلب آخر قائم في هذا المساق.';
  end if;

  update public.external_requests set status = p_status, admin_note = reason where id = sent.id;
  if p_status = 'under_review' then return; end if;
  perform private.notify(sent.student_id, 'application',
    case p_status when 'approved' then 'تم اعتماد اقتراحك' when 'rejected' then 'لم يُعتمد اقتراحك'
      else 'اقتراحك بحاجة إلى تعديل' end,
    format('%s — %s', sent.organization_name, case p_status
      when 'approved' then private.word(sent.kind, 'اعتمد المشرف الأكاديمي تدريبك.', 'اعتمد المشرف الأكاديمي ورشتك.')
      when 'rejected' then format('السبب: %s. يمكنك التقديم من جديد.', rtrim(reason, ' .،'))
      else format('ملاحظة المشرف: %s. عدّل الاقتراح وأرسله من جديد.', rtrim(reason, ' .،')) end),
    private.course_link('/student/applications', sent.course), 'external:' || sent.id);
end $$;

create function public.withdraw_external_request(p_request bigint) returns void
language plpgsql security definer set search_path = '' as $$
declare
  mine public.external_requests;
begin
  select * into mine from public.external_requests r
  where r.id = p_request and r.student_id = (select auth.uid()) for update;
  if not found then raise exception 'طلب التدريب غير موجود.'; end if;
  if mine.status <> 'approved' or mine.completed_at is not null then
    raise exception 'لا يمكن الانسحاب من هذا التدريب.';
  end if;
  if exists (select 1 from public.student_forms f where f.request_id = mine.id) then
    raise exception 'أُرسلت استمارة تقييمك، ولا يمكنك الانسحاب الآن.';
  end if;
  update public.external_requests set status = 'withdrawn', withdrawn_at = now() where id = mine.id;
  perform private.notify_admins('training', 'انسحب طالب من تدريبه',
    format('انسحب %s من تدريبه الخارجي لدى %s.', (select p.full_name from public.profiles p where p.id = mine.student_id),
      mine.organization_name), '/admin/external-training-requests', 'external:' || mine.id);
end $$;

-- The signed form of an external training, uploaded by the student. Returns the replaced file, if any.
create function public.submit_student_form(p_request bigint, p_path text, p_name text, p_size integer, p_code text default '')
returns text
language plpgsql security definer set search_path = '' as $$
declare
  mine public.external_requests;
  replaced text;
begin
  select * into mine from public.external_requests r
  where r.id = p_request and r.student_id = (select auth.uid()) for update;
  if not found or mine.status <> 'approved' then raise exception 'لا يوجد تدريب معتمد لرفع استمارته.'; end if;
  if mine.completed_at is not null then raise exception 'انتهى هذا التدريب.'; end if;
  if mine.start_date > private.today() then raise exception 'لم يبدأ التدريب بعد.'; end if;
  if not coalesce(private.is_my_file(p_path), false) then raise exception 'تعذر العثور على الملف المرفوع.'; end if;

  delete from public.student_forms f where f.request_id = mine.id and f.code = coalesce(p_code, '')
  returning f.file_path into replaced;
  insert into public.student_forms (request_id, code, file_path, file_name, file_size)
  values (mine.id, coalesce(p_code, ''), p_path, left(coalesce(p_name, ''), 200), greatest(coalesce(p_size, 0), 0));
  perform private.notify_admins('form', 'رفع طالب استمارة تقييم',
    format('%s — تدريب خارجي لدى %s. راجع الاستمارة وقيّم الطالب.',
      (select p.full_name from public.profiles p where p.id = mine.student_id), mine.organization_name),
    '/admin/incoming-forms/EXT:' || mine.id, 'external:' || mine.id);
  return replaced;
end $$;

create function public.remove_student_form(p_request bigint, p_code text default '') returns text
language plpgsql security definer set search_path = '' as $$
declare
  removed text;
begin
  delete from public.student_forms f using public.external_requests r
  where r.id = p_request and f.request_id = r.id and f.code = coalesce(p_code, '')
    and r.student_id = (select auth.uid()) and r.completed_at is null
  returning f.file_path into removed;
  if not found then raise exception 'لا يمكن حذف هذه الاستمارة.'; end if;
  return removed;
end $$;

create function public.return_student_form(p_request bigint, p_note text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  sent public.external_requests;
  reason text := btrim(coalesce(p_note, ''));
begin
  perform private.require_admin();
  if reason = '' then raise exception 'اكتب سبب إعادة الاستمارة ليظهر للطالب.'; end if;
  select * into sent from public.external_requests r where r.id = p_request for update;
  if not found then raise exception 'طلب التدريب غير موجود.'; end if;
  if sent.completed_at is not null then raise exception 'انتهى هذا التدريب ولا يمكن إعادة استمارته.'; end if;
  update public.student_forms set status = 'returned', return_note = reason, returned_at = now()
  where request_id = sent.id and status = 'submitted';
  if not found then raise exception 'لا توجد استمارة بانتظار المراجعة لهذا الطالب.'; end if;
  perform private.notify(sent.student_id, 'training', 'أُعيدت استمارة التقييم للتعديل',
    format('أعاد المشرف الأكاديمي استمارة تدريبك: %s — ارفع نسخة صحيحة من صفحة تدريبي.', rtrim(reason, ' .،')),
    private.course_link('/student/training-profile', sent.course), 'external:' || sent.id);
end $$;

create function public.grade_external_request(p_request bigint, p_evaluation jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  sent public.external_requests;
  saved jsonb;
  ok boolean;
  result text;
  link text;
begin
  perform private.require_admin();
  select * into sent from public.external_requests r where r.id = p_request for update;
  if not found then raise exception 'طلب التدريب غير موجود.'; end if;
  if sent.status <> 'approved' then raise exception 'لا يمكن تقييم تدريب غير معتمد.'; end if;
  saved := private.checked_evaluation(p_evaluation, sent.evaluation);
  ok := private.passed(saved);
  result := private.result_text(saved);
  link := private.course_link(case when ok then '/student/certificate' else '/student/training-profile' end, sent.course);

  if sent.completed_at is not null then
    update public.external_requests set evaluation = saved where id = sent.id;
    perform private.notify(sent.student_id, 'training', 'تم تعديل نتيجتك',
      format('عدّل المشرف الأكاديمي نتيجتك لدى %s: النتيجة الآن %s.', sent.organization_name, result),
      link, 'external:' || sent.id);
    return;
  end if;
  if not exists (select 1 from public.student_forms f where f.request_id = sent.id and f.status = 'submitted') then
    raise exception 'بانتظار استمارة التقييم من الطالب.';
  end if;

  update public.external_requests
  set evaluation = saved, completed_at = now(), completed_hours = coalesce(required_hours, 120) where id = sent.id;
  update public.student_forms set status = 'approved' where request_id = sent.id;
  perform private.notify(sent.student_id, 'training',
    case when ok then private.word(sent.kind, 'اكتمل تدريبك', 'اكتملت ورشتك') || ' — شهادتك جاهزة'
      else private.word(sent.kind, 'صدرت نتيجة تدريبك', 'صدرت نتيجة ورشتك') end,
    format('قيّم المشرف الأكاديمي استمارتك لدى %s: النتيجة %s.', sent.organization_name, result)
      || case when ok then ' يمكنك الآن تحميل الشهادة.' else ' اطّلع على التفاصيل في صفحة تدريبي.' end,
    link, 'external:' || sent.id);
end $$;

-- The supervisor showed or removed the organization of these proposals: it does not wait again.
create function public.settle_suggestions(p_requests bigint[]) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_admin();
  update public.external_requests set suggestion_settled = true where id = any (p_requests);
end $$;

-- ---------------------------------------------------------------- messages

-- Undo for a message deleted by mistake; nobody can read this table from the site.
create table private.deleted_messages (
  message_id bigint primary key references public.messages (id) on delete cascade,
  body text not null,
  attachments jsonb not null,
  edited_at timestamptz,
  pinned_at timestamptz,
  deleted_at timestamptz not null default now()
);

create function private.my_conversation(p_conversation bigint) returns public.conversations
language plpgsql security definer set search_path = '' as $$
declare
  found_one public.conversations;
begin
  if private.my_side() is not null and private.can_read_conversation(p_conversation) then
    select * into found_one from public.conversations c where c.id = p_conversation for update;
  end if;
  if found_one.id is null then raise exception 'المحادثة غير موجودة.'; end if;
  return found_one;
end $$;

create function private.my_message(p_message bigint) returns public.messages
language plpgsql security definer set search_path = '' as $$
declare
  found_one public.messages;
begin
  select * into found_one from public.messages m where m.id = p_message for update;
  if found_one.id is null then raise exception 'الرسالة غير موجودة.'; end if;
  perform private.my_conversation(found_one.conversation_id);
  if found_one.sender_id is distinct from (select auth.uid()) then
    raise exception 'يمكنك تعديل أو حذف رسائلك فقط.';
  end if;
  return found_one;
end $$;

create function private.message_preview(message public.messages) returns text
language sql immutable set search_path = '' as $$
  select case
    when message.deleted_at is not null then 'تم حذف هذه الرسالة'
    when char_length(message.body) > 90 then left(message.body, 90) || '…'
    when message.body <> '' then message.body
    when jsonb_array_length(message.attachments) = 1 then 'مرفق: ' || (message.attachments -> 0 ->> 'name')
    else jsonb_array_length(message.attachments) || ' مرفقات' end
$$;

-- An edited or deleted message changes in the other side's notifications too.
create function private.refresh_message_notice(p_message bigint) returns void
language sql security definer set search_path = '' as $$
  update public.notifications set message = private.message_preview(m)
  from public.messages m where m.id = p_message and ref = 'message:' || m.id
$$;

-- Opens the conversation with the other side: the student or the organization, or nothing for the administration.
create function public.open_conversation(p_student uuid default null, p_organization bigint default null) returns bigint
language plpgsql security definer set search_path = '' as $$
declare
  side text := private.my_side();
  allowed boolean := false;
  opened bigint;
begin
  if side = 'admin' then
    allowed := case
      when p_organization is null then exists (
        select 1 from public.students s where s.user_id = p_student and s.status = 'approved')
      when p_student is null then exists (
        select 1 from public.organizations g where g.id = p_organization and g.status = 'approved')
      else false end;
  elsif side = 'student' then
    p_student := (select auth.uid());
    allowed := p_organization is null or exists (select 1 from public.applications a
      where a.student_id = p_student and a.organization_id = p_organization and a.status <> 'withdrawn');
  elsif side = 'provider' then
    p_organization := private.my_organization();
    allowed := p_student is null or private.is_my_applicant(p_student);
  end if;
  if not allowed then raise exception 'لا يمكنك مراسلة هذا الطرف.'; end if;

  insert into public.conversations (student_id, organization_id) values (p_student, p_organization)
  on conflict (student_id, organization_id) do nothing;
  select c.id into opened from public.conversations c
  where c.student_id is not distinct from p_student and c.organization_id is not distinct from p_organization;
  return opened;
end $$;

create function public.send_message(
  p_conversation bigint, p_body text, p_attachments jsonb default '[]', p_reply_to bigint default null
) returns bigint
language plpgsql security definer set search_path = '' as $$
declare
  talk public.conversations := private.my_conversation(p_conversation);
  side text := private.my_side();
  sent public.messages;
  files jsonb;
  title text;
  link text;
begin
  if jsonb_typeof(coalesce(p_attachments, '[]')) <> 'array' or jsonb_array_length(coalesce(p_attachments, '[]')) > 3 then
    raise exception 'يمكن إرفاق 3 ملفات كحد أقصى في الرسالة الواحدة.';
  end if;
  if exists (select 1 from jsonb_array_elements(coalesce(p_attachments, '[]')) f
    where not coalesce(private.is_my_file(f ->> 'path'), false)) then
    raise exception 'تعذر العثور على الملف المرفوع.';
  end if;
  select coalesce(jsonb_agg(jsonb_build_object(
    'path', f ->> 'path', 'name', left(coalesce(f ->> 'name', ''), 200), 'type', left(coalesce(f ->> 'type', ''), 120),
    'size', case when jsonb_typeof(f -> 'size') = 'number' then f -> 'size' else '0' end)), '[]')
  into files from jsonb_array_elements(coalesce(p_attachments, '[]')) f;
  if btrim(coalesce(p_body, '')) = '' and files = '[]' then raise exception 'لا يمكن أن تكون الرسالة فارغة.'; end if;
  if char_length(btrim(p_body)) > 5000 then raise exception 'الرسالة طويلة جداً (5000 حرف كحد أقصى).'; end if;
  if p_reply_to is not null and not exists (select 1 from public.messages m
    where m.id = p_reply_to and m.conversation_id = talk.id and m.deleted_at is null) then
    raise exception 'الرسالة التي ترد عليها لم تعد متاحة.';
  end if;

  insert into public.messages (conversation_id, sender_id, sender_role, body, attachments, reply_to)
  values (talk.id, (select auth.uid()), side, btrim(coalesce(p_body, '')), files, p_reply_to)
  returning * into sent;

  title := 'رسالة جديدة من ' || case side
    when 'admin' then 'المشرف الأكاديمي'
    when 'student' then (select p.full_name from public.profiles p where p.id = talk.student_id)
    else (select g.name from public.organizations g where g.id = talk.organization_id) end;
  link := '/messages?c=' || talk.id;
  if side <> 'student' and talk.student_id is not null then
    perform private.notify(talk.student_id, 'message', title, private.message_preview(sent), '/student' || link, 'message:' || sent.id);
  elsif side <> 'provider' and talk.organization_id is not null then
    perform private.notify(private.owner_of(talk.organization_id), 'message', title, private.message_preview(sent),
      '/training-provider' || link, 'message:' || sent.id);
  else
    perform private.notify_admins('message', title, private.message_preview(sent), '/admin' || link, 'message:' || sent.id);
  end if;
  return sent.id;
end $$;

create function public.edit_message(p_message bigint, p_body text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  mine public.messages := private.my_message(p_message);
begin
  if mine.deleted_at is not null then raise exception 'لا يمكن تعديل رسالة محذوفة.'; end if;
  if mine.created_at < now() - interval '15 minutes' then
    raise exception 'انتهت مدة تعديل هذه الرسالة (15 دقيقة من إرسالها).';
  end if;
  if btrim(coalesce(p_body, '')) = '' and mine.attachments = '[]' then raise exception 'لا يمكن أن تكون الرسالة فارغة.'; end if;
  if char_length(btrim(p_body)) > 5000 then raise exception 'الرسالة طويلة جداً (5000 حرف كحد أقصى).'; end if;
  update public.messages set body = btrim(coalesce(p_body, '')), edited_at = now()
  where id = mine.id and body <> btrim(coalesce(p_body, ''));
  perform private.refresh_message_notice(mine.id);
end $$;

create function public.delete_message(p_message bigint) returns void
language plpgsql security definer set search_path = '' as $$
declare
  mine public.messages := private.my_message(p_message);
begin
  if mine.deleted_at is not null then return; end if;
  delete from private.deleted_messages d where d.deleted_at < now() - interval '1 hour';
  insert into private.deleted_messages (message_id, body, attachments, edited_at, pinned_at)
  values (mine.id, mine.body, mine.attachments, mine.edited_at, mine.pinned_at);
  update public.messages set body = '', attachments = '[]', edited_at = null, pinned_at = null, deleted_at = now()
  where id = mine.id;
  perform private.refresh_message_notice(mine.id);
end $$;

create function public.restore_message(p_message bigint) returns void
language plpgsql security definer set search_path = '' as $$
declare
  mine public.messages := private.my_message(p_message);
  kept private.deleted_messages;
begin
  delete from private.deleted_messages d
  where d.message_id = mine.id and d.deleted_at > now() - interval '5 minutes' returning * into kept;
  if not found then raise exception 'انتهت مدة التراجع عن الحذف.'; end if;
  update public.messages
  set body = kept.body, attachments = kept.attachments, edited_at = kept.edited_at, pinned_at = kept.pinned_at, deleted_at = null
  where id = mine.id;
  perform private.refresh_message_notice(mine.id);
end $$;

-- Pins or unpins a message for both sides. Returns true when it is now pinned.
create function public.toggle_message_pin(p_message bigint) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  chosen public.messages;
begin
  select * into chosen from public.messages m where m.id = p_message;
  perform private.my_conversation(chosen.conversation_id);
  -- Read again now that the conversation is locked.
  select * into chosen from public.messages m where m.id = p_message;
  if chosen.deleted_at is not null then raise exception 'الرسالة غير موجودة.'; end if;
  if chosen.pinned_at is null and (select count(*) from public.messages m
    where m.conversation_id = chosen.conversation_id and m.pinned_at is not null) >= 3 then
    raise exception 'يمكن تثبيت 3 رسائل كحد أقصى في المحادثة. ألغِ تثبيت إحداها أولاً.';
  end if;
  update public.messages set pinned_at = case when chosen.pinned_at is null then now() end where id = chosen.id;
  return chosen.pinned_at is null;
end $$;

create function public.mark_conversation_read(p_conversation bigint) returns void
language plpgsql security definer set search_path = '' as $$
declare
  talk public.conversations := private.my_conversation(p_conversation);
begin
  update public.messages set read_at = now()
  where conversation_id = talk.id and sender_role <> private.my_side() and read_at is null;
end $$;

-- ---------------------------------------------------------------- corrections to earlier files

-- A draft may be saved before it is complete.
alter table public.opportunities
  drop constraint opportunities_title_check,
  drop constraint opportunities_specialization_check,
  drop constraint opportunities_seats_check,
  drop constraint opportunities_workshop_specialty,
  add constraint opportunities_complete check (
    status = 'draft' or (btrim(title) <> '' and seats > 0 and private.is_specialty(specialization)
      and (kind <> 'workshop' or 'ورشة هندسية' = any (private.courses_for(specialization)))));

-- The supervisor's new name also shows on the opportunities and on the current students.
create function private.on_supervisor_renamed() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.opportunities set supervisor_name = new.name where supervisor_id = new.id;
  update public.applications set supervisor_name = new.name
  where supervisor_id = new.id and status in ('accepted', 'in_training');
  return null;
end $$;

create trigger field_supervisors_renamed after update of name on public.field_supervisors
  for each row when (old.name <> new.name) execute function private.on_supervisor_renamed();

-- Deleting an organization removes its opportunities with it (the applications keep their copies).
create or replace function private.on_opportunity_deleted() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.organizations where id = old.organization_id)
    and exists (select 1 from public.applications where opportunity_id = old.id and status <> 'withdrawn') then
    raise exception 'لا يمكن حذف فرصة عليها طلبات طلاب.';
  end if;
  return old;
end $$;

-- ---------------------------------------------------------------- files

-- A file sent in a conversation can be opened by both sides, until the message is deleted.
create function private.is_shared_with_me(path text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.messages m
    where m.attachments @> jsonb_build_array(jsonb_build_object('path', path))
      and m.deleted_at is null and private.can_read_conversation(m.conversation_id))
$$;

-- A signed form in use cannot be deleted from the storage.
create function private.is_form_in_use(path text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.applications a where a.form_path = path)
    or exists (select 1 from public.student_forms f where f.file_path = path)
$$;

create policy "tadreeb read files sent to me" on storage.objects for select to authenticated
  using (bucket_id = 'files' and private.is_shared_with_me(name));
drop policy "tadreeb delete own files" on storage.objects;
create policy "tadreeb delete own files" on storage.objects for delete to authenticated
  using (bucket_id in ('images', 'files') and (storage.foldername(name))[1] = (select auth.uid())::text
    and not private.is_form_in_use(name));

-- ---------------------------------------------------------------- who may call what

revoke all on all functions in schema private from public, anon;
grant execute on function private.is_shared_with_me(text), private.is_form_in_use(text) to authenticated;

revoke all on function
  public.apply_to_opportunity(bigint, text), public.withdraw_application(bigint),
  public.decide_application(bigint, boolean, text), public.start_training(bigint), public.end_training(bigint, text),
  public.submit_application_form(bigint, text, text, text), public.return_application_form(bigint, text),
  public.grade_application(bigint, jsonb),
  public.send_external_request(text, jsonb), public.review_external_request(bigint, text, text),
  public.withdraw_external_request(bigint), public.submit_student_form(bigint, text, text, integer, text),
  public.remove_student_form(bigint, text), public.return_student_form(bigint, text),
  public.grade_external_request(bigint, jsonb), public.settle_suggestions(bigint[]),
  public.open_conversation(uuid, bigint), public.send_message(bigint, text, jsonb, bigint),
  public.edit_message(bigint, text), public.delete_message(bigint), public.restore_message(bigint),
  public.toggle_message_pin(bigint), public.mark_conversation_read(bigint)
  from public, anon, authenticated;
grant execute on function
  public.apply_to_opportunity(bigint, text), public.withdraw_application(bigint),
  public.decide_application(bigint, boolean, text), public.start_training(bigint), public.end_training(bigint, text),
  public.submit_application_form(bigint, text, text, text), public.return_application_form(bigint, text),
  public.grade_application(bigint, jsonb),
  public.send_external_request(text, jsonb), public.review_external_request(bigint, text, text),
  public.withdraw_external_request(bigint), public.submit_student_form(bigint, text, text, integer, text),
  public.remove_student_form(bigint, text), public.return_student_form(bigint, text),
  public.grade_external_request(bigint, jsonb), public.settle_suggestions(bigint[]),
  public.open_conversation(uuid, bigint), public.send_message(bigint, text, jsonb, bigint),
  public.edit_message(bigint, text), public.delete_message(bigint), public.restore_message(bigint),
  public.toggle_message_pin(bigint), public.mark_conversation_read(bigint)
  to authenticated;

commit;
