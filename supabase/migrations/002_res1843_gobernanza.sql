-- ============================================================================
-- Migración 002: Gobernanza, Roles Art. 31, Auditoría Inalterable (Res. 1995/1999),
-- Seguimientos, Perfiles de Cargo Versionados, Autorreporte Original Inmutable
-- y Soportes Clínicos Privados
-- ============================================================================

-- 1. Roles de usuario en profesionales (Art. 31 Res. 1843)
alter table public.profesionales
  add column if not exists rol text not null default 'medico'
  check (rol in ('medico', 'admisiones', 'admin'));

-- 2. Copia inmutable del autorreporte original + sello de tiempo de envío QR
alter table public.atenciones_hco
  add column if not exists datos_autorreporte_original jsonb,
  add column if not exists autorreporte_enviado_at timestamptz;

-- Actualizar RPC de envío QR para congelar el autorreporte original y auditar el evento
create or replace function public.submit_autorreporte_por_token(
  p_token uuid,
  p_datos jsonb
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_atencion_id uuid;
  v_paciente_id uuid;
  v_contacto jsonb;
begin
  update public.atenciones_hco
  set
    datos_autorreporte = coalesce(p_datos, '{}'::jsonb),
    datos_autorreporte_original = coalesce(datos_autorreporte_original, coalesce(p_datos, '{}'::jsonb)),
    autorreporte_enviado_at = coalesce(autorreporte_enviado_at, now()),
    estado = 'en_consulta',
    updated_at = now()
  where token_qr = p_token
    and estado = 'pendiente_qr'
  returning id, paciente_id into v_atencion_id, v_paciente_id;

  if v_paciente_id is null then
    return false;
  end if;

  v_contacto := p_datos -> 'datos_personales_reportados';
  if v_contacto is not null and jsonb_typeof(v_contacto) = 'object' then
    update public.pacientes
    set
      telefono = coalesce(nullif(trim(v_contacto ->> 'telefono'), ''), telefono),
      email = coalesce(nullif(trim(v_contacto ->> 'email'), ''), email),
      direccion = coalesce(nullif(trim(v_contacto ->> 'direccion'), ''), direccion),
      ciudad_residencia = coalesce(nullif(trim(v_contacto ->> 'ciudad_residencia'), ''), ciudad_residencia),
      contacto_emergencia = coalesce(nullif(trim(v_contacto ->> 'contacto_emergencia'), ''), contacto_emergencia),
      parentesco_emergencia = coalesce(nullif(trim(v_contacto ->> 'parentesco_emergencia'), ''), parentesco_emergencia),
      estrato = coalesce(nullif(trim(v_contacto ->> 'estrato'), ''), estrato),
      etnia = coalesce(nullif(trim(v_contacto ->> 'etnia'), ''), etnia),
      dominancia = coalesce(nullif(trim(v_contacto ->> 'dominancia'), ''), dominancia)
    where id = v_paciente_id;
  end if;

  -- Registrar evento en bitácora si la tabla ya existe
  insert into public.auditoria_eventos (atencion_id, accion, detalle)
  values (
    v_atencion_id,
    'envio_autorreporte_qr',
    jsonb_build_object('fuente', 'portal_movil_qr')
  );

  return true;
end;
$$;

-- 3. Bitácora de Auditoría Inalterable (Res. 1995/1999 y Res. 1843 art. 30-31)
create table if not exists public.auditoria_eventos (
  id uuid primary key default gen_random_uuid(),
  atencion_id uuid references public.atenciones_hco(id) on delete set null,
  usuario_id uuid references auth.users(id) on delete set null,
  usuario_email text,
  accion text not null,
  detalle jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_auditoria_atencion on public.auditoria_eventos(atencion_id);
create index if not exists idx_auditoria_created on public.auditoria_eventos(created_at desc);

create or replace function public.prevent_modify_auditoria()
returns trigger
language plpgsql
as $$
begin
  raise exception 'La bitácora de auditoría clínica es inalterable (Res. 1995/1999 y Res. 1843 art. 30).';
end;
$$;

drop trigger if exists trg_auditoria_inmutable on public.auditoria_eventos;
create trigger trg_auditoria_inmutable
  before update or delete on public.auditoria_eventos
  for each row execute function public.prevent_modify_auditoria();

alter table public.auditoria_eventos enable row level security;

drop policy if exists "authenticated_insert_auditoria" on public.auditoria_eventos;
create policy "authenticated_insert_auditoria"
  on public.auditoria_eventos
  for insert
  to authenticated
  with check (true);

drop policy if exists "authenticated_select_auditoria" on public.auditoria_eventos;
create policy "authenticated_select_auditoria"
  on public.auditoria_eventos
  for select
  to authenticated
  using (true);

-- 4. Tabla de Seguimientos de Recomendaciones, Restricciones y Remisiones (Hoja SEGUIMIENTO)
create table if not exists public.seguimientos_hco (
  id uuid primary key default gen_random_uuid(),
  atencion_id uuid not null references public.atenciones_hco(id) on delete cascade,
  paciente_id uuid not null references public.pacientes(id) on delete restrict,
  empresa_id uuid not null references public.empresas(id) on delete restrict,
  tipo text not null check (tipo in ('Restriccion', 'Remision', 'Seguimiento medico', 'SVE')),
  descripcion text not null,
  responsable text not null default 'Médico SST',
  fecha_emision date not null default current_date,
  fecha_objetivo date,
  estado text not null default 'Pendiente' check (estado in ('Pendiente', 'En curso', 'Cerrado')),
  evidencia_cierre text,
  cerrado_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_seguimientos_estado on public.seguimientos_hco(estado);
create index if not exists idx_seguimientos_fecha_obj on public.seguimientos_hco(fecha_objetivo);

drop trigger if exists trg_seguimientos_updated_at on public.seguimientos_hco;
create trigger trg_seguimientos_updated_at
  before update on public.seguimientos_hco
  for each row execute function public.set_updated_at();

alter table public.seguimientos_hco enable row level security;

drop policy if exists "authenticated_all_seguimientos" on public.seguimientos_hco;
create policy "authenticated_all_seguimientos"
  on public.seguimientos_hco
  for all
  to authenticated
  using (true)
  with check (true);

-- 5. Tabla de Perfiles de Cargo Versionados por Empresa (Hoja PERFIL_CARGO)
create table if not exists public.perfiles_cargo (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  cargo text not null,
  area text,
  version text not null default '1.0',
  fecha_vigencia date not null default current_date,
  jornada text default 'Diurna',
  horas_dia text default '8',
  funciones_tareas text,
  riesgos_gtc45 text[] not null default '{}',
  riesgos_detalle jsonb not null default '{}'::jsonb,
  epp_requeridos text[] not null default '{}',
  enfasis_sugeridos text[] not null default '{}',
  organos_blanco text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_perfiles_cargo_empresa on public.perfiles_cargo(empresa_id);

drop trigger if exists trg_perfiles_cargo_updated_at on public.perfiles_cargo;
create trigger trg_perfiles_cargo_updated_at
  before update on public.perfiles_cargo
  for each row execute function public.set_updated_at();

alter table public.perfiles_cargo enable row level security;

drop policy if exists "authenticated_all_perfiles_cargo" on public.perfiles_cargo;
create policy "authenticated_all_perfiles_cargo"
  on public.perfiles_cargo
  for all
  to authenticated
  using (true)
  with check (true);

-- 6. Soportes Clínicos Adjuntos por Episodio (Bucket privado 'soportes')
create table if not exists public.soportes_atencion (
  id uuid primary key default gen_random_uuid(),
  atencion_id uuid not null references public.atenciones_hco(id) on delete cascade,
  tipo_soporte text not null,
  nombre_archivo text not null,
  storage_path text not null,
  mime_type text,
  tamano_bytes bigint,
  subido_por uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_soportes_atencion on public.soportes_atencion(atencion_id);

alter table public.soportes_atencion enable row level security;

drop policy if exists "authenticated_all_soportes" on public.soportes_atencion;
create policy "authenticated_all_soportes"
  on public.soportes_atencion
  for all
  to authenticated
  using (true)
  with check (true);

insert into storage.buckets (id, name, public)
values ('soportes', 'soportes', false)
on conflict (id) do update set public = false;

drop policy if exists "authenticated_select_soportes" on storage.objects;
create policy "authenticated_select_soportes"
  on storage.objects
  for select
  to authenticated
  using (bucket_id = 'soportes');

drop policy if exists "authenticated_insert_soportes" on storage.objects;
create policy "authenticated_insert_soportes"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'soportes');

drop policy if exists "authenticated_delete_soportes" on storage.objects;
create policy "authenticated_delete_soportes"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'soportes');

-- 7. Permisos explícitos GRANT para rol authenticated y recarga de PostgREST
grant usage on schema public to anon, authenticated;
grant select, insert on table public.auditoria_eventos to authenticated;
grant select, insert, update, delete on table public.seguimientos_hco to authenticated;
grant select, insert, update, delete on table public.perfiles_cargo to authenticated;
grant select, insert, delete on table public.soportes_atencion to authenticated;
grant usage, select on all sequences in schema public to authenticated;
notify pgrst, 'reload schema';
