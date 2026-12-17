revoke all on public.transactions from public, anon, authenticated;
grant select, delete on public.transactions to authenticated;
grant insert (client_name, property_address, agent_name, kind, amount, transaction_date, status, notes)
  on public.transactions to authenticated;
grant update (client_name, property_address, agent_name, kind, amount, transaction_date, status, notes)
  on public.transactions to authenticated;
