export type Sexo = "M" | "F";

export type TipoEvaluacion =
  | "Ingreso"
  | "Periodica"
  | "Periodica cambio ocupacion"
  | "Egreso"
  | "Post-incapacidad"
  | "Retorno laboral"
  | "Seguimiento";

export type EstadoAtencion = "pendiente_qr" | "en_consulta" | "firmada";

export type ClaseRiesgoARL = "I" | "II" | "III" | "IV" | "V";

export type NivelExposicionGTC45 = "Bajo" | "Medio" | "Alto" | "Muy alto";

export type EstadoVerificacionMedica = "Pendiente" | "Verificado" | "Corregido";

export type ImpresionDiagnosticaTipo =
  | "Impresión diagnóstica"
  | "Confirmado nuevo"
  | "Confirmado repetido";

export type OrigenDiagnostico = "Común" | "Laboral" | "Por establecer";

export interface IpsSede {
  id: string;
  nit: string;
  razon_social: string;
  codigo_habilitacion?: string | null;
  licencia_sst_ips?: string | null;
  departamento?: string | null;
  ciudad?: string | null;
  direccion?: string | null;
  telefono?: string | null;
  email?: string | null;
  activa: boolean;
}

export type RolProfesional = "medico" | "admisiones" | "admin";

export interface Profesional {
  id: string;
  documento: string | null;
  nombre_completo: string | null;
  registro_medico: string | null;
  licencia_sst: string | null;
  firma_url: string | null;
  rol?: RolProfesional;
  ips_predeterminada_id?: string | null;
  ips_predeterminada?: IpsSede | null;
}

export type ModalidadEvaluacion = "Presencial" | "Virtual";

export interface CriteriosEmpresaArea {
  aplica: boolean;
  criterio: string;
}

export interface CriteriosEspecificosEmpresa {
  laboratorios?: CriteriosEmpresaArea;
  audiometria?: CriteriosEmpresaArea;
  optometria?: CriteriosEmpresaArea;
  electrocardiograma?: CriteriosEmpresaArea;
  espirometria?: CriteriosEmpresaArea;
  osteomuscular?: CriteriosEmpresaArea;
  cardiovascular?: CriteriosEmpresaArea;
  alturas?: CriteriosEmpresaArea;
  observaciones_generales?: string;
}

export interface Empresa {
  id: string;
  nit: string;
  razon_social: string;
  actividad_economica: string | null;
  clase_riesgo?: ClaseRiesgoARL | null;
  ciudad?: string | null;
  direccion?: string | null;
  telefono?: string | null;
  email_contacto?: string | null;
  es_temporal: boolean;
  criterios_empresa?: CriteriosEspecificosEmpresa | null;
}

export interface Paciente {
  id: string;
  tipo_doc: string;
  documento: string;
  nombres: string;
  apellidos: string;
  fecha_nacimiento: string;
  lugar_nacimiento?: string | null;
  sexo: Sexo;
  grupo_sanguineo: string | null;
  escolaridad: string | null;
  estado_civil: string | null;
  estrato?: string | null;
  etnia?: string | null;
  dominancia?: string | null;
  hijos: number;
  telefono?: string | null;
  email?: string | null;
  direccion?: string | null;
  ciudad_residencia?: string | null;
  contacto_emergencia?: string | null;
  parentesco_emergencia?: string | null;
}

export interface EmpleoPrevio {
  empresa: string;
  cargo: string;
  actividad_economica?: string;
  tiempo: string;
  riesgos: string[];
  epp: string[];
}

export interface AntecedenteItem {
  tiene: "No" | "Sí";
  detalle: string;
  verificacion?: EstadoVerificacionMedica;
  // Campos estructurados (AT/EL y Personales)
  tipo_accidente?: string;
  fecha_diagnostico?: string;
  secuelas?: "No" | "Sí";
  observacion_secuelas?: string;
}

export interface DatosPersonalesReportados {
  telefono: string;
  email: string;
  direccion: string;
  ciudad_residencia?: string;
  estrato: string;
  etnia: string;
  dominancia: string;
  contacto_emergencia: string;
  parentesco_emergencia: string;
}

export interface ExposicionRiesgoAnios {
  expuesto: "No" | "Sí";
  anios: string;
}

export type EstadoVacuna = "Sí" | "No" | "Completo" | "Incompleto" | "No sabe";

export type FrecuenciaAlcohol =
  | "No"
  | "No consume"
  | "Ocasional"
  | "Ocasional (social)"
  | "Semanal"
  | "Frecuente"
  | "Diario";

export interface DatosAutorreporte {
  datos_personales_reportados?: DatosPersonalesReportados;
  fecha_ingreso_cargo?: string;
  descripcion_tareas_actuales?: string;
  primer_empleo: boolean;
  historia_laboral: EmpleoPrevio[];
  exposiciones_riesgos_anios?: Record<string, ExposicionRiesgoAnios>;
  accidentes_trabajo: AntecedenteItem;
  enfermedad_laboral: AntecedenteItem;
  incapacidades_ultimo_anio?: AntecedenteItem;
  antecedentes_personales: {
    patologicos: AntecedenteItem;
    quirurgicos: AntecedenteItem;
    traumaticos: AntecedenteItem;
    farmacologicos: AntecedenteItem;
    alergicos: AntecedenteItem;
    hospitalizaciones: AntecedenteItem;
    salud_mental: AntecedenteItem;
    transfusiones: AntecedenteItem;
    fobias?: AntecedenteItem;
    otros?: AntecedenteItem;
  };
  antecedentes_familiares: AntecedenteItem;
  antecedentes_familiares_detalle?: Record<string, AntecedenteItem>;
  gineco_obstetricos?: {
    menarquia: string;
    ciclos: string;
    fum: string;
    gestaciones: string;
    partos: string;
    abortos: string;
    cesareas: string;
    legrados?: string;
    ectopicos?: string;
    vivos: string;
    planifica: "No" | "Sí";
    metodo_planificacion: string;
    citologia_realizada?: "No" | "Sí";
    ultima_citologia: string;
    resultado_citologia: string;
    mamografia?: "No" | "Sí";
    resultado_mamografia?: string;
    gestacion_actual: "No" | "Sí" | "No responde";
  };
  actividad_fisica_detalle?: {
    manual: AntecedenteItem;
    deportes: AntecedenteItem;
    deportes_choque: AntecedenteItem;
    oficios_domesticos: AntecedenteItem;
  };
  habitos: {
    tabaco: "No" | "Sí" | "Exfumador";
    tabaco_detalle: string;
    cigarrillos_dia?: string;
    anios_fumando?: string;
    vaper?: "No" | "Sí";
    vaper_detalle?: string;
    alcohol: FrecuenciaAlcohol;
    alcohol_detalle?: string;
    spa: "No" | "Sí" | "Prefiere no responder";
    spa_detalle?: string;
    actividad_fisica: "No" | "Sí";
    actividad_frecuencia: string;
    horas_sueno?: string;
    pasatiempos?: string;
  };
  vacunas: {
    tetanos: EstadoVacuna;
    tetanos_dosis1?: boolean;
    tetanos_dosis2?: boolean;
    tetanos_fecha_dosis3?: string;
    fiebre_amarilla: EstadoVacuna;
    fiebre_amarilla_fecha?: string;
    hepatitis_b: EstadoVacuna;
    hepatitis_c?: EstadoVacuna;
    influenza: EstadoVacuna;
    covid19: EstadoVacuna;
    sarampion_rubeola?: EstadoVacuna;
  };
  sintomas_actuales?: Record<string, "No" | "Sí">;
  consentimiento_veracidad?: boolean;
  consentimiento_evaluacion?: boolean;
  consentimiento_datos?: boolean;
  consentimiento_aceptado?: boolean;
  firma_trabajador?: string;
  observaciones_trabajador?: string;
}

export interface ParaclinicoItem {
  nombre: string;
  realizado: boolean;
  resultado: "Normal" | "Anormal" | "No realizado";
  valor_numerico?: string;
  hallazgos: string;
  consentimiento?: "Sí" | "Negativa" | "No aplica";
  fecha?: string;
  consecuencias_negativa?: string;
}

export interface OptometriaDetalle {
  lejos_od: string;
  lejos_oi: string;
  cerca_od: string;
  cerca_oi: string;
  usa_correccion: "No" | "Sí";
  vision_cromatica: "Normal" | "Alterada" | "No evaluada";
  estereopsis: string;
}

export interface DiagnosticoCIE10 {
  codigo: string;
  descripcion: string;
  tipo: "Principal" | "Relacionado";
  impresion_tipo?: ImpresionDiagnosticaTipo;
  origen?: OrigenDiagnostico;
  sistema_revisar?: string;
}

export interface DetalleRiesgoCargo {
  nivel: NivelExposicionGTC45;
  horas_dia: string;
  medidas_control: string;
}

export interface InformacionCargoArt16 {
  area: string;
  jornada: "Diurna" | "Nocturna" | "Mixta" | "Turnos rotativos";
  horas_dia: string;
  fecha_ingreso: string;
  antiguedad_anios: string;
  perfil_cargo_recibido: "Sí" | "No";
  matriz_peligros_recibida: "Sí" | "No";
  funciones_tareas: string;
}

export interface ManiobrasEspecificas {
  phalen: "Negativo" | "Positivo" | "No realizado";
  tinel: "Negativo" | "Positivo" | "No realizado";
  finkelstein: "Negativo" | "Positivo" | "No realizado";
  lasegue: "Negativo" | "Positivo" | "No realizado";
  romberg: "Negativo" | "Positivo" | "No realizado";
  adams: "Negativo" | "Positivo" | "No realizado";
  jobe_neer: "Negativo" | "Positivo" | "No realizado";
  cozen: "Negativo" | "Positivo" | "No realizado";
}

export interface DatosClinicos {
  prestador_snapshot?: {
    razon_social: string;
    nit: string;
    licencia_sst_ips?: string;
    departamento?: string;
    ciudad?: string;
  };
  info_cargo?: InformacionCargoArt16;
  riesgos_cargo_actual: string[];
  riesgos_cargo_detalle?: Record<string, DetalleRiesgoCargo>;
  epp_cargo_actual: string[];
  motivo_consulta?: string;
  signos_vitales: {
    peso_kg: string;
    talla_cm: string;
    perimetro_abdominal_cm: string;
    ta_sistolica: string;
    ta_diastolica: string;
    fc_lpm: string;
    fr_rpm: string;
    sato2_pct?: string;
    temperatura_c: string;
    lateralidad: "Derecho" | "Izquierdo" | "Ambidiestro";
  };
  revision_sistemas: Record<string, string>;
  examen_fisico: Record<string, { estado: "Normal" | "Anormal"; hallazgo: string }>;
  maniobras?: ManiobrasEspecificas;
  anexos: {
    alturas: {
      estado: "Normal" | "Anormal" | "No aplica";
      vertigo_equilibrio: string;
      romberg: string;
      observaciones: string;
    };
    osteomuscular: {
      estado: "Normal" | "Anormal" | "No aplica";
      columna: string;
      phalen_tinel: string;
      fuerza_movilidad: string;
      observaciones: string;
    };
  };
  optometria_detalle?: OptometriaDetalle;
  paraclinicos: ParaclinicoItem[];
  diagnosticos: DiagnosticoCIE10[];
  otros_diagnosticos_texto?: string;
  concepto_aptitud: string;
  enfasis: string[];
  concepto_por_enfasis?: Record<string, string>;
  recomendaciones: string;
  recomendaciones_medicas?: string;
  recomendaciones_generales?: string[];
  restricciones: string;
  temporalidad_restricciones?: string;
  fecha_revaloracion?: string;
  requiere_seguimiento?: "No" | "Sí";
  detalle_seguimiento?: string;
  remisiones?: string[];
  observaciones_remision?: string;
  sve?: string[];
  criterios_empresa_cumplimiento?: Record<string, "Cumple" | "No cumple" | "No aplica">;
  analisis_tratamiento: string;
  firma_trabajador?: string;
}

export interface NotaEvolucionHCO {
  id: string;
  atencion_id: string;
  medico_id?: string | null;
  medico_nombre?: string | null;
  tipo: "Nota aclaratoria" | "Evolución" | "Orden médica";
  contenido: string;
  created_at: string;
}

export interface AtencionHCO {
  id: string;
  codigo: number;
  token_qr: string;
  ips_sede_id?: string | null;
  paciente_id: string;
  medico_id: string | null;
  empresa_usuaria_id: string;
  empresa_mision_id: string | null;
  fecha: string;
  hora?: string | null;
  modalidad?: ModalidadEvaluacion;
  departamento?: string | null;
  ciudad: string | null;
  tipo_evaluacion: TipoEvaluacion;
  cargo: string;
  eps: string | null;
  arl: string | null;
  afp: string | null;
  estado: EstadoAtencion;
  datos_autorreporte: Partial<DatosAutorreporte>;
  datos_autorreporte_original?: Partial<DatosAutorreporte> | null;
  autorreporte_enviado_at?: string | null;
  datos_clinicos: Partial<DatosClinicos>;
  firmada_at?: string | null;
  created_at?: string;
  updated_at?: string;
  paciente?: Paciente;
  empresa_usuaria?: Empresa;
  empresa_mision?: Empresa | null;
  medico?: Profesional | null;
  ips_sede?: IpsSede | null;
}

export interface SeguimientoHCO {
  id: string;
  atencion_id: string;
  paciente_id: string;
  empresa_id: string;
  tipo: "Restriccion" | "Remision" | "Seguimiento medico" | "SVE";
  descripcion: string;
  responsable: string;
  fecha_emision: string;
  fecha_objetivo?: string | null;
  estado: "Pendiente" | "En curso" | "Cerrado";
  evidencia_cierre?: string | null;
  cerrado_at?: string | null;
  created_at?: string;
  paciente?: Pick<Paciente, "nombres" | "apellidos" | "tipo_doc" | "documento">;
  empresa?: Pick<Empresa, "razon_social">;
  atencion?: Pick<AtencionHCO, "codigo" | "cargo" | "fecha">;
}

export interface PerfilCargo {
  id: string;
  empresa_id: string;
  cargo: string;
  area?: string | null;
  version: string;
  fecha_vigencia: string;
  jornada?: string | null;
  horas_dia?: string | null;
  funciones_tareas?: string | null;
  riesgos_gtc45: string[];
  riesgos_detalle: Record<string, DetalleRiesgoCargo>;
  epp_requeridos: string[];
  enfasis_sugeridos: string[];
  organos_blanco?: string | null;
  empresa?: Pick<Empresa, "razon_social" | "nit">;
}

export interface SoporteAtencion {
  id: string;
  atencion_id: string;
  tipo_soporte: string;
  nombre_archivo: string;
  storage_path: string;
  mime_type?: string | null;
  tamano_bytes?: number | null;
  created_at: string;
}

export interface AuditoriaEvento {
  id: string;
  atencion_id?: string | null;
  usuario_id?: string | null;
  usuario_email?: string | null;
  accion: string;
  detalle: Record<string, unknown>;
  created_at: string;
}
