-- =====================================================================
-- WMT Loyalty Club – Supabase schema
-- Run once in Supabase Dashboard → SQL Editor (as the project owner).
-- Safe to re-run: uses IF NOT EXISTS / CREATE OR REPLACE where possible.
-- =====================================================================

-- ---------- Settings & tiers (editable in CMS "Dynamic Config") -------
create table if not exists public.settings (
  id            int primary key default 1 check (id = 1),
  cycle_start   date not null default date_trunc('year', now())::date,
  cycle_end     date not null default (date_trunc('year', now()) + interval '1 year - 1 day')::date,
  sla_hours     int  not null default 24,
  auto_downgrade_on_refund boolean not null default false,
  updated_at    timestamptz not null default now(),
  updated_by    uuid
);
insert into public.settings (id) values (1) on conflict do nothing;

create table if not exists public.tiers (
  code          text primary key,              -- bronze | silver | gold | diamond
  name          text not null,
  sort          int  not null,
  min_spend     numeric(12,2) not null,        -- yearly LP threshold
  discount_pct  int  not null,
  bonus_account numeric(12,2),                 -- null = no bonus account
  discount_code text,                          -- the real checkout code for this tier
  updated_at    timestamptz not null default now()
);
insert into public.tiers (code, name, sort, min_spend, discount_pct, bonus_account, discount_code) values
  ('bronze',  'Bronze',  1,     0, 30, null,   'BRONZE30'),
  ('silver',  'Silver',  2,  3000, 35, 50000,  'SILVER35'),
  ('gold',    'Gold',    3,  6000, 38, 50000,  'GOLD38'),
  ('diamond', 'Diamond', 4, 15000, 40, 100000, 'DIAMOND40')
on conflict (code) do nothing;

-- ---------- People ----------------------------------------------------
create table if not exists public.admins (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  name       text,
  created_at timestamptz not null default now()
);

create table if not exists public.members (
  id          uuid primary key references auth.users(id) on delete cascade,
  email       text not null unique,
  lp          numeric(12,2) not null default 0,     -- LP in the current cycle
  tier        text not null default 'bronze' references public.tiers(code),
  status      text not null default 'active' check (status in ('active','locked')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- Create a member row automatically on first OTP login (any email allowed).
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.members (id, email) values (new.id, lower(new.email))
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Submissions (LP requests) ---------------------------------
create table if not exists public.submissions (
  id           bigint generated always as identity primary key,
  member_id    uuid not null references public.members(id) on delete cascade,
  mt5_id       text not null check (mt5_id ~ '^[0-9]{4,12}$'),
  package_name text,
  paid_amount  numeric(12,2) not null check (paid_amount > 0 and paid_amount < 1000000),
  lp           numeric(12,2) not null,
  status       text not null default 'pending'
               check (status in ('pending','approved','rejected','refunded')),
  source       text not null default 'customer' check (source in ('customer','admin')),
  reason       text,
  checklist    jsonb,
  created_at   timestamptz not null default now(),
  reviewed_at  timestamptz,
  reviewed_by  uuid references auth.users(id)
);
create index if not exists submissions_status_idx on public.submissions(status, created_at);
create index if not exists submissions_mt5_idx on public.submissions(mt5_id);
create index if not exists submissions_member_idx on public.submissions(member_id);

-- LP is always floor(paid_amount) – the customer cannot choose it.
create or replace function public.set_submission_lp() returns trigger
language plpgsql set search_path = public as $$
begin
  new.lp := floor(new.paid_amount);
  if new.source = 'customer' then          -- customers cannot pre-fill review fields or back-date
    new.created_at := now(); new.reviewed_at := null; new.reviewed_by := null; new.checklist := null; new.reason := null;
  end if;
  return new;
end $$;
drop trigger if exists submissions_set_lp on public.submissions;
create trigger submissions_set_lp before insert on public.submissions
  for each row execute function public.set_submission_lp();

-- ---------- Bonus accounts (one per tier per member) ------------------
create table if not exists public.bonus_claims (
  member_id  uuid not null references public.members(id) on delete cascade,
  tier       text not null references public.tiers(code),
  mt5_id     text,
  note       text,
  claimed_at timestamptz not null default now(),
  recorded_by uuid references auth.users(id),
  primary key (member_id, tier)               -- blocks double bonus per tier
);

-- ---------- Audit log -------------------------------------------------
create table if not exists public.audit_log (
  id         bigint generated always as identity primary key,
  actor      uuid,
  action     text not null,
  detail     jsonb,
  created_at timestamptz not null default now()
);

-- ---------- Helpers ---------------------------------------------------
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

create or replace function public.tier_for(p_lp numeric) returns text
language sql stable set search_path = public as $$
  select code from public.tiers where min_spend <= p_lp order by min_spend desc limit 1;
$$;

-- Recalculate a member's LP from approved submissions inside the cycle,
-- then update the tier. Upgrades are immediate; downgrades only if the
-- setting auto_downgrade_on_refund is on.
create or replace function public.recalc_member(p_member uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  s public.settings; v_lp numeric; v_new text; v_old text; v_new_sort int; v_old_sort int;
begin
  select * into s from public.settings where id = 1;
  select coalesce(sum(lp), 0) into v_lp from public.submissions
   where member_id = p_member and status = 'approved'
     and created_at::date between s.cycle_start and s.cycle_end;
  select tier into v_old from public.members where id = p_member;
  v_new := public.tier_for(v_lp);
  select sort into v_new_sort from public.tiers where code = v_new;
  select sort into v_old_sort from public.tiers where code = v_old;
  if v_new_sort < v_old_sort and not s.auto_downgrade_on_refund then
    v_new := v_old;   -- keep the tier, only LP changes
  end if;
  update public.members set lp = v_lp, tier = v_new, updated_at = now() where id = p_member;
end $$;

-- ---------- Admin actions (RPC) ---------------------------------------
create or replace function public.approve_submission(p_id bigint, p_checklist jsonb default null)
returns void language plpgsql security definer set search_path = public as $$
declare v_member uuid;
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  update public.submissions
     set status = 'approved', reviewed_at = now(), reviewed_by = auth.uid(), checklist = p_checklist
   where id = p_id and status = 'pending'
   returning member_id into v_member;
  if v_member is null then raise exception 'submission not pending'; end if;
  perform public.recalc_member(v_member);
  insert into public.audit_log(actor, action, detail) values (auth.uid(), 'approve', jsonb_build_object('submission', p_id));
end $$;

create or replace function public.reject_submission(p_id bigint, p_reason text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  update public.submissions
     set status = 'rejected', reason = p_reason, reviewed_at = now(), reviewed_by = auth.uid()
   where id = p_id and status = 'pending';
  if not found then raise exception 'submission not pending'; end if;
  insert into public.audit_log(actor, action, detail) values (auth.uid(), 'reject', jsonb_build_object('submission', p_id, 'reason', p_reason));
end $$;

create or replace function public.refund_submission(p_id bigint, p_reason text default 'refund')
returns void language plpgsql security definer set search_path = public as $$
declare v_member uuid;
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  update public.submissions
     set status = 'refunded', reason = p_reason, reviewed_at = now(), reviewed_by = auth.uid()
   where id = p_id and status = 'approved'
   returning member_id into v_member;
  if v_member is null then raise exception 'submission not approved'; end if;
  perform public.recalc_member(v_member);
  insert into public.audit_log(actor, action, detail) values (auth.uid(), 'refund', jsonb_build_object('submission', p_id, 'reason', p_reason));
end $$;

create or replace function public.admin_credit(p_email text, p_mt5 text, p_package text, p_amount numeric, p_reason text)
returns void language plpgsql security definer set search_path = public as $$
declare v_member uuid;
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  if coalesce(trim(p_reason), '') = '' then raise exception 'reason required'; end if;
  select id into v_member from public.members where email = lower(trim(p_email));
  if v_member is null then raise exception 'member not found – the customer must log in once first'; end if;
  insert into public.submissions(member_id, mt5_id, package_name, paid_amount, lp, status, source, reason, reviewed_at, reviewed_by)
  values (v_member, p_mt5, p_package, p_amount, 0, 'approved', 'admin', p_reason, now(), auth.uid());
  perform public.recalc_member(v_member);
  insert into public.audit_log(actor, action, detail) values (auth.uid(), 'credit', jsonb_build_object('email', p_email, 'amount', p_amount, 'reason', p_reason));
end $$;

create or replace function public.record_bonus(p_member uuid, p_tier text, p_mt5 text, p_note text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  insert into public.bonus_claims(member_id, tier, mt5_id, note, recorded_by)
  values (p_member, p_tier, p_mt5, p_note, auth.uid());   -- PK blocks duplicates
  insert into public.audit_log(actor, action, detail) values (auth.uid(), 'bonus', jsonb_build_object('member', p_member, 'tier', p_tier));
end $$;

create or replace function public.set_member_status(p_member uuid, p_status text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  update public.members set status = p_status, updated_at = now() where id = p_member;
end $$;

-- Start a new cycle (run on 1 January): moves the cycle dates forward and
-- resets everybody's LP/tier. History stays in submissions.
create or replace function public.annual_reset(p_start date, p_end date)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  update public.settings set cycle_start = p_start, cycle_end = p_end, updated_at = now(), updated_by = auth.uid() where id = 1;
  update public.members set lp = 0, tier = 'bronze', updated_at = now() where true;
  delete from public.bonus_claims where true;   -- bonus can be earned again in the new cycle
  insert into public.audit_log(actor, action, detail) values (auth.uid(), 'annual_reset', jsonb_build_object('start', p_start, 'end', p_end));
end $$;

-- ---------- Row Level Security ---------------------------------------
alter table public.settings     enable row level security;
alter table public.tiers        enable row level security;
alter table public.admins       enable row level security;
alter table public.members      enable row level security;
alter table public.submissions  enable row level security;
alter table public.bonus_claims enable row level security;
alter table public.audit_log    enable row level security;

drop policy if exists "read settings" on public.settings;
create policy "read settings" on public.settings for select using (true);
drop policy if exists "admin update settings" on public.settings;
create policy "admin update settings" on public.settings for update using (public.is_admin());

drop policy if exists "read tiers" on public.tiers;
create policy "read tiers" on public.tiers for select using (true);
drop policy if exists "admin write tiers" on public.tiers;
create policy "admin write tiers" on public.tiers for update using (public.is_admin());

drop policy if exists "admin read admins" on public.admins;
create policy "admin read admins" on public.admins for select using (user_id = auth.uid() or public.is_admin());

drop policy if exists "member reads self" on public.members;
create policy "member reads self" on public.members for select using (id = auth.uid() or public.is_admin());

drop policy if exists "member reads own submissions" on public.submissions;
create policy "member reads own submissions" on public.submissions for select using (member_id = auth.uid() or public.is_admin());
drop policy if exists "member creates pending submission" on public.submissions;
create policy "member creates pending submission" on public.submissions for insert
  with check (member_id = auth.uid() and status = 'pending' and source = 'customer'
              and exists (select 1 from public.members m where m.id = auth.uid() and m.status = 'active'));

drop policy if exists "read own bonus" on public.bonus_claims;
create policy "read own bonus" on public.bonus_claims for select using (member_id = auth.uid() or public.is_admin());

drop policy if exists "admin read audit" on public.audit_log;
create policy "admin read audit" on public.audit_log for select using (public.is_admin());

-- Limit spam: max 10 pending requests per member.
create or replace function public.limit_pending() returns trigger
language plpgsql set search_path = public as $$
begin
  if (select count(*) from public.submissions where member_id = new.member_id and status = 'pending') >= 10 then
    raise exception 'too many pending requests';
  end if;
  return new;
end $$;
drop trigger if exists submissions_limit_pending on public.submissions;
create trigger submissions_limit_pending before insert on public.submissions
  for each row when (new.source = 'customer') execute function public.limit_pending();

-- Internal helpers are not callable through the public API.
revoke execute on function public.recalc_member(uuid) from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.set_submission_lp() from public, anon, authenticated;
revoke execute on function public.limit_pending() from public, anon, authenticated;
-- Admin RPCs: signed-in users only (each also checks is_admin()).
revoke execute on function public.approve_submission(bigint, jsonb) from public, anon;
revoke execute on function public.reject_submission(bigint, text) from public, anon;
revoke execute on function public.refund_submission(bigint, text) from public, anon;
revoke execute on function public.admin_credit(text, text, text, numeric, text) from public, anon;
revoke execute on function public.record_bonus(uuid, text, text, text) from public, anon;
revoke execute on function public.set_member_status(uuid, text) from public, anon;
revoke execute on function public.annual_reset(date, date) from public, anon;
grant execute on function public.approve_submission(bigint, jsonb), public.reject_submission(bigint, text), public.refund_submission(bigint, text),
  public.admin_credit(text, text, text, numeric, text), public.record_bonus(uuid, text, text, text), public.set_member_status(uuid, text),
  public.annual_reset(date, date) to authenticated;
grant execute on function public.is_admin() to anon, authenticated;

-- =====================================================================
-- After running: make yourself an admin (log in once on the site first):
--   insert into public.admins (user_id, name)
--   select id, 'Admin name' from auth.users where email = 'you@company.com';
-- =====================================================================
