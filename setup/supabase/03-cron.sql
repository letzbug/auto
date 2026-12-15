-- Optional. Enable Cron (pg_cron), pg_net, Vault first. Add these secrets in Vault:
-- edp_watch_url = https://PROJECT.supabase.co/functions/v1/edp-watch
-- edp_watch_secret = the same long random value as EDP_WATCH_SECRET on the function
-- Deploy the function with JWT verification disabled only for this one route.
-- The function checks X-EDP-Secret and refuses missing credentials.
select cron.schedule('edp-car-search','17 * * * *',$job$
 select net.http_post(
  url:=(select decrypted_secret from vault.decrypted_secrets where name='edp_watch_url'),
  headers:=jsonb_build_object('Content-Type','application/json','X-EDP-Secret',
    (select decrypted_secret from vault.decrypted_secrets where name='edp_watch_secret')),
  body:='{}'::jsonb,timeout_milliseconds:=110000
 );
$job$);
-- To stop the schedule, run: select cron.unschedule('edp-car-search');
