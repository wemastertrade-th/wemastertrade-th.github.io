-- 2026-12-31: customers submit only MT5 ID + package; admin enters the paid amount when approving.
-- (Already applied to project lmcrvavktmivjxuxbtgw as migration "admin_enters_amount".)
alter table public.submissions alter column paid_amount drop not null;
alter table public.submissions drop constraint submissions_paid_amount_check;
alter table public.submissions add constraint submissions_paid_amount_check
  check (paid_amount is null or (paid_amount > 0 and paid_amount < 1000000));

create or replace function public.set_submission_lp()
 returns trigger language plpgsql set search_path to 'public' as $$
begin
  if new.source = 'customer' then
    new.paid_amount := null;
    new.lp := 0;
    new.created_at := now(); new.reviewed_at := null; new.reviewed_by := null; new.checklist := null; new.reason := null;
  else
    new.lp := floor(coalesce(new.paid_amount, 0));
  end if;
  return new;
end $$;

drop function if exists public.approve_submission(bigint, jsonb);
create or replace function public.approve_submission(p_id bigint, p_checklist jsonb default null, p_amount numeric default null)
 returns void language plpgsql security definer set search_path to 'public' as $$
declare v_member uuid; v_amount numeric;
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  select coalesce(p_amount, paid_amount) into v_amount from public.submissions where id = p_id and status = 'pending';
  if not found then raise exception 'submission not pending'; end if;
  if v_amount is null or v_amount <= 0 or v_amount >= 1000000 then raise exception 'amount required'; end if;
  update public.submissions
     set status = 'approved', paid_amount = v_amount, lp = floor(v_amount),
         reviewed_at = now(), reviewed_by = auth.uid(), checklist = p_checklist
   where id = p_id and status = 'pending'
   returning member_id into v_member;
  perform public.recalc_member(v_member);
  insert into public.audit_log(actor, action, detail) values (auth.uid(), 'approve', jsonb_build_object('submission', p_id, 'amount', v_amount));
end $$;
revoke all on function public.approve_submission(bigint, jsonb, numeric) from public, anon;
grant execute on function public.approve_submission(bigint, jsonb, numeric) to authenticated;
