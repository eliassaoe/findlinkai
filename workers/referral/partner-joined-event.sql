-- Owner, 8 Dec 2026: every new affiliate partner gets PostHog workflow 31 (J+2, J+7 help emails).
-- This trigger captures `affiliate_partner_joined` to PostHog (public project key) when a referral_partners row is
-- created; distinct_id = the partner's linkfinderai_users.token (what the app identifies with). Internal domains skipped.
-- Applied 8 Dec 2026 12:43 Paris with the Supabase MCP (apply_migration), never `supabase db push`.
create or replace function public.capture_affiliate_partner_joined() returns trigger
language plpgsql security definer set search_path = public, net as $$
declare em text;
begin
  select email into em from linkfinderai_users where token = new.user_id limit 1;
  if em is null or em ilike '%@linkfinderai.com' or em ilike '%@linkfinderaiapp.com' then return new; end if;
  perform net.http_post(
    url := 'https://us.i.posthog.com/capture/',
    headers := '{"Content-Type":"application/json"}'::jsonb,
    body := jsonb_build_object('api_key','phc_HqgzMyWAMtzH7K5j9CLw0dijB0I9W1VjPkkyzg9KOFG','event','affiliate_partner_joined',
      'distinct_id', new.user_id, 'properties', jsonb_build_object('code', new.code, 'source','supabase', '$set', jsonb_build_object('email', em))));
  return new;
end $$;
drop trigger if exists referral_partner_joined_trg on public.referral_partners;
create trigger referral_partner_joined_trg after insert on public.referral_partners
  for each row execute function public.capture_affiliate_partner_joined();
