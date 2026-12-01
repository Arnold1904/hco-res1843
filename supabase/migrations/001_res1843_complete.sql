-- ============================================================================
-- Migración 001: Paridad Completa Resolución 1843 de 2025, Multi-IPS,
-- Seguridad RLS Anónima e Inmutabilidad de Historias Firmadas
-- Ejecuta este script en el SQL Editor de Supabase si ya habías corrido el MVP inicial.
-- ============================================================================

-- 1. Tabla Multi-IPS / Sedes SST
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
alter table public.ips_sedes enable row level security;

drop policy if exists "authenticated_all_ips_sedes" on public.ips_sedes;
create policy "authenticated_all_ips_sedes"
  on public.ips_sedes
  for all
  to authenticated
  using (true)
  with check (true);

-- Permisos explícitos a nivel de rol PostgreSQL (requerido en proyectos Supabase con privilegios endurecidos)
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on table public.ips_sedes to authenticated;
grant select, insert, update, delete on table public.profesionales to authenticated;
grant select, insert, update, delete on table public.empresas to authenticated;
grant select, insert, update, delete on table public.pacientes to authenticated;
grant select, insert, update, delete on table public.atenciones_hco to authenticated;
grant usage, select on all sequences in schema public to authenticated;
notify pgrst, 'reload schema';

-- 2. Nuevas columnas en profesionales, empresas, pacientes y atenciones_hco
alter table public.profesionales
  add column if not exists ips_predeterminada_id uuid references public.ips_sedes(id) on delete set null;

alter table public.empresas
  add column if not exists clase_riesgo text check (clase_riesgo in ('I', 'II', 'III', 'IV', 'V')),
  add column if not exists ciudad text,
  add column if not exists direccion text,
  add column if not exists telefono text,
  add column if not exists email_contacto text,
  add column if not exists updated_at timestamptz not null default now();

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

alter table public.atenciones_hco
  add column if not exists ips_sede_id uuid references public.ips_sedes(id) on delete set null,
  add column if not exists hora text,
  add column if not exists departamento text,
  add column if not exists firmada_at timestamptz;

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

-- 3. Cierre de brecha RLS anon (solo permitir RPCs por token_qr)
drop policy if exists "anon_select_atencion_pendiente_qr" on public.atenciones_hco;
drop policy if exists "anon_update_atencion_pendiente_qr" on public.atenciones_hco;

-- 4. Trigger de inmutabilidad en historias firmadas (Art. 30 Res. 1843)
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

-- 5. Actualizar RPCs del portal móvil QR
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
