create table public.promotion_settings (
 id text primary key,
 enabled boolean not null default false,
 updated_at timestamptz not null default now(),
 updated_by uuid references auth.users(id) on delete set null
);
alter table public.promotion_settings enable row level security;
revoke all on table public.promotion_settings from public, anon, authenticated, service_role;
grant select, update on table public.promotion_settings to service_role;
insert into public.promotion_settings (id,enabled) values ('monday-bbq-beast',false);
