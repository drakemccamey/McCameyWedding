-- New Supabase projects do not auto-grant table privileges to service_role.
-- The website server uses the secret key (service_role) for RSVP/gift/song routes.
grant usage on schema public to service_role;
grant all privileges on all tables in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;
alter default privileges in schema public grant all privileges on tables to service_role;
alter default privileges in schema public grant all privileges on sequences to service_role;
