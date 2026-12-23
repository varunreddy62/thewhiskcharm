-- Maison de Cake MVP schema. Run in Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  role text not null default 'CUSTOMER' check (role in ('CUSTOMER','ADMIN')),
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id text primary key,
  name text not null,
  description text not null default '',
  price_paise integer not null check (price_paise >= 0),
  category text not null,
  image_url text not null default '',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

insert into public.products (id,name,description,price_paise,category,image_url) values
('berry-blush','Berry Blush','Vanilla · Berries · Cloud cream',149900,'floral','https://images.unsplash.com/photo-1565958011703-44f9829ba187?auto=format&fit=crop&w=900&q=85'),
('midnight-fudge','Midnight Fudge','Dark cocoa · Ganache · Crunch',139900,'chocolate','https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=900&q=85'),
('garden-party','Garden Party','Vanilla bean · Floral buttercream',169900,'floral','https://images.unsplash.com/photo-1558301211-0d8c8dbee6ec?auto=format&fit=crop&w=900&q=85'),
('salted-caramel','Salted Caramel','Caramel · Chocolate · Sea salt',159900,'chocolate','https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=900&q=85')
on conflict (id) do nothing;

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text unique not null,
  customer_name text not null,
  phone text not null,
  address_line1 text not null,
  area text not null,
  city text not null default 'Hyderabad',
  state text not null default 'Telangana',
  pincode text not null,
  requested_date date not null,
  notes text,
  subtotal_paise integer not null,
  delivery_fee_paise integer not null default 0,
  total_paise integer not null,
  status text not null default 'PENDING_REVIEW',
  created_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id text not null references public.products(id),
  product_name text not null,
  quantity integer not null check (quantity > 0 and quantity <= 20),
  unit_price_paise integer not null,
  line_total_paise integer not null
);

create table if not exists public.custom_requests (
  id uuid primary key default gen_random_uuid(),
  request_number text unique not null,
  name text not null,
  phone text not null,
  occasion text not null,
  servings text,
  flavour text,
  requested_date date not null,
  design_notes text not null,
  reference_image_url text,
  status text not null default 'NEW',
  created_at timestamptz not null default now()
);

create index if not exists orders_status_created_idx on public.orders(status, created_at desc);
create index if not exists orders_phone_idx on public.orders(phone);
create index if not exists order_items_order_id_idx on public.order_items(order_id);
create index if not exists custom_requests_created_idx on public.custom_requests(created_at desc);

alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.custom_requests enable row level security;

-- Public can read active products only.
drop policy if exists "Public reads active products" on public.products;
create policy "Public reads active products" on public.products for select using (is_active = true);

-- No public direct inserts/selects on orders or enquiries.
-- Edge Functions use service role for writes. Add carefully scoped admin policies
-- when the admin dashboard/auth flow is implemented.
