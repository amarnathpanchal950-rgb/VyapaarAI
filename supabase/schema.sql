-- VyapaarAI PostgreSQL Schema for Supabase
-- Run this in your Supabase Dashboard -> SQL Editor

create extension if not exists "uuid-ossp";

create table if not exists public.businesses (
  id uuid primary key default uuid_generate_v4(),
  owner_id uuid references auth.users(id) on delete cascade,
  name text not null,
  currency text not null default 'INR',
  preferred_language text not null default 'en',
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default uuid_generate_v4(),
  business_id uuid references public.businesses(id) on delete cascade not null,
  sku text not null,
  name text not null,
  stock integer not null default 0 check (stock >= 0),
  reorder_level integer not null default 10,
  unit_price numeric(12, 2) not null check (unit_price >= 0),
  updated_at timestamptz not null default now(),
  unique (business_id, sku)
);

create table if not exists public.customers (
  id uuid primary key default uuid_generate_v4(),
  business_id uuid references public.businesses(id) on delete cascade not null,
  name text not null,
  phone text,
  total_spent numeric(12, 2) not null default 0,
  outstanding_balance numeric(12, 2) not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.invoices (
  id uuid primary key default uuid_generate_v4(),
  business_id uuid references public.businesses(id) on delete cascade not null,
  invoice_number text not null,
  customer_id uuid references public.customers(id) on delete set null,
  customer_name text not null,
  subtotal numeric(12, 2) not null,
  gst_rate numeric(5, 2) not null default 18,
  gst_amount numeric(12, 2) not null,
  total_amount numeric(12, 2) not null,
  status text not null default 'paid' check (status in ('paid', 'pending', 'cancelled')),
  created_at timestamptz not null default now()
);

create table if not exists public.invoice_items (
  id uuid primary key default uuid_generate_v4(),
  invoice_id uuid references public.invoices(id) on delete cascade not null,
  product_id uuid references public.products(id) on delete set null,
  sku text not null,
  name text not null,
  quantity integer not null check (quantity > 0),
  unit_price numeric(12, 2) not null,
  line_total numeric(12, 2) not null
);

create table if not exists public.expenses (
  id uuid primary key default uuid_generate_v4(),
  business_id uuid references public.businesses(id) on delete cascade not null,
  category text not null,
  description text,
  amount numeric(12, 2) not null check (amount >= 0),
  incurred_at timestamptz not null default now()
);

create table if not exists public.ai_activity_logs (
  id uuid primary key default uuid_generate_v4(),
  business_id uuid references public.businesses(id) on delete cascade not null,
  agent_name text not null,
  action text not null,
  summary text not null,
  approved_by_user boolean not null default false,
  created_at timestamptz not null default now()
);

-- Enable Row Level Security
alter table public.businesses enable row level security;
alter table public.products enable row level security;
alter table public.customers enable row level security;
alter table public.invoices enable row level security;
alter table public.invoice_items enable row level security;
alter table public.expenses enable row level security;
alter table public.ai_activity_logs enable row level security;

-- Owner policies
create policy "Users manage own businesses"
  on public.businesses for all
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

create policy "Users manage own business products"
  on public.products for all
  using (business_id in (select id from public.businesses where owner_id = auth.uid()));

create policy "Users manage own business customers"
  on public.customers for all
  using (business_id in (select id from public.businesses where owner_id = auth.uid()));

create policy "Users manage own business invoices"
  on public.invoices for all
  using (business_id in (select id from public.businesses where owner_id = auth.uid()));

create policy "Users manage own invoice items"
  on public.invoice_items for all
  using (invoice_id in (
    select id from public.invoices
    where business_id in (select id from public.businesses where owner_id = auth.uid())
  ));

create policy "Users manage own expenses"
  on public.expenses for all
  using (business_id in (select id from public.businesses where owner_id = auth.uid()));

create policy "Users view own AI activity logs"
  on public.ai_activity_logs for all
  using (business_id in (select id from public.businesses where owner_id = auth.uid()));
