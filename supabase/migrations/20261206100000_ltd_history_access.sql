-- Lifetime-deal holders (Dodo LTD, InfoStack LFIS-, AppSumo LFAS-) get the History page.
-- History is gated by n8n's "issub" webhook, which answers true as soon as plan_type is not null
-- (checked 6 Dec 2026: plan_type 0 -> issub true, plan 0; the app maps no plan to 0, so no plan card,
-- no annual banner). One-time buyers have no subscription and no plan_type, so they were locked out.
-- Rule: any LTD grant sets plan_type = 0 when the user has no plan of their own; losing every LTD
-- (refund, revoke) with no subscription puts plan_type back to null.
create or replace function public.ltd_history_access()
returns trigger language plpgsql set search_path = public as $$
begin
  if (coalesce(new.ltd_monthly_credits, 0) > 0 or coalesce(new.appsumo_yearly_credits, 0) > 0) then
    if new.plan_type is null and new.subscription_id is null then
      new.plan_type := 0;
    end if;
  elsif tg_op = 'UPDATE'
        and (coalesce(old.ltd_monthly_credits, 0) > 0 or coalesce(old.appsumo_yearly_credits, 0) > 0)
        and new.subscription_id is null and new.plan_type = 0 then
    new.plan_type := null;
  end if;
  return new;
end; $$;

drop trigger if exists ltd_history_access on public.linkfinderai_users;
create trigger ltd_history_access
  before insert or update of ltd_monthly_credits, appsumo_yearly_credits, plan_type, subscription_id
  on public.linkfinderai_users
  for each row execute function public.ltd_history_access();
