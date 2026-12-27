-- The same organization suggested under several names: the supervisor merges them into one, and the other
-- names are remembered, so a later suggestion under one of them is counted with the right organization.
-- Run in the SQL Editor after 04_training.sql (running it again is safe).
begin;

alter table public.suggested_organizations add column if not exists aliases text[] not null default '{}';
-- Not writable by the organization itself: updates on this table are granted column by column.
alter table public.organizations add column if not exists aliases text[] not null default '{}';

-- What is merged: the suggested organization p_from, or (when p_from is null) a name still waiting in the
-- students' proposals with its details. Into: a suggested organization, or one registered in the portal.
create or replace function public.merge_suggestion(
  p_name text, p_from bigint, p_into bigint, p_organization bigint,
  p_offers text[], p_specializations text[], p_phone text, p_contact text, p_requests bigint[]
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  source public.suggested_organizations;
  target public.suggested_organizations;
  names text[] := array[btrim(coalesce(p_name, ''))];
begin
  if not private.is_admin() then raise exception 'هذه الصلاحية للمشرف فقط.' using errcode = '42501'; end if;
  if (p_into is null) = (p_organization is null) or p_from is not distinct from p_into and p_from is not null then
    raise exception 'اختر الجهة التي تريد الدمج معها.';
  end if;

  if p_from is not null then
    delete from public.suggested_organizations where id = p_from returning * into source;
    if not found then raise exception 'الجهة غير موجودة. حدّث الصفحة وحاول مرة أخرى.'; end if;
    names := array[source.name] || source.aliases;
  else
    if names[1] = '' then raise exception 'اسم الجهة مطلوب.'; end if;
    source.offers := coalesce(p_offers, '{}');
    source.specializations := coalesce(p_specializations, '{}');
    source.phone := coalesce(p_phone, '');
    source.contact_person := coalesce(p_contact, '');
  end if;

  if p_into is not null then
    select * into target from public.suggested_organizations where id = p_into for update;
    if not found then raise exception 'الجهة غير موجودة. حدّث الصفحة وحاول مرة أخرى.'; end if;
    update public.suggested_organizations set
      aliases = target.aliases || array(select n from unnest(names) n where n <> all (target.aliases) and n <> target.name),
      offers = target.offers || array(select o from unnest(source.offers) o where o <> all (target.offers)),
      -- An empty list means every specialty.
      specializations = case
        when cardinality(target.specializations) = 0 or p_from is not null and cardinality(source.specializations) = 0 then '{}'
        else target.specializations
          || array(select s from unnest(source.specializations) s where s <> all (target.specializations)) end,
      phone = coalesce(nullif(target.phone, ''), source.phone),
      contact_person = coalesce(nullif(target.contact_person, ''), source.contact_person)
    where id = p_into;
  else
    update public.organizations o
    set aliases = o.aliases || array(select n from unnest(names) n where n <> all (o.aliases))
    where o.id = p_organization and o.status = 'approved';
    if not found then raise exception 'الجهة غير موجودة أو غير معتمدة.'; end if;
  end if;

  update public.external_requests set suggestion_settled = true where id = any (p_requests);
end $$;

revoke all on function public.merge_suggestion(text, bigint, bigint, bigint, text[], text[], text, text, bigint[])
  from public, anon;
grant execute on function public.merge_suggestion(text, bigint, bigint, bigint, text[], text[], text, text, bigint[])
  to authenticated;

commit;
