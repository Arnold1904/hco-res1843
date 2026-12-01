-- ============================================================================
-- Migración 003: Modalidad Virtual, Criterios Específicos por Empresa Cliente
-- y Notas Aclaratorias / Evoluciones / Órdenes Médicas Inalterables (post-cierre)
-- ============================================================================

-- 1. Modalidad de evaluación (Presencial / Virtual) en atenciones_hco
alter table public.atenciones_hco
  add column if not exists modalidad text not null default 'Presencial'
  check (modalidad in ('Presencial', 'Virtual'));

-- 2. Criterios específicos / profesiograma por empresa cliente
alter table public.empresas
  add column if not exists criterios_empresa jsonb not null default '{}'::jsonb;

-- 3. Tabla inalterable de Notas Aclaratorias, Evoluciones y Órdenes Médicas (post-firma art. 30 + Res. 1995/1999)
create table if not exists public.notas_evolucion_hco (
  id uuid primary key default gen_random_uuid(),
  atencion_id uuid not null references public.atenciones_hco(id) on delete cascade,
  medico_id uuid references public.profesionales(id) on delete set null,
  medico_nombre text,
  tipo text not null check (tipo in ('Nota aclaratoria', 'Evolución', 'Orden médica')),
  contenido text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_notas_evolucion_atencion on public.notas_evolucion_hco(atencion_id);

create or replace function public.prevent_modify_notas_evolucion()
returns trigger
language plpgsql
as $$
begin
  raise exception 'Las notas aclaratorias y evoluciones clínicas son inalterables (Res. 1995/1999 y Res. 1843 art. 30).';
end;
$$;

drop trigger if exists trg_notas_evolucion_inmutable on public.notas_evolucion_hco;
create trigger trg_notas_evolucion_inmutable
  before update or delete on public.notas_evolucion_hco
  for each row execute function public.prevent_modify_notas_evolucion();

alter table public.notas_evolucion_hco enable row level security;

drop policy if exists "authenticated_select_notas_evolucion" on public.notas_evolucion_hco;
create policy "authenticated_select_notas_evolucion"
  on public.notas_evolucion_hco
  for select
  to authenticated
  using (true);

drop policy if exists "authenticated_insert_notas_evolucion" on public.notas_evolucion_hco;
create policy "authenticated_insert_notas_evolucion"
  on public.notas_evolucion_hco
  for insert
  to authenticated
  with check (true);

-- Permisos explícitos GRANT y recarga de caché PostgREST
grant usage on schema public to anon, authenticated;
grant select, insert on table public.notas_evolucion_hco to authenticated;
grant usage, select on all sequences in schema public to authenticated;
notify pgrst, 'reload schema';
