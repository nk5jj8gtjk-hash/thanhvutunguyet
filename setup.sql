-- Run once in a NEW Supabase project's SQL Editor, as the project owner.
-- Create an Auth user in the dashboard, then grant admin access separately as documented.
begin;
create table public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.admin_users enable row level security;
create policy "Read own admin membership" on public.admin_users for select to authenticated using (user_id = (select auth.uid()));
revoke all on public.admin_users from anon, authenticated;
grant select on public.admin_users to authenticated;

create function public.sanctuary_is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.admin_users where user_id = (select auth.uid())); $$;
revoke all on function public.sanctuary_is_admin() from public;
grant execute on function public.sanctuary_is_admin() to authenticated;

create table public.characters (
 id uuid primary key default gen_random_uuid(),
 name text not null check (char_length(name) between 1 and 100),
 tags text not null check (char_length(tags) between 1 and 240),
 story text not null check (char_length(story) between 1 and 20000),
 image_url text not null default '' check (image_url = '' or (image_url like 'https://%' and char_length(image_url) <= 1000)),
 role_url text not null check (role_url like 'https://%' and char_length(role_url) <= 1000),
 created_at timestamptz not null default now()
);
create table public.site_settings (
 id int primary key check (id=1),
 title text not null check (char_length(title) between 1 and 100),
 subtitle text not null default '' check (char_length(subtitle)<=300),
 background_url text not null default '' check (background_url = '' or (background_url like 'https://%' and char_length(background_url)<=1000)),
 logo_url text not null default '' check (logo_url = '' or (logo_url like 'https://%' and char_length(logo_url)<=1000)),
 accent text not null default '#aa8aff' check (accent ~ '^#[0-9A-Fa-f]{6}$')
);
insert into public.site_settings(id,title,subtitle) values(1,'Thánh Vực Tử Nguyệt','Nơi những câu chuyện thức giấc dưới ánh trăng tím.');

create table public.theme_orders (
 id uuid primary key default gen_random_uuid(),
 nickname text not null check (char_length(nickname) between 1 and 80),
 contact text not null check (char_length(contact) between 1 and 160),
 package text not null check (package in ('Basic','Advanced','Premium')),
 device text not null check (device in ('Android','iOS','Android & iOS','Máy tính')),
 concept text not null check (char_length(concept) between 1 and 180),
 details text not null check (char_length(details) between 1 and 2500),
 reference_url text not null default '' check (reference_url = '' or (reference_url like 'https://%' and char_length(reference_url)<=1000)),
 status text not null default 'Mới' check (status in ('Mới','Đang làm','Hoàn tất','Đã hủy')),
 created_at timestamptz not null default now()
);
create table public.feedback (
 id uuid primary key default gen_random_uuid(),
 nickname text not null check (char_length(nickname) between 1 and 80),
 rating int not null check (rating between 1 and 5),
 body text not null check (char_length(body) between 1 and 1500),
 image_url text not null default '' check (image_url = '' or (image_url like 'https://%' and char_length(image_url)<=1000)),
 reply text not null default '' check (char_length(reply)<=1500),
 approved boolean not null default false,
 created_at timestamptz not null default now()
);
alter table public.characters enable row level security;
alter table public.site_settings enable row level security;
alter table public.theme_orders enable row level security;
alter table public.feedback enable row level security;

revoke all on public.characters, public.site_settings, public.theme_orders, public.feedback from anon, authenticated;
grant select on public.characters,public.site_settings,public.feedback to anon,authenticated;
grant insert,update,delete on public.characters to authenticated;
grant update(title,subtitle,background_url,logo_url,accent) on public.site_settings to authenticated;
grant insert(nickname,contact,package,device,concept,details,reference_url) on public.theme_orders to anon,authenticated;
grant select,delete on public.theme_orders to authenticated;
grant update(status) on public.theme_orders to authenticated;
grant insert(nickname,rating,body,image_url) on public.feedback to anon,authenticated;
grant update(approved,reply),delete on public.feedback to authenticated;

create policy "Public characters" on public.characters for select to anon,authenticated using(true);
create policy "Admin manage characters" on public.characters for all to authenticated using ((select public.sanctuary_is_admin())) with check ((select public.sanctuary_is_admin()));
create policy "Public site settings" on public.site_settings for select to anon,authenticated using(true);
create policy "Admin update settings" on public.site_settings for update to authenticated using ((select public.sanctuary_is_admin())) with check ((select public.sanctuary_is_admin()));

create policy "Submit theme order" on public.theme_orders for insert to anon,authenticated with check(status='Mới');
create policy "Admin read orders" on public.theme_orders for select to authenticated using ((select public.sanctuary_is_admin()));
create policy "Admin update orders" on public.theme_orders for update to authenticated using ((select public.sanctuary_is_admin())) with check ((select public.sanctuary_is_admin()));
create policy "Admin delete orders" on public.theme_orders for delete to authenticated using ((select public.sanctuary_is_admin()));

create policy "Submit feedback" on public.feedback for insert to anon,authenticated with check(approved=false and reply='');
create policy "Public approved feedback" on public.feedback for select to anon,authenticated using(approved=true);
create policy "Admin read all feedback" on public.feedback for select to authenticated using ((select public.sanctuary_is_admin()));
create policy "Admin update feedback" on public.feedback for update to authenticated using ((select public.sanctuary_is_admin())) with check ((select public.sanctuary_is_admin()));
create policy "Admin delete feedback" on public.feedback for delete to authenticated using ((select public.sanctuary_is_admin()));
commit;
-- After creating an admin user via Authentication > Users, run separately:
-- insert into public.admin_users(user_id) values ('REPLACE-WITH-AUTH-USER-UUID');
