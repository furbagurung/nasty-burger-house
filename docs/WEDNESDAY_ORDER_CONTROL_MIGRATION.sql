-- Preserve existing Wednesday eligibility; banner must still be enabled.
insert into public.promotion_settings(id,enabled) values ('wednesday-peri-beast',true) on conflict (id) do nothing;
