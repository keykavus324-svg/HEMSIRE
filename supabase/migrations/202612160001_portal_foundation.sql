-- Fırat SBF Academic Quality Portal foundation. Apply only to the approved portal project.
create extension if not exists pgcrypto;

create or replace function public.enforce_firat_academic_email() returns trigger
language plpgsql security definer set search_path=public
as $$
begin
  if new.email is null or lower(new.email) not like '%@firat.edu.tr' then
    raise exception 'Only @firat.edu.tr accounts are permitted in this academic portal';
  end if;
  return new;
end;
$$;
drop trigger if exists enforce_firat_academic_email on auth.users;
create trigger enforce_firat_academic_email before insert or update of email on auth.users
for each row execute function public.enforce_firat_academic_email();

create table if not exists public.portal_records (
  id uuid primary key default gen_random_uuid(),
  module text not null check (module in ('assessment','lab','advising','pdk','internship','documents')),
  title text not null,
  details text not null default '',
  status text not null default 'Taslak',
  abd_id text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_by uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.abd_memberships (
  user_id uuid not null references auth.users(id) on delete cascade,
  abd_id text not null,
  storage_folder text not null,
  role text not null default 'academic' check (role in ('academic','commission','administrator')),
  created_at timestamptz not null default now(),
  primary key(user_id,abd_id),
  unique(user_id,storage_folder)
);
alter table public.abd_memberships enable row level security;
revoke all on public.abd_memberships from anon, authenticated;
grant select on public.abd_memberships to authenticated;
drop policy if exists read_own_abd_memberships on public.abd_memberships;
create policy read_own_abd_memberships on public.abd_memberships for select to authenticated using (user_id=auth.uid());
create or replace function public.can_access_abd(target_abd text) returns boolean
language sql stable security definer set search_path=public
as $$ select exists(select 1 from public.abd_memberships m where m.user_id=auth.uid() and m.abd_id=target_abd) $$;
revoke all on function public.can_access_abd(text) from public;
grant execute on function public.can_access_abd(text) to authenticated;
create table if not exists public.faculty_roles (
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('pdk','administrator','quality_commission')),
  created_at timestamptz not null default now(),
  primary key(user_id,role)
);
alter table public.faculty_roles enable row level security;
revoke all on public.faculty_roles from anon,authenticated;
grant select on public.faculty_roles to authenticated;
drop policy if exists read_own_faculty_roles on public.faculty_roles;
create policy read_own_faculty_roles on public.faculty_roles for select to authenticated using (user_id=auth.uid());
create or replace function public.has_faculty_role(required_role text) returns boolean
language sql stable security definer set search_path=public
as $$ select exists(select 1 from public.faculty_roles r where r.user_id=auth.uid() and r.role in (required_role,'administrator')) $$;
revoke all on function public.has_faculty_role(text) from public;
grant execute on function public.has_faculty_role(text) to authenticated;

create index if not exists portal_records_abd_module_idx on public.portal_records(abd_id,module,created_at desc);
alter table public.portal_records enable row level security;
revoke all on public.portal_records from anon;
grant select,insert,update,delete on public.portal_records to authenticated;
drop policy if exists faculty_domain_records on public.portal_records;
create policy faculty_domain_records on public.portal_records for all to authenticated
using (lower(coalesce(auth.jwt()->>'email','')) like '%@firat.edu.tr' and public.can_access_abd(abd_id))
with check (lower(coalesce(auth.jwt()->>'email','')) like '%@firat.edu.tr' and public.can_access_abd(abd_id) and created_by=auth.uid());

-- Student requests are intentionally separate from the academic workspace. The public form can
-- only append two whitelisted request categories; it can never read or update student submissions.
create table if not exists public.student_requests (
  id uuid primary key default gen_random_uuid(),
  request_type text not null check (request_type in ('PDK randevu','Lab/Saha eksikliği')),
  payload jsonb not null check (jsonb_typeof(payload)='object' and nullif(trim(payload->>'name'),'') is not null and nullif(trim(payload->>'student_no'),'') is not null and nullif(trim(payload->>'details'),'') is not null and length(payload->>'name')<=160 and length(payload->>'student_no')<=32 and length(payload->>'details')<=3000),
  status text not null default 'Alındı' check (status in ('Alındı','İnceleniyor','Sonuçlandı')),
  created_at timestamptz not null default now()
);
alter table public.student_requests enable row level security;
revoke all on public.student_requests from anon, authenticated;
grant insert on public.student_requests to anon, authenticated;
grant select,update on public.student_requests to authenticated;
drop policy if exists student_request_submit on public.student_requests;
create policy student_request_submit on public.student_requests for insert to anon, authenticated
with check (request_type in ('PDK randevu','Lab/Saha eksikliği') and jsonb_typeof(payload)='object');
drop policy if exists faculty_manage_student_requests on public.student_requests;
create policy faculty_manage_student_requests on public.student_requests for select to authenticated
using (lower(coalesce(auth.jwt()->>'email','')) like '%@firat.edu.tr' and public.has_faculty_role('pdk'));
create policy faculty_update_student_requests on public.student_requests for update to authenticated
using (lower(coalesce(auth.jwt()->>'email','')) like '%@firat.edu.tr' and public.has_faculty_role('pdk'))
with check (lower(coalesce(auth.jwt()->>'email','')) like '%@firat.edu.tr' and public.has_faculty_role('pdk'));

-- Sensitive notes remain ciphertext-only. Never store PINs or plaintext session notes here.
create table if not exists public.vault_notes (
  id uuid primary key default gen_random_uuid(),
  abd_id text not null,
  note_type text not null check (note_type in ('exam','pdk')),
  ciphertext text not null,
  iv text not null,
  kdf_salt text not null,
  algorithm text not null default 'AES-GCM-256',
  created_by uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.vault_notes enable row level security;
revoke all on public.vault_notes from anon;
grant select,insert,delete on public.vault_notes to authenticated;
drop policy if exists faculty_vault_ciphertext on public.vault_notes;
create policy faculty_vault_ciphertext on public.vault_notes for all to authenticated
using (lower(coalesce(auth.jwt()->>'email','')) like '%@firat.edu.tr' and ((note_type='pdk' and public.has_faculty_role('pdk')) or (note_type='exam' and public.can_access_abd(abd_id))))
with check (lower(coalesce(auth.jwt()->>'email','')) like '%@firat.edu.tr' and ((note_type='pdk' and public.has_faculty_role('pdk')) or (note_type='exam' and public.can_access_abd(abd_id))) and created_by=auth.uid());

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('abd-dokumanlar','abd-dokumanlar',false,52428800,array['application/pdf','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','text/csv'])
on conflict(id) do update set public=false;
drop policy if exists abd_documents_read on storage.objects;
drop policy if exists abd_documents_write on storage.objects;
drop policy if exists abd_documents_delete on storage.objects;
create policy abd_documents_read on storage.objects for select to authenticated
using (bucket_id='abd-dokumanlar' and lower(coalesce(auth.jwt()->>'email','')) like '%@firat.edu.tr' and exists(select 1 from public.abd_memberships m where m.user_id=auth.uid() and m.storage_folder=(storage.foldername(name))[1]));
create policy abd_documents_write on storage.objects for insert to authenticated
with check (bucket_id='abd-dokumanlar' and lower(coalesce(auth.jwt()->>'email','')) like '%@firat.edu.tr' and exists(select 1 from public.abd_memberships m where m.user_id=auth.uid() and m.storage_folder=(storage.foldername(name))[1]));
create policy abd_documents_delete on storage.objects for delete to authenticated
using (bucket_id='abd-dokumanlar' and lower(coalesce(auth.jwt()->>'email','')) like '%@firat.edu.tr' and exists(select 1 from public.abd_memberships m where m.user_id=auth.uid() and m.storage_folder=(storage.foldername(name))[1]));
