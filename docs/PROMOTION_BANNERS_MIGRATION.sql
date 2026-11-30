-- Apply only as an approved release migration. Existing promotion_settings is untouched.
create table public.promotion_banners (
 day text primary key check (day in ('Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday')),
 headline text not null check (char_length(headline) between 1 and 32),
 accent text not null check (char_length(accent) between 1 and 20),
 price_cents integer not null check (price_cents between 0 and 100000),
 image_key text check (image_key is null or image_key ~ '^[a-f0-9-]{36}\.webp$'),
 enabled boolean not null default false,
 updated_at timestamptz not null default now(),
 updated_by uuid references auth.users(id) on delete set null,
 check (day not in ('Monday','Wednesday') or price_cents = 1899),
 check (day = 'Monday' or not enabled or (image_key is not null and price_cents > 0))
);
alter table public.promotion_banners enable row level security;
revoke all on public.promotion_banners from public, anon, authenticated, service_role;
grant select, update on public.promotion_banners to service_role;
insert into public.promotion_banners(day,headline,accent,price_cents,enabled) values
('Monday','BBQ Beast','Combo',1899,true),
('Tuesday','Tuesday','Special',0,false),
('Wednesday','Peri Beast','Combo',1899,false),
('Thursday','Thursday','Special',0,false),
('Friday','Friday','Special',0,false),
('Saturday','Saturday','Special',0,false),
('Sunday','Sunday','Special',0,false);
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('promotion-artwork','promotion-artwork',false,3000000,array['image/webp']);
