create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  client_name text not null check (char_length(btrim(client_name)) between 1 and 120),
  property_address text not null check (char_length(btrim(property_address)) between 1 and 250),
  agent_name text not null default '' check (char_length(agent_name) <= 120),
  kind text not null check (kind in ('sale', 'lease')),
  amount numeric(12, 2) not null check (amount >= 0 and amount < 10000000000),
  transaction_date date not null,
  status text not null default 'pending' check (status in ('pending', 'completed', 'cancelled')),
  notes text not null default '' check (char_length(notes) <= 2000),
  updated_at timestamptz not null default now()
);

create index transactions_recent on public.transactions (transaction_date desc, id);

create trigger transaction_update_timestamp before update on public.transactions
  for each row execute function public.nexa_set_listing_updated_at();

alter table public.transactions enable row level security;

create policy "Admins manage transactions" on public.transactions
  for all to authenticated
  using ((select public.nexa_staff_role()) = 'admin')
  with check ((select public.nexa_staff_role()) = 'admin');
