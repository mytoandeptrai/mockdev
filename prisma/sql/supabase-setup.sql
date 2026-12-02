-- Supabase-specific setup that Prisma cannot express. Idempotent: run with `pnpm db:setup` after `pnpm db:push`.

-- 1. Tables live in the exposed `public` schema. The app only reaches them through Prisma (server side), so
--    lock the Data API out: RLS on, no policies.
alter table public.profiles enable row level security;
alter table public.questions enable row level security;
alter table public.resumes enable row level security;
alter table public.interview_sessions enable row level security;
alter table public.interview_messages enable row level security;
alter table public.saved_questions enable row level security;

-- 2. Mirror every new auth user into `profiles`.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, "fullName")
  values (new.id, new.email, new.raw_user_meta_data ->> 'full_name')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 3. Copy the profile role into the JWT (`app_metadata.role`) so the proxy can guard /admin without a DB call.
create or replace function public.sync_profile_role()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update auth.users
  set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || jsonb_build_object('role', new.role::text)
  where id = new.id;
  return new;
end;
$$;

drop trigger if exists on_profile_role_changed on public.profiles;
create trigger on_profile_role_changed
  after insert or update of role on public.profiles
  for each row execute function public.sync_profile_role();

-- 4. CV bucket: private, PDF only, each user confined to the `<user id>/` folder.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('cv-uploads', 'cv-uploads', false, 10485760, array['application/pdf'])
on conflict (id) do nothing;

-- Checked against the profile, not the JWT, so a blocked account loses its CV folder at once.
create or replace function public.is_active_account()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and "blockedAt" is not null
  );
$$;

drop policy if exists "cv owners can upload" on storage.objects;
create policy "cv owners can upload" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'cv-uploads' and (storage.foldername(name))[1] = (select auth.uid())::text and (select public.is_active_account()));

drop policy if exists "cv owners can read" on storage.objects;
create policy "cv owners can read" on storage.objects
  for select to authenticated
  using (bucket_id = 'cv-uploads' and (storage.foldername(name))[1] = (select auth.uid())::text and (select public.is_active_account()));

drop policy if exists "cv owners can delete" on storage.objects;
create policy "cv owners can delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'cv-uploads' and (storage.foldername(name))[1] = (select auth.uid())::text and (select public.is_active_account()));

-- Admins remove the CVs of an account they delete. Checked against the profile, not the JWT, so a demoted or
-- blocked admin loses access at once.
create or replace function public.is_active_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'ADMIN' and "blockedAt" is null
  );
$$;
drop policy if exists "admins can read cv" on storage.objects;
create policy "admins can read cv" on storage.objects
  for select to authenticated
  using (bucket_id = 'cv-uploads' and (select public.is_active_admin()));

drop policy if exists "admins can delete cv" on storage.objects;
create policy "admins can delete cv" on storage.objects
  for delete to authenticated
  using (bucket_id = 'cv-uploads' and (select public.is_active_admin()));

-- Billing tables: server-side access through Prisma only.
alter table public.plans enable row level security;
alter table public.subscriptions enable row level security;
alter table public.payment_orders enable row level security;
alter table public.usage_events enable row level security;
alter table public.app_settings enable row level security;
alter table public.ai_providers enable row level security;

-- PayOS order codes: start above the range a test channel may already have used.
select setval(pg_get_serial_sequence('public.payment_orders', 'orderCode'), 100000)
where not exists (select 1 from public.payment_orders);
alter table public.ai_calls enable row level security;
