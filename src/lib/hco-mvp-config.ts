import type {
  ClaseRiesgoARL,
  DatosAutorreporte,
  DatosClinicos,
  NivelExposicionGTC45,
  Sexo,
  TipoEvaluacion,
} from "@/types/hco";
import { CATALOGO_CIE10_RES1843 } from "@/lib/hco-cie10-catalog";

export const TIPOS_DOCUMENTO = ["CC", "CE", "TI", "PEP", "PPT", "Pasaporte"] as const;

export const GRUPOS_SANGUINEOS = [
  "O+",
  "O-",
  "A+",
  "A-",
  "B+",
  "B-",
  "AB+",
  "AB-",
  "No sabe",
] as const;

export const ESCOLARIDADES = [
  "Primaria",
  "Bachiller",
  "Técnico",
  "Tecnólogo",
  "Universitario",
  "Posgrado",
  "Ninguna",
] as const;

export const ESTADOS_CIVILES = [
  "Soltero(a)",
  "Casado(a)",
  "Unión libre",
  "Separado(a)",
  "Viudo(a)",
] as const;

export const ESTRATOS = ["1", "2", "3", "4", "5", "6"] as const;

export const ETNIAS = [
  "Ninguno",
  "Indígena",
  "Afrocolombiano",
  "Raizal",
  "Palenquero",
  "Rom",
] as const;

export const DOMINANCIAS = ["Diestro", "Zurdo", "Ambidiestro"] as const;

export const CLASES_RIESGO_ARL: ClaseRiesgoARL[] = ["I", "II", "III", "IV", "V"];

export const NIVELES_EXPOSICION_GTC45: NivelExposicionGTC45[] = [
  "Bajo",
  "Medio",
  "Alto",
  "Muy alto",
];

export const JORNADAS_LABORALES = [
  "Diurna",
  "Nocturna",
  "Mixta",
  "Turnos rotativos",
] as const;

export const TEMPORALIDADES_RESTRICCION = [
  "NO APLICA",
  "1 mes",
  "3 meses",
  "6 meses",
  "Hasta nueva valoración",
  "Permanente",
] as const;

export const CONCEPTOS_POR_ENFASIS = [
  "Apto",
  "Apto con recomendaciones",
  "Apto con restricciones",
  "No apto",
  "Aplazado",
] as const;

export const ESPECIALIDADES_REMISION = [
  "Medicina general EPS",
  "Optometría",
  "Oftalmología",
  "Otorrinolaringología",
  "Medicina interna",
  "Nutrición",
  "Fisioterapia",
  "Fisiatría",
  "Ortopedia",
  "Psicología",
  "Psiquiatría",
  "Dermatología",
  "Cardiología",
  "Neumología",
  "Neurología",
  "Ginecología",
  "Endocrinología",
  "Cirugía general",
  "Cirugía vascular",
  "Odontología",
  "ARL – estudio de origen",
] as const;

export const CATALOGO_SVE = [
  "SVE osteomuscular",
  "SVE auditivo",
  "SVE visual",
  "SVE cardiovascular",
  "SVE respiratorio",
  "SVE psicosocial",
  "SVE riesgo químico",
] as const;

export const RECOMENDACIONES_GENERALES_CATALOGO = [
  "Realizar pausas activas durante la jornada laboral.",
  "Usar de forma adecuada y permanente los EPP definidos en la matriz de peligros.",
  "Aplicar higiene postural y técnicas de manejo seguro de cargas.",
  "Mantener estilos de vida saludables: alimentación balanceada y actividad física ≥150 min/semana.",
  "Participar en las actividades de promoción y prevención del SG-SST.",
  "Asistir a controles periódicos con su EPS.",
  "Higiene visual en pantallas: cada 20 min mirar a 6 m durante 20 s.",
  "Higiene del sueño y manejo del estrés.",
  "Evitar el consumo de tabaco y de alcohol.",
  "Reportar oportunamente incidentes, accidentes y síntomas relacionados con el trabajo.",
] as const;

export const TIPOS_EVALUACION: TipoEvaluacion[] = [
  "Ingreso",
  "Periodica",
  "Periodica cambio ocupacion",
  "Egreso",
  "Post-incapacidad",
  "Retorno laboral",
  "Seguimiento",
];

export const TIPO_EVALUACION_LABELS: Record<TipoEvaluacion, string> = {
  Ingreso: "Pre-ingreso (art. 9)",
  Periodica: "Periódica programada (art. 10)",
  "Periodica cambio ocupacion": "Periódica por cambio de ocupación (art. 10)",
  Egreso: "Egreso (art. 11)",
  "Retorno laboral": "Retorno laboral ≥90 días (art. 12)",
  "Post-incapacidad": "Post-incapacidad ≥30 días (art. 13)",
  Seguimiento: "Seguimiento o control (art. 14)",
};

/**
 * Listado completo de 25 peligros / factores de riesgo ocupacional según GTC 45
 * (alineado con sección 6 de HCO_Res1843_Plantilla.xlsx)
 */
export const RIESGOS_GTC45 = [
  "Físico: Ruido",
  "Físico: Iluminación deficiente/excesiva",
  "Físico: Vibraciones",
  "Físico: Temperaturas extremas",
  "Físico: Radiaciones ionizantes",
  "Físico: Radiaciones no ionizantes (UV, soldadura)",
  "Químico: Polvos y fibras",
  "Químico: Gases, vapores y solventes",
  "Químico: Humos metálicos / no metálicos",
  "Químico: Líquidos, nieblas y rocíos",
  "Biológico: Fluidos, virus, bacterias, hongos",
  "Biomecánico: Posturas prolongadas o forzadas",
  "Biomecánico: Movimientos repetitivos",
  "Biomecánico: Manipulación manual de cargas",
  "Biomecánico: Esfuerzo físico",
  "Psicosocial: Carga mental / turnos / estrés",
  "Seguridad: Mecánico (máquinas y herramientas)",
  "Seguridad: Riesgo eléctrico",
  "Seguridad: Locativo",
  "Seguridad: Tecnológico (incendio / explosión)",
  "Seguridad: Conducción / tránsito",
  "Seguridad: Públicos (robos / atracos)",
  "Seguridad: Trabajo en alturas",
  "Seguridad: Espacios confinados",
  "Fenómenos naturales: Sismo, inundación, vendaval",
] as const;

export const EPP_COMUNES = [
  "Ninguno",
  "Casco de seguridad",
  "Gafas de seguridad / monogafas",
  "Protección auditiva (inserción / copa)",
  "Protección respiratoria (tapabocas / respirador)",
  "Guantes de protección",
  "Calzado de seguridad (punta de acero / dieléctrico)",
  "Arnés y línea de vida (alturas)",
  "Ropa de trabajo / overol / chaleco reflectivo",
  "Careta facial / soldadura",
  "Cofia / delantal (alimentos)",
] as const;

export const ENFASIS_OCUPACIONALES = [
  "Trabajo en Alturas",
  "Espacios Confinados",
  "Manipulación de Alimentos",
  "Conducción de Vehículos",
  "Brigada de Emergencias",
  "Manejo Manual de Cargas / Osteomuscular",
  "Riesgo Eléctrico",
  "Exposición a Ruido",
  "Exposición a Químicos",
  "Radiaciones Ionizantes",
  "Trabajo con Pantallas / Visual",
  "Actividades Subacuáticas",
  "Cardiovascular",
  "Vestibular",
  "Actividad Deportiva",
] as const;

export const ANTECEDENTES_FAMILIARES_CATALOGO = [
  { key: "asma", label: "Asma" },
  { key: "cancer", label: "Cáncer" },
  { key: "diabetes", label: "Diabetes" },
  { key: "enfermedad_coronaria", label: "Enfermedad coronaria" },
  { key: "acv", label: "ACV (Accidente cerebrovascular)" },
  { key: "hipertension", label: "Hipertensión arterial (HTA)" },
  { key: "colagenosis", label: "Colagenosis / autoinmunes" },
  { key: "patologias_tiroideas", label: "Patologías tiroideas" },
  { key: "otros", label: "Otros antecedentes familiares" },
] as const;

export const METODOS_PLANIFICACION = [
  "Barrera",
  "Inyectable",
  "Subdérmico",
  "Intrauterino",
  "Anticonceptivos",
  "Otros",
] as const;

export const AREAS_CRITERIOS_EMPRESA = [
  { key: "laboratorios", label: "Laboratorios clínicos" },
  { key: "audiometria", label: "Audiometría" },
  { key: "optometria", label: "Optometría / Visiometría" },
  { key: "electrocardiograma", label: "Electrocardiograma (EKG)" },
  { key: "espirometria", label: "Espirometría" },
  { key: "osteomuscular", label: "Examen físico — Osteomuscular" },
  { key: "cardiovascular", label: "Examen físico — Cardiovascular" },
  { key: "alturas", label: "Criterio Trabajo en Alturas" },
] as const;

export const CONCEPTOS_APTITUD = [
  "Apto para el cargo sin restricciones",
  "Apto sin restricciones",
  "Apto con recomendaciones",
  "Apto con restricciones",
  "Aplazado (requiere estudios o valoración complementaria)",
  "No apto para el cargo",
  "Puede continuar laborando sin restricciones",
  "Puede continuar con recomendaciones",
  "Puede continuar con restricciones",
  "Requiere reubicación o ajuste del puesto",
  "Egreso: sin hallazgos patológicos relevantes",
  "Egreso: con hallazgos — requiere remisión a EPS",
  "Egreso: hallazgos sugestivos de enfermedad laboral — remitir a EPS/ARL",
  "Puede reintegrarse sin restricciones",
  "Reintegro con recomendaciones",
  "Reintegro con restricciones",
  "Reintegro con reubicación o readaptación",
  "Reintegro aplazado",
  "Se levantan las restricciones",
  "Se mantienen las restricciones",
  "Se modifican las restricciones",
  "Continúa en seguimiento",
  "Requiere nuevo control",
] as const;

export const CIE10_FRECUENTES = CATALOGO_CIE10_RES1843;

/**
 * 16 exposiciones a riesgos en trabajos anteriores o actual (Sección 4 AUTORREPORTE Excel)
 */
export const EXPOSICIONES_PREVIAS_EXCEL = [
  { key: "ruido", label: "Ruido" },
  { key: "vibraciones", label: "Vibraciones" },
  { key: "temperaturas_extremas", label: "Temperaturas extremas" },
  { key: "radiaciones", label: "Radiaciones" },
  { key: "polvos_fibras", label: "Polvos / fibras" },
  { key: "quimicos", label: "Químicos (solventes, gases, vapores)" },
  { key: "biologicos", label: "Biológicos (fluidos, microorganismos)" },
  { key: "cargas_pesadas", label: "Levantamiento de cargas pesadas" },
  { key: "movimientos_repetitivos", label: "Movimientos repetitivos" },
  { key: "posturas_prolongadas", label: "Posturas prolongadas / forzadas" },
  { key: "trabajo_alturas", label: "Trabajo en alturas" },
  { key: "espacios_confinados", label: "Espacios confinados" },
  { key: "conduccion", label: "Conducción de vehículos" },
  { key: "turnos_nocturnos", label: "Turnos nocturnos" },
  { key: "estres_psicosocial", label: "Estrés laboral / psicosocial" },
  { key: "riesgo_electrico", label: "Riesgo eléctrico" },
] as const;

export const TIPOS_SOPORTE_CLINICO = [
  "Paraclínico / Laboratorio externo",
  "Optometría / Audiometría / Espirometría",
  "Incapacidad / Restricción vigente",
  "Consentimiento informado firmado",
  "Perfil del cargo / Matriz de peligros",
  "Historia clínica / Epicrisis previa",
  "Otro soporte",
] as const;

/**
 * 16 síntomas del autorreporte del trabajador (Sección 10 de AUTORREPORTE en Excel)
 */
export const SINTOMAS_AUTORREPORTE = [
  { key: "cefalea", label: "Dolor de cabeza frecuente" },
  { key: "mareo_vertigo", label: "Mareo o vértigo" },
  { key: "vision_borrosa", label: "Visión borrosa o cansancio visual" },
  { key: "hipoacusia_tinnitus", label: "Disminución auditiva o zumbido" },
  { key: "tos_disnea", label: "Tos o dificultad para respirar" },
  { key: "dolor_pecho", label: "Dolor en el pecho o palpitaciones" },
  { key: "acidez_abdominal", label: "Acidez o dolor abdominal" },
  { key: "dolor_espalda_cuello", label: "Dolor de espalda o cuello" },
  { key: "parestesias_manos", label: "Dolor u hormigueo en manos" },
  { key: "dolor_articular", label: "Dolor en hombros, codos o rodillas" },
  { key: "piel_prurito", label: "Problemas de piel (brotes, picazón)" },
  { key: "alteraciones_sueno", label: "Alteraciones del sueño" },
  { key: "ansiedad_estres", label: "Ansiedad, tristeza o estrés" },
  { key: "fatiga", label: "Cansancio excesivo" },
  { key: "varices_edema", label: "Várices o hinchazón de piernas" },
  { key: "urinarios", label: "Molestias urinarias" },
] as const;

export const SISTEMAS_REVISION = [
  { key: "cabeza", label: "Cabeza" },
  { key: "oidos", label: "Oídos" },
  { key: "ojos", label: "Ojos" },
  { key: "nariz", label: "Nariz" },
  { key: "boca", label: "Boca" },
  { key: "garganta", label: "Garganta" },
  { key: "cuello", label: "Cuello" },
  { key: "endocrino", label: "Endocrino" },
  { key: "circulatorio", label: "Circulatorio" },
  { key: "respiratorio", label: "Respiratorio" },
  { key: "gastrointestinal", label: "Gastrointestinal" },
  { key: "genitourinario", label: "Genitourinario" },
  { key: "osteomuscular", label: "Osteomuscular" },
  { key: "nervioso", label: "Nervioso" },
  { key: "psiquiatrico", label: "Psiquiátrico" },
  { key: "piel_anexos", label: "Piel y anexos" },
] as const;

export const SISTEMAS_EXAMEN_FISICO_LABELS: Record<string, string> = {
  cabeza_cara: "Cabeza y cara",
  ojos: "Ojos",
  oidos: "Oídos",
  nariz: "Nariz",
  boca_orofaringe: "Boca y orofaringe",
  cuello_tiroides: "Cuello y tiroides",
  torax_mamas: "Tórax y mamas",
  corazon: "Corazón",
  pulmones: "Pulmones",
  cardiopulmonar: "Cardiopulmonar",
  abdomen: "Abdomen",
  region_inguinal: "Región inguinal / hernias",
  genitourinario_inguinal: "Genitourinario",
  columna_vertebral: "Columna vertebral",
  columna_extremidades: "Columna y extremidades",
  miembros_superiores: "Miembros superiores",
  miembros_inferiores: "Miembros inferiores",
  vascular_periferico: "Vascular periférico",
  neurologico: "Neurológico",
  estado_mental: "Estado mental",
  marcha_equilibrio: "Marcha y equilibrio",
  piel_faneras: "Piel y faneras",
};

const DEFAULT_SINTOMAS: Record<string, "No" | "Sí"> = Object.fromEntries(
  SINTOMAS_AUTORREPORTE.map((s) => [s.key, "No"])
);

const DEFAULT_EXPOSICIONES: Record<string, { expuesto: "No" | "Sí"; anios: string }> =
  Object.fromEntries(
    EXPOSICIONES_PREVIAS_EXCEL.map((e) => [e.key, { expuesto: "No", anios: "" }])
  );

export const DEFAULT_AUTORREPORTE: DatosAutorreporte = {
  datos_personales_reportados: {
    telefono: "",
    email: "",
    direccion: "",
    ciudad_residencia: "",
    estrato: "3",
    etnia: "Ninguno",
    dominancia: "Diestro",
    contacto_emergencia: "",
    parentesco_emergencia: "",
  },
  fecha_ingreso_cargo: "",
  descripcion_tareas_actuales: "",
  primer_empleo: false,
  historia_laboral: [
    {
      empresa: "",
      cargo: "",
      actividad_economica: "",
      tiempo: "",
      riesgos: [],
      epp: [],
    },
  ],
  exposiciones_riesgos_anios: DEFAULT_EXPOSICIONES,
  accidentes_trabajo: { tiene: "No", detalle: "", verificacion: "Verificado" },
  enfermedad_laboral: { tiene: "No", detalle: "", verificacion: "Verificado" },
  incapacidades_ultimo_anio: { tiene: "No", detalle: "", verificacion: "Verificado" },
  antecedentes_personales: {
    patologicos: { tiene: "No", detalle: "", verificacion: "Verificado" },
    quirurgicos: { tiene: "No", detalle: "", verificacion: "Verificado" },
    traumaticos: { tiene: "No", detalle: "", verificacion: "Verificado" },
    farmacologicos: { tiene: "No", detalle: "", verificacion: "Verificado" },
    alergicos: { tiene: "No", detalle: "", verificacion: "Verificado" },
    hospitalizaciones: { tiene: "No", detalle: "", verificacion: "Verificado" },
    salud_mental: { tiene: "No", detalle: "", verificacion: "Verificado" },
    transfusiones: { tiene: "No", detalle: "", verificacion: "Verificado" },
    fobias: { tiene: "No", detalle: "", verificacion: "Verificado" },
    otros: { tiene: "No", detalle: "", verificacion: "Verificado" },
  },
  antecedentes_familiares: { tiene: "No", detalle: "", verificacion: "Verificado" },
  antecedentes_familiares_detalle: Object.fromEntries(
    ANTECEDENTES_FAMILIARES_CATALOGO.map((f) => [
      f.key,
      { tiene: "No" as const, detalle: "", verificacion: "Verificado" as const },
    ])
  ),
  gineco_obstetricos: {
    menarquia: "",
    ciclos: "Regulares",
    fum: "",
    gestaciones: "0",
    partos: "0",
    abortos: "0",
    cesareas: "0",
    legrados: "0",
    ectopicos: "0",
    vivos: "0",
    planifica: "No",
    metodo_planificacion: "Barrera",
    citologia_realizada: "No",
    ultima_citologia: "",
    resultado_citologia: "Normal",
    mamografia: "No",
    resultado_mamografia: "",
    gestacion_actual: "No",
  },
  actividad_fisica_detalle: {
    manual: { tiene: "No", detalle: "" },
    deportes: { tiene: "No", detalle: "" },
    deportes_choque: { tiene: "No", detalle: "" },
    oficios_domesticos: { tiene: "No", detalle: "" },
  },
  habitos: {
    tabaco: "No",
    tabaco_detalle: "",
    cigarrillos_dia: "",
    anios_fumando: "",
    vaper: "No",
    vaper_detalle: "",
    alcohol: "No consume",
    alcohol_detalle: "",
    spa: "No",
    spa_detalle: "",
    actividad_fisica: "No",
    actividad_frecuencia: "",
    horas_sueno: "7",
    pasatiempos: "",
  },
  vacunas: {
    tetanos: "No sabe",
    tetanos_dosis1: false,
    tetanos_dosis2: false,
    tetanos_fecha_dosis3: "",
    fiebre_amarilla: "No sabe",
    fiebre_amarilla_fecha: "",
    hepatitis_b: "No sabe",
    hepatitis_c: "No sabe",
    influenza: "No sabe",
    covid19: "Completo",
    sarampion_rubeola: "No sabe",
  },
  sintomas_actuales: DEFAULT_SINTOMAS,
  consentimiento_veracidad: false,
  consentimiento_evaluacion: false,
  consentimiento_datos: false,
  consentimiento_aceptado: false,
  firma_trabajador: "",
  observaciones_trabajador: "",
};

const EXAMEN_FISICO_COMUN: DatosClinicos["examen_fisico"] = {
  cabeza_cara: {
    estado: "Normal",
    hallazgo: "Normocéfalo, sin lesiones ni masas palpables.",
  },
  ojos: {
    estado: "Normal",
    hallazgo: "Pupilas isocóricas normorreactivas, conjuntivas normocrómicas.",
  },
  oidos: {
    estado: "Normal",
    hallazgo: "Conductos auditivos permeables, membranas timpánicas íntegras.",
  },
  nariz: {
    estado: "Normal",
    hallazgo: "Fosas nasales permeables, tabique central, mucosa normocrómica.",
  },
  boca_orofaringe: {
    estado: "Normal",
    hallazgo: "Mucosa oral húmeda, orofaringe sin eritema ni exudados.",
  },
  cuello_tiroides: {
    estado: "Normal",
    hallazgo: "Móvil, simétrico, sin adenopatías ni bocio palpable.",
  },
  corazon: {
    estado: "Normal",
    hallazgo: "Ruidos cardíacos rítmicos, bien timbrados, sin soplos.",
  },
  pulmones: {
    estado: "Normal",
    hallazgo: "Murmullo vesicular conservado bilateralmente, sin sobreagregados.",
  },
  abdomen: {
    estado: "Normal",
    hallazgo: "Blando, depresible, no doloroso, sin masas ni megalias.",
  },
  region_inguinal: {
    estado: "Normal",
    hallazgo: "Sin hernias ni adenopatías inguinales palpables.",
  },
  columna_vertebral: {
    estado: "Normal",
    hallazgo: "Alineada, curvaturas fisiológicas conservadas, sin dolor a la palpación.",
  },
  miembros_superiores: {
    estado: "Normal",
    hallazgo: "Simétricos, arcos articulares completos, fuerza 5/5 distal y proximal.",
  },
  miembros_inferiores: {
    estado: "Normal",
    hallazgo: "Simétricos, movilidad completa, fuerza 5/5, sin edemas.",
  },
  vascular_periferico: {
    estado: "Normal",
    hallazgo: "Pulsos distales simétricos, llenado capilar <2 s, sin várices complicadas.",
  },
  neurologico: {
    estado: "Normal",
    hallazgo: "Pares craneales conservados, sensibilidad y reflejos osteotendinosos normales.",
  },
  estado_mental: {
    estado: "Normal",
    hallazgo: "Alerta, orientado en persona, tiempo y espacio, afecto modulante.",
  },
  marcha_equilibrio: {
    estado: "Normal",
    hallazgo: "Marcha eutáxica independiente, equilibrio estático y dinámico conservados.",
  },
  piel_faneras: {
    estado: "Normal",
    hallazgo: "Íntegra, normohidratada, sin lesiones activas.",
  },
};

export const EXAMEN_FISICO_POR_SEXO: Record<Sexo, DatosClinicos["examen_fisico"]> = {
  M: {
    ...EXAMEN_FISICO_COMUN,
    torax_mamas: {
      estado: "Normal",
      hallazgo: "Tórax simétrico normoexpansible, sin alteraciones.",
    },
    genitourinario_inguinal: {
      estado: "Normal",
      hallazgo: "Puñopercusión renal negativa, genitales externos sin alteraciones referidas.",
    },
  },
  F: {
    ...EXAMEN_FISICO_COMUN,
    torax_mamas: {
      estado: "Normal",
      hallazgo: "Tórax simétrico normoexpansible; sin masas ni retracciones mamarias referidas.",
    },
    genitourinario_inguinal: {
      estado: "Normal",
      hallazgo: "Puñopercusión renal negativa; sin sintomatología genitourinaria aguda.",
    },
  },
};

export const DEFAULT_CLINICAL_DATA: DatosClinicos = {
  info_cargo: {
    area: "",
    jornada: "Diurna",
    horas_dia: "8",
    fecha_ingreso: "",
    antiguedad_anios: "",
    perfil_cargo_recibido: "Sí",
    matriz_peligros_recibida: "Sí",
    funciones_tareas: "",
  },
  riesgos_cargo_actual: [],
  riesgos_cargo_detalle: {},
  epp_cargo_actual: [],
  motivo_consulta: "Evaluación médica ocupacional programada según Resolución 1843 de 2025.",
  signos_vitales: {
    peso_kg: "",
    talla_cm: "",
    perimetro_abdominal_cm: "",
    ta_sistolica: "",
    ta_diastolica: "",
    fc_lpm: "",
    fr_rpm: "",
    sato2_pct: "",
    temperatura_c: "",
    lateralidad: "Derecho",
  },
  revision_sistemas: Object.fromEntries(
    SISTEMAS_REVISION.map((s) => [s.key, "Niega"])
  ),
  examen_fisico: EXAMEN_FISICO_POR_SEXO.M,
  maniobras: {
    phalen: "Negativo",
    tinel: "Negativo",
    finkelstein: "Negativo",
    lasegue: "Negativo",
    romberg: "Negativo",
    adams: "Negativo",
    jobe_neer: "Negativo",
    cozen: "Negativo",
  },
  anexos: {
    alturas: {
      estado: "Normal",
      vertigo_equilibrio: "Normal, niega vértigo o miedo a las alturas",
      romberg: "Negativo (normal)",
      observaciones: "Sin contraindicaciones clínicas para trabajo en alturas.",
    },
    osteomuscular: {
      estado: "Normal",
      columna: "Normal, curvaturas fisiológicas conservadas, Adams negativo",
      phalen_tinel: "Negativos bilateralmente",
      fuerza_movilidad: "Conservada 5/5, arcos articulares completos sin dolor",
      observaciones: "Examen osteomuscular dentro de límites normales.",
    },
  },
  optometria_detalle: {
    lejos_od: "20/20",
    lejos_oi: "20/20",
    cerca_od: "20/20",
    cerca_oi: "20/20",
    usa_correccion: "No",
    vision_cromatica: "Normal",
    estereopsis: "Normal",
  },
  paraclinicos: [
    { nombre: "Optometría / Visiometría", realizado: false, resultado: "No realizado", hallazgos: "", consentimiento: "No aplica" },
    { nombre: "Audiometría", realizado: false, resultado: "No realizado", hallazgos: "", consentimiento: "No aplica" },
    { nombre: "Espirometría", realizado: false, resultado: "No realizado", hallazgos: "", consentimiento: "No aplica" },
    { nombre: "Cuadro Hemático", realizado: false, resultado: "No realizado", hallazgos: "", consentimiento: "No aplica" },
    { nombre: "Glicemia", realizado: false, resultado: "No realizado", hallazgos: "", consentimiento: "No aplica" },
    { nombre: "Perfil Lipídico", realizado: false, resultado: "No realizado", hallazgos: "", consentimiento: "No aplica" },
    { nombre: "Creatinina", realizado: false, resultado: "No realizado", hallazgos: "", consentimiento: "No aplica" },
    { nombre: "Parcial de Orina", realizado: false, resultado: "No realizado", hallazgos: "", consentimiento: "No aplica" },
    { nombre: "KOH de uñas / Coprológico", realizado: false, resultado: "No realizado", hallazgos: "", consentimiento: "No aplica" },
    { nombre: "Frotis de garganta", realizado: false, resultado: "No realizado", hallazgos: "", consentimiento: "No aplica" },
    { nombre: "Rx de tórax", realizado: false, resultado: "No realizado", hallazgos: "", consentimiento: "No aplica" },
    { nombre: "Electrocardiograma", realizado: false, resultado: "No realizado", hallazgos: "", consentimiento: "No aplica" },
    { nombre: "Prueba psicotécnica / psicológica", realizado: false, resultado: "No realizado", hallazgos: "", consentimiento: "No aplica" },
    { nombre: "Prueba de equilibrio / vértigo", realizado: false, resultado: "No realizado", hallazgos: "", consentimiento: "No aplica" },
    { nombre: "Alcohol y SPA (solo si justificado, art. 24)", realizado: false, resultado: "No realizado", hallazgos: "", consentimiento: "No aplica" },
  ],
  diagnosticos: [
    {
      codigo: "Z100",
      descripcion: "Examen de salud ocupacional sin hallazgos patológicos",
      tipo: "Principal",
      impresion_tipo: "Confirmado nuevo",
      origen: "Común",
      sistema_revisar: "Cabeza y cara",
    },
  ],
  otros_diagnosticos_texto: "",
  concepto_aptitud: "Apto para el cargo sin restricciones",
  enfasis: [],
  concepto_por_enfasis: {},
  recomendaciones:
    "Usar de forma adecuada y permanente los EPP definidos en la matriz de peligros. Realizar pausas activas e higiene postural.",
  recomendaciones_medicas:
    "Mantener estilos de vida saludables y asistir a controles periódicos con su EPS.",
  recomendaciones_generales: [
    "Realizar pausas activas durante la jornada laboral.",
    "Usar de forma adecuada y permanente los EPP definidos en la matriz de peligros.",
  ],
  restricciones: "Sin restricciones.",
  temporalidad_restricciones: "NO APLICA",
  fecha_revaloracion: "",
  requiere_seguimiento: "No",
  detalle_seguimiento: "",
  remisiones: [],
  observaciones_remision: "",
  sve: [],
  analisis_tratamiento: "",
  firma_trabajador: "",
};

export function getDefaultClinicalData(sexo: Sexo = "M"): DatosClinicos {
  return {
    ...structuredClone(DEFAULT_CLINICAL_DATA),
    examen_fisico: structuredClone(
      EXAMEN_FISICO_POR_SEXO[sexo] ?? EXAMEN_FISICO_POR_SEXO.M
    ),
  };
}

// ============================================================================
// FUNCIONES PURAS DE CÁLCULO EN TIEMPO REAL
// ============================================================================

export function calcularEdad(
  fechaNac: string | Date | null | undefined,
  referencia: Date = new Date()
): number | null {
  if (!fechaNac) return null;

  let birth: Date;
  if (fechaNac instanceof Date) {
    birth = fechaNac;
  } else {
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(fechaNac.trim());
    if (match) {
      birth = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    } else {
      birth = new Date(fechaNac);
    }
  }

  if (Number.isNaN(birth.getTime())) return null;

  let edad = referencia.getFullYear() - birth.getFullYear();
  const mesDiff = referencia.getMonth() - birth.getMonth();
  if (
    mesDiff < 0 ||
    (mesDiff === 0 && referencia.getDate() < birth.getDate())
  ) {
    edad--;
  }

  return edad >= 0 ? edad : null;
}

export interface ResultadoIMC {
  imc: number;
  clasificacion: string;
  colorClass: string;
}

export function calcularIMC(
  pesoKg: number | string | null | undefined,
  tallaCm: number | string | null | undefined
): ResultadoIMC | null {
  const peso = typeof pesoKg === "string" ? parseFloat(pesoKg) : pesoKg;
  const tallaRaw = typeof tallaCm === "string" ? parseFloat(tallaCm) : tallaCm;

  if (!peso || !tallaRaw || peso <= 0 || tallaRaw <= 0) return null;

  const tallaM = tallaRaw > 3 ? tallaRaw / 100 : tallaRaw;
  if (tallaM <= 0) return null;

  const imc = Math.round((peso / (tallaM * tallaM)) * 10) / 10;

  if (imc < 18.5) {
    return {
      imc,
      clasificacion: "Bajo peso",
      colorClass: "bg-amber-100 text-amber-800 border-amber-200",
    };
  }
  if (imc < 25) {
    return {
      imc,
      clasificacion: "Normal",
      colorClass: "bg-emerald-100 text-emerald-800 border-emerald-200",
    };
  }
  if (imc < 30) {
    return {
      imc,
      clasificacion: "Sobrepeso",
      colorClass: "bg-amber-100 text-amber-800 border-amber-200",
    };
  }
  if (imc < 35) {
    return {
      imc,
      clasificacion: "Obesidad grado I",
      colorClass: "bg-orange-100 text-orange-800 border-orange-200",
    };
  }
  if (imc < 40) {
    return {
      imc,
      clasificacion: "Obesidad grado II",
      colorClass: "bg-red-100 text-red-800 border-red-200",
    };
  }
  return {
    imc,
    clasificacion: "Obesidad grado III",
    colorClass: "bg-red-200 text-red-900 border-red-300",
  };
}

export interface ResultadoTensionAHA {
  categoria: string;
  colorClass: string;
}

export function clasificarTensionAHA(
  sistolica: number | string | null | undefined,
  diastolica: number | string | null | undefined
): ResultadoTensionAHA | null {
  const sis = typeof sistolica === "string" ? parseFloat(sistolica) : sistolica;
  const dia = typeof diastolica === "string" ? parseFloat(diastolica) : diastolica;

  if (!sis || !dia || sis <= 0 || dia <= 0) return null;

  if (sis > 180 || dia > 120) {
    return {
      categoria: "Crisis hipertensiva",
      colorClass: "bg-red-200 text-red-900 border-red-300",
    };
  }
  if (sis >= 140 || dia >= 90) {
    return {
      categoria: "HTA Estadio 2",
      colorClass: "bg-red-100 text-red-800 border-red-200",
    };
  }
  if ((sis >= 130 && sis <= 139) || (dia >= 80 && dia <= 89)) {
    return {
      categoria: "HTA Estadio 1",
      colorClass: "bg-orange-100 text-orange-800 border-orange-200",
    };
  }
  if (sis >= 120 && sis <= 129 && dia < 80) {
    return {
      categoria: "Elevada",
      colorClass: "bg-amber-100 text-amber-800 border-amber-200",
    };
  }
  return {
    categoria: "Normal",
    colorClass: "bg-emerald-100 text-emerald-800 border-emerald-200",
  };
}

/**
 * Genera el resumen legible de exposiciones previas con años acumulados
 * (equivalente a fila 35 de HISTORIA CLINICA en HCO_Res1843_Ejemplo.xlsx).
 */
export function formatearExposicionesPrevias(
  exposiciones?: Record<string, { expuesto: "No" | "Sí"; anios: string }>
): string {
  if (!exposiciones) return "";
  const items: string[] = [];
  for (const exp of EXPOSICIONES_PREVIAS_EXCEL) {
    const val = exposiciones[exp.key];
    if (val?.expuesto === "Sí") {
      const aniosClean = val.anios?.trim();
      items.push(aniosClean ? `${exp.label} (${aniosClean} a)` : exp.label);
    }
  }
  return items.join(", ");
}

/**
 * Calcula la antigüedad en el cargo en años (o meses si < 1 año) desde fecha_ingreso.
 */
export function calcularAntiguedadAnios(
  fechaIngreso?: string | null,
  referencia: Date = new Date()
): string {
  if (!fechaIngreso?.trim()) return "";
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(fechaIngreso.trim());
  const start = match
    ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
    : new Date(fechaIngreso);
  if (Number.isNaN(start.getTime())) return "";

  const diffMs = referencia.getTime() - start.getTime();
  if (diffMs <= 0) return "0 años (Aspirante / Ingreso)";

  const totalMonths = Math.floor(diffMs / (1000 * 60 * 60 * 24 * 30.4375));
  const years = Math.floor(totalMonths / 12);
  const months = totalMonths % 12;

  if (years === 0) return `${months} mes(es)`;
  if (months === 0) return `${years} año(s)`;
  return `${years} año(s) y ${months} mes(es)`;
}
