-- ============================================================================
-- Sistema Integral Historia Clínica Ocupacional (Resolución 1843 de 2025 - Colombia)
-- Esquema Completo e Idempotente en Supabase PostgreSQL (5 tablas + RLS + RPCs + Storage)
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 0. TABLA: ips_sedes (Soporte Multi-IPS / Multi-Sede SST)
-- ----------------------------------------------------------------------------
create table if not exists public.ips_sedes (
  id uuid primary key default gen_random_uuid(),
  nit text not null,
  razon_social text not null,
  codigo_habilitacion text,
  licencia_sst_ips text,
  departamento text,
  ciudad text,
  direccion text,
  telefono text,
  email text,
  activa boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_ips_sedes_nit on public.ips_sedes(nit);

-- ----------------------------------------------------------------------------
-- 1. TABLA: profesionales (vinculada a auth.users)
-- ----------------------------------------------------------------------------
create table if not exists public.profesionales (
  id uuid primary key references auth.users(id) on delete cascade,
  documento text,
  nombre_completo text,
  registro_medico text,
  licencia_sst text,
  firma_url text,
  ips_predeterminada_id uuid references public.ips_sedes(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profesionales
  add column if not exists ips_predeterminada_id uuid references public.ips_sedes(id) on delete set null;

-- ----------------------------------------------------------------------------
-- 2. TABLA: empresas (contratantes, usuarias y temporales / EST)
-- ----------------------------------------------------------------------------
create table if not exists public.empresas (
  id uuid primary key default gen_random_uuid(),
  nit text not null,
  razon_social text not null,
  actividad_economica text,
  clase_riesgo text check (clase_riesgo in ('I', 'II', 'III', 'IV', 'V')),
  ciudad text,
  direccion text,
  telefono text,
  email_contacto text,
  es_temporal boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.empresas
  add column if not exists clase_riesgo text check (clase_riesgo in ('I', 'II', 'III', 'IV', 'V')),
  add column if not exists ciudad text,
  add column if not exists direccion text,
  add column if not exists telefono text,
  add column if not exists email_contacto text,
  add column if not exists updated_at timestamptz not null default now();

create index if not exists idx_empresas_nit on public.empresas(nit);

-- ----------------------------------------------------------------------------
-- 3. TABLA: pacientes (datos sociodemográficos art. 29 Res. 1843)
-- ----------------------------------------------------------------------------
create table if not exists public.pacientes (
  id uuid primary key default gen_random_uuid(),
  tipo_doc text not null default 'CC',
  documento text not null unique,
  nombres text not null,
  apellidos text not null,
  fecha_nacimiento date not null,
  lugar_nacimiento text,
  sexo text not null check (sexo in ('M', 'F')),
  grupo_sanguineo text,
  escolaridad text,
  estado_civil text,
  estrato text,
  etnia text,
  dominancia text,
  hijos int not null default 0,
  telefono text,
  email text,
  direccion text,
  ciudad_residencia text,
  contacto_emergencia text,
  parentesco_emergencia text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.pacientes
  add column if not exists lugar_nacimiento text,
  add column if not exists estrato text,
  add column if not exists etnia text,
  add column if not exists dominancia text,
  add column if not exists telefono text,
  add column if not exists email text,
  add column if not exists direccion text,
  add column if not exists ciudad_residencia text,
  add column if not exists contacto_emergencia text,
  add column if not exists parentesco_emergencia text,
  add column if not exists updated_at timestamptz not null default now();

create index if not exists idx_pacientes_documento on public.pacientes(documento);

-- ----------------------------------------------------------------------------
-- 4. TABLA: atenciones_hco (formularios clínicos en JSONB)
-- ----------------------------------------------------------------------------
create table if not exists public.atenciones_hco (
  id uuid primary key default gen_random_uuid(),
  codigo serial,
  token_qr uuid unique not null default gen_random_uuid(),
  ips_sede_id uuid references public.ips_sedes(id) on delete set null,
  paciente_id uuid not null references public.pacientes(id) on delete restrict,
  medico_id uuid references public.profesionales(id) on delete set null,
  empresa_usuaria_id uuid not null references public.empresas(id) on delete restrict,
  empresa_mision_id uuid references public.empresas(id) on delete set null,
  fecha date not null default current_date,
  hora text,
  departamento text,
  ciudad text,
  tipo_evaluacion text not null,
  cargo text not null,
  eps text,
  arl text,
  afp text,
  estado text not null default 'pendiente_qr' check (
    estado in ('pendiente_qr', 'en_consulta', 'firmada')
  ),
  datos_autorreporte jsonb not null default '{}'::jsonb,
  datos_clinicos jsonb not null default '{}'::jsonb,
  firmada_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.atenciones_hco
  add column if not exists ips_sede_id uuid references public.ips_sedes(id) on delete set null,
  add column if not exists hora text,
  add column if not exists departamento text,
  add column if not exists firmada_at timestamptz;

-- Actualizar restricción de tipo_evaluacion para incluir cambio de ocupación manteniendo compatibilidad
alter table public.atenciones_hco drop constraint if exists atenciones_hco_tipo_evaluacion_check;
alter table public.atenciones_hco add constraint atenciones_hco_tipo_evaluacion_check check (
  tipo_evaluacion in (
    'Ingreso',
    'Periodica',
    'Periodica cambio ocupacion',
    'Egreso',
    'Post-incapacidad',
    'Retorno laboral',
    'Seguimiento'
  )
);

create index if not exists idx_atenciones_token_qr on public.atenciones_hco(token_qr);
create index if not exists idx_atenciones_estado on public.atenciones_hco(estado);
create index if not exists idx_atenciones_paciente on public.atenciones_hco(paciente_id);
create index if not exists idx_atenciones_ips_sede on public.atenciones_hco(ips_sede_id);

-- ----------------------------------------------------------------------------
-- 5. TRIGGERS DE AUDITORÍA E INMUTABILIDAD LEGAL (Art. 30 Res. 1843)
-- ----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_ips_sedes_updated_at on public.ips_sedes;
create trigger trg_ips_sedes_updated_at
  before update on public.ips_sedes
  for each row execute function public.set_updated_at();

drop trigger if exists trg_profesionales_updated_at on public.profesionales;
create trigger trg_profesionales_updated_at
  before update on public.profesionales
  for each row execute function public.set_updated_at();

drop trigger if exists trg_empresas_updated_at on public.empresas;
create trigger trg_empresas_updated_at
  before update on public.empresas
  for each row execute function public.set_updated_at();

drop trigger if exists trg_pacientes_updated_at on public.pacientes;
create trigger trg_pacientes_updated_at
  before update on public.pacientes
  for each row execute function public.set_updated_at();

drop trigger if exists trg_atenciones_updated_at on public.atenciones_hco;
create trigger trg_atenciones_updated_at
  before update on public.atenciones_hco
  for each row execute function public.set_updated_at();

-- Impedir modificaciones a historias clínicas ya firmadas y registrar firmada_at
create or replace function public.enforce_atencion_inmutabilidad()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'DELETE' and old.estado = 'firmada' then
    raise exception 'No se permite eliminar una Historia Clínica firmada (custodia mínima 20 años, Res. 1843 art. 30).';
  end if;

  if tg_op = 'UPDATE' then
    if old.estado = 'firmada' then
      raise exception 'Esta Historia Clínica ya fue firmada y cerrada. No puede ser modificada (Res. 1843 de 2025, art. 30).';
    end if;
    if new.estado = 'firmada' and old.estado <> 'firmada' and new.firmada_at is null then
      new.firmada_at = now();
    end if;
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_atenciones_inmutabilidad on public.atenciones_hco;
create trigger trg_atenciones_inmutabilidad
  before update or delete on public.atenciones_hco
  for each row execute function public.enforce_atencion_inmutabilidad();

-- ----------------------------------------------------------------------------
-- 6. SEGURIDAD (ROW LEVEL SECURITY)
-- ----------------------------------------------------------------------------
alter table public.ips_sedes enable row level security;
alter table public.profesionales enable row level security;
alter table public.empresas enable row level security;
alter table public.pacientes enable row level security;
alter table public.atenciones_hco enable row level security;

drop policy if exists "authenticated_all_ips_sedes" on public.ips_sedes;
create policy "authenticated_all_ips_sedes"
  on public.ips_sedes
  for all
  to authenticated
  using (true)
  with check (true);

drop policy if exists "authenticated_all_profesionales" on public.profesionales;
create policy "authenticated_all_profesionales"
  on public.profesionales
  for all
  to authenticated
  using (true)
  with check (true);

drop policy if exists "authenticated_all_empresas" on public.empresas;
create policy "authenticated_all_empresas"
  on public.empresas
  for all
  to authenticated
  using (true)
  with check (true);

drop policy if exists "authenticated_all_pacientes" on public.pacientes;
create policy "authenticated_all_pacientes"
  on public.pacientes
  for all
  to authenticated
  using (true)
  with check (true);

drop policy if exists "authenticated_all_atenciones" on public.atenciones_hco;
create policy "authenticated_all_atenciones"
  on public.atenciones_hco
  for all
  to authenticated
  using (true)
  with check (true);

-- IMPORTANTE SEGURIDAD: Se eliminan las políticas directas 'anon' sobre atenciones_hco.
-- El acceso anónimo desde el portal móvil QR ocurre EXCLUSIVAMENTE mediante las RPCs
-- security definer validando el UUID único token_qr.
drop policy if exists "anon_select_atencion_pendiente_qr" on public.atenciones_hco;
drop policy if exists "anon_update_atencion_pendiente_qr" on public.atenciones_hco;

-- Permisos explícitos de tabla y secuencias para el rol authenticated
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on table public.ips_sedes to authenticated;
grant select, insert, update, delete on table public.profesionales to authenticated;
grant select, insert, update, delete on table public.empresas to authenticated;
grant select, insert, update, delete on table public.pacientes to authenticated;
grant select, insert, update, delete on table public.atenciones_hco to authenticated;
grant usage, select on all sequences in schema public to authenticated;
notify pgrst, 'reload schema';

-- ----------------------------------------------------------------------------
-- 7. RPCs SEGURAS PARA EL PORTAL MÓVIL QR
-- ----------------------------------------------------------------------------
create or replace function public.get_atencion_por_token(p_token uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_result jsonb;
begin
  select jsonb_build_object(
    'id', a.id,
    'codigo', a.codigo,
    'estado', a.estado,
    'fecha', a.fecha,
    'tipo_evaluacion', a.tipo_evaluacion,
    'cargo', a.cargo,
    'ciudad', a.ciudad,
    'eps', a.eps,
    'arl', a.arl,
    'afp', a.afp,
    'datos_autorreporte', a.datos_autorreporte,
    'paciente', jsonb_build_object(
      'nombres', p.nombres,
      'apellidos', p.apellidos,
      'tipo_doc', p.tipo_doc,
      'documento', p.documento,
      'sexo', p.sexo,
      'fecha_nacimiento', p.fecha_nacimiento,
      'telefono', p.telefono,
      'email', p.email,
      'direccion', p.direccion,
      'contacto_emergencia', p.contacto_emergencia,
      'parentesco_emergencia', p.parentesco_emergencia
    ),
    'empresa', jsonb_build_object(
      'razon_social', e.razon_social
    ),
    'ips_sede', case
      when s.id is not null then jsonb_build_object(
        'razon_social', s.razon_social,
        'nit', s.nit,
        'ciudad', s.ciudad
      )
      else null
    end
  )
  into v_result
  from public.atenciones_hco a
  join public.pacientes p on p.id = a.paciente_id
  join public.empresas e on e.id = a.empresa_usuaria_id
  left join public.ips_sedes s on s.id = a.ips_sede_id
  where a.token_qr = p_token
  limit 1;

  return v_result;
end;
$$;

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
  v_paciente_id uuid;
  v_contacto jsonb;
begin
  update public.atenciones_hco
  set
    datos_autorreporte = coalesce(p_datos, '{}'::jsonb),
    estado = 'en_consulta',
    updated_at = now()
  where token_qr = p_token
    and estado = 'pendiente_qr'
  returning paciente_id into v_paciente_id;

  if v_paciente_id is null then
    return false;
  end if;

  -- Sincronizar datos de contacto reportados por el trabajador si vienen en datos_personales_reportados
  v_contacto := p_datos -> 'datos_personales_reportados';
  if v_contacto is not null and jsonb_typeof(v_contacto) = 'object' then
    update public.pacientes
    set
      telefono = coalesce(nullif(trim(v_contacto ->> 'telefono'), ''), telefono),
      email = coalesce(nullif(trim(v_contacto ->> 'email'), ''), email),
      direccion = coalesce(nullif(trim(v_contacto ->> 'direccion'), ''), direccion),
      contacto_emergencia = coalesce(nullif(trim(v_contacto ->> 'contacto_emergencia'), ''), contacto_emergencia),
      parentesco_emergencia = coalesce(nullif(trim(v_contacto ->> 'parentesco_emergencia'), ''), parentesco_emergencia),
      estrato = coalesce(nullif(trim(v_contacto ->> 'estrato'), ''), estrato),
      etnia = coalesce(nullif(trim(v_contacto ->> 'etnia'), ''), etnia),
      dominancia = coalesce(nullif(trim(v_contacto ->> 'dominancia'), ''), dominancia)
    where id = v_paciente_id;
  end if;

  return true;
end;
$$;

grant execute on function public.get_atencion_por_token(uuid) to anon, authenticated;
grant execute on function public.submit_autorreporte_por_token(uuid, jsonb) to anon, authenticated;

-- ----------------------------------------------------------------------------
-- 8. SUPABASE STORAGE: Bucket público "firmas"
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('firmas', 'firmas', true)
on conflict (id) do update set public = true;

drop policy if exists "public_read_firmas" on storage.objects;
create policy "public_read_firmas"
  on storage.objects
  for select
  to public
  using (bucket_id = 'firmas');

drop policy if exists "authenticated_insert_firmas" on storage.objects;
create policy "authenticated_insert_firmas"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'firmas');

drop policy if exists "authenticated_update_firmas" on storage.objects;
create policy "authenticated_update_firmas"
  on storage.objects
  for update
  to authenticated
  using (bucket_id = 'firmas')
  with check (bucket_id = 'firmas');

drop policy if exists "authenticated_delete_firmas" on storage.objects;
create policy "authenticated_delete_firmas"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'firmas');
