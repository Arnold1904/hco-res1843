/**
 * Catálogo completo e inductivo CIE-10 (Resolución 1843 de 2025)
 * Extraído fielmente de la hoja LISTAS de HCO_Res1843_Plantilla.xlsx (56 códigos + alias Z000).
 * Al seleccionar un CIE-10 se consolidan sin duplicados:
 * - Recomendaciones ocupacionales (van al Certificado y a la HC)
 * - Recomendaciones médicas (van a la Orden de Remisión y a la HC)
 * - Restricciones sugeridas
 * - Especialidad de remisión
 * - Sistema de Vigilancia Epidemiológica (SVE)
 * - Sistema físico o paraclínico a verificar
 */

export interface EntradaCatalogoCIE10 {
  codigo: string;
  descripcion: string;
  sistemaRevisar: string;
  recOcupacional: string;
  recMedica: string;
  restriccion: string;
  remision: string;
  sve: string;
}

export const CATALOGO_CIE10_RES1843: readonly EntradaCatalogoCIE10[] = [
  {
    codigo: "Z100",
    descripcion: "Examen de salud ocupacional sin hallazgos patológicos",
    sistemaRevisar: "Cabeza y cara",
    recOcupacional: "Continuar labores habituales cumpliendo normas del SG-SST.",
    recMedica: "Mantener estilos de vida saludables y controles con su EPS.",
    restriccion: "",
    remision: "",
    sve: "",
  },
  {
    codigo: "Z000",
    descripcion: "Examen médico general (sano / sin patología aparente)",
    sistemaRevisar: "Cabeza y cara",
    recOcupacional: "Continuar labores habituales cumpliendo normas del SG-SST.",
    recMedica: "Mantener estilos de vida saludables y controles con su EPS.",
    restriccion: "",
    remision: "",
    sve: "",
  },
  {
    codigo: "H520",
    descripcion: "Hipermetropía",
    sistemaRevisar: "Optometría",
    recOcupacional: "Uso permanente de corrección óptica durante la jornada. Iluminación adecuada del puesto.",
    recMedica: "Control anual por optometría.",
    restriccion: "",
    remision: "Optometría",
    sve: "SVE visual",
  },
  {
    codigo: "H521",
    descripcion: "Miopía",
    sistemaRevisar: "Optometría",
    recOcupacional: "Uso permanente de corrección óptica durante la jornada, en especial para conducción y tareas de visión lejana.",
    recMedica: "Control anual por optometría.",
    restriccion: "",
    remision: "Optometría",
    sve: "SVE visual",
  },
  {
    codigo: "H522",
    descripcion: "Astigmatismo",
    sistemaRevisar: "Optometría",
    recOcupacional: "Uso permanente de corrección óptica durante la jornada. Pausas visuales en uso de pantallas (regla 20-20-20).",
    recMedica: "Control anual por optometría.",
    restriccion: "",
    remision: "Optometría",
    sve: "SVE visual",
  },
  {
    codigo: "H524",
    descripcion: "Presbicia",
    sistemaRevisar: "Optometría",
    recOcupacional: "Uso de corrección óptica para visión próxima en tareas de lectura y pantallas.",
    recMedica: "Control anual por optometría.",
    restriccion: "",
    remision: "Optometría",
    sve: "SVE visual",
  },
  {
    codigo: "H527",
    descripcion: "Defecto de refracción no especificado",
    sistemaRevisar: "Optometría",
    recOcupacional: "Uso de corrección óptica según prescripción.",
    recMedica: "Valoración y formulación por optometría.",
    restriccion: "",
    remision: "Optometría",
    sve: "SVE visual",
  },
  {
    codigo: "H530",
    descripcion: "Ambliopía",
    sistemaRevisar: "Ojos",
    recOcupacional: "Evaluar exigencia visual del cargo (estereopsis) antes de asignar conducción u operación de maquinaria.",
    recMedica: "Valoración por oftalmología.",
    restriccion: "",
    remision: "Oftalmología",
    sve: "SVE visual",
  },
  {
    codigo: "H535",
    descripcion: "Deficiencia de la visión cromática (discromatopsia)",
    sistemaRevisar: "Ojos",
    recOcupacional: "Evitar tareas cuya seguridad dependa de discriminación de colores (código de colores eléctrico, semáforos, señalización).",
    recMedica: "Informar al trabajador sobre su condición.",
    restriccion: "No realizar tareas que exijan discriminación cromática como factor de seguridad.",
    remision: "Oftalmología",
    sve: "SVE visual",
  },
  {
    codigo: "H110",
    descripcion: "Pterigión",
    sistemaRevisar: "Ojos",
    recOcupacional: "Uso de gafas de seguridad con filtro UV en exposición solar, polvo o viento.",
    recMedica: "Lubricación ocular según formulación.",
    restriccion: "",
    remision: "Oftalmología",
    sve: "SVE visual",
  },
  {
    codigo: "H101",
    descripcion: "Conjuntivitis atópica aguda / alérgica",
    sistemaRevisar: "Ojos",
    recOcupacional: "Uso de protección ocular en exposición a polvos o irritantes.",
    recMedica: "Tratamiento y control por EPS.",
    restriccion: "",
    remision: "Medicina general EPS",
    sve: "",
  },
  {
    codigo: "H833",
    descripcion: "Hipoacusia inducida por ruido (efectos del ruido sobre oído interno)",
    sistemaRevisar: "Audiometría",
    recOcupacional: "Uso obligatorio y permanente de protección auditiva (doble protección si >100 dB). Rotación de tareas para reducir dosis de ruido.",
    recMedica: "Audiometría de control en 6 meses. Evitar exposición a ruido extralaboral.",
    restriccion: "Evitar exposición a ruido >85 dB(A) TWA 8 h sin protección auditiva adecuada.",
    remision: "Otorrinolaringología",
    sve: "SVE auditivo",
  },
  {
    codigo: "H919",
    descripcion: "Hipoacusia no especificada",
    sistemaRevisar: "Audiometría",
    recOcupacional: "Uso de protección auditiva en áreas con ruido >80 dB(A).",
    recMedica: "Audiometría de confirmación tras reposo auditivo de 12 h.",
    restriccion: "",
    remision: "Otorrinolaringología",
    sve: "SVE auditivo",
  },
  {
    codigo: "H931",
    descripcion: "Tinnitus",
    sistemaRevisar: "Oídos",
    recOcupacional: "Uso de protección auditiva en áreas ruidosas.",
    recMedica: "Valoración por otorrinolaringología.",
    restriccion: "",
    remision: "Otorrinolaringología",
    sve: "SVE auditivo",
  },
  {
    codigo: "H612",
    descripcion: "Cerumen impactado",
    sistemaRevisar: "Oídos",
    recOcupacional: "Ninguna para la labor.",
    recMedica: "Lavado de oídos / manejo por EPS y repetir audiometría.",
    restriccion: "",
    remision: "Medicina general EPS",
    sve: "",
  },
  {
    codigo: "I10X",
    descripcion: "Hipertensión esencial (primaria)",
    sistemaRevisar: "Corazón",
    recOcupacional: "Permitir asistencia a controles médicos. Evitar jornadas extendidas y turnos nocturnos consecutivos mientras no esté controlada.",
    recMedica: "Control de cifras tensionales, adherencia a tratamiento, dieta hiposódica y actividad física regular.",
    restriccion: "Mientras no esté controlada (≥160/100 mmHg): no realizar trabajo en alturas ni espacios confinados.",
    remision: "Medicina interna",
    sve: "SVE cardiovascular",
  },
  {
    codigo: "R030",
    descripcion: "Lectura elevada de presión arterial sin diagnóstico de hipertensión",
    sistemaRevisar: "Corazón",
    recOcupacional: "Ninguna específica para la labor.",
    recMedica: "Toma seriada de presión arterial (MAPA o tomas en casa) y control por EPS.",
    restriccion: "",
    remision: "Medicina general EPS",
    sve: "SVE cardiovascular",
  },
  {
    codigo: "E119",
    descripcion: "Diabetes mellitus tipo 2 sin complicaciones",
    sistemaRevisar: "Abdomen",
    recOcupacional: "Permitir horarios regulares de alimentación y asistencia a controles. Uso de calzado de seguridad adecuado.",
    recMedica: "Control glicémico, adherencia a tratamiento, dieta y actividad física. Control por EPS.",
    restriccion: "Si presenta hipoglicemias: no realizar trabajo en alturas ni operar maquinaria peligrosa hasta control.",
    remision: "Medicina interna",
    sve: "SVE cardiovascular",
  },
  {
    codigo: "E785",
    descripcion: "Hiperlipidemia no especificada",
    sistemaRevisar: "Corazón",
    recOcupacional: "Ninguna específica para la labor.",
    recMedica: "Dieta baja en grasas, actividad física, control de perfil lipídico por EPS.",
    restriccion: "",
    remision: "Nutrición",
    sve: "SVE cardiovascular",
  },
  {
    codigo: "E663",
    descripcion: "Sobrepeso",
    sistemaRevisar: "Abdomen",
    recOcupacional: "Participar en programas de estilos de vida saludable de la empresa.",
    recMedica: "Alimentación balanceada y actividad física ≥150 min/semana.",
    restriccion: "",
    remision: "Nutrición",
    sve: "SVE cardiovascular",
  },
  {
    codigo: "E669",
    descripcion: "Obesidad no especificada",
    sistemaRevisar: "Abdomen",
    recOcupacional: "Participar en programas de estilos de vida saludable. Verificar que el arnés y EPP correspondan a su talla y peso.",
    recMedica: "Plan nutricional y de actividad física. Control por EPS.",
    restriccion: "Si IMC ≥40 o peso supera la capacidad del arnés: no realizar trabajo en alturas.",
    remision: "Nutrición",
    sve: "SVE cardiovascular",
  },
  {
    codigo: "E039",
    descripcion: "Hipotiroidismo no especificado",
    sistemaRevisar: "Cuello y tiroides",
    recOcupacional: "Ninguna específica para la labor.",
    recMedica: "Continuar tratamiento y control de TSH por EPS.",
    restriccion: "",
    remision: "Medicina general EPS",
    sve: "",
  },
  {
    codigo: "D509",
    descripcion: "Anemia por deficiencia de hierro",
    sistemaRevisar: "Piel y faneras",
    recOcupacional: "Evitar tareas de alto esfuerzo físico hasta su corrección.",
    recMedica: "Estudio y tratamiento por EPS.",
    restriccion: "",
    remision: "Medicina general EPS",
    sve: "",
  },
  {
    codigo: "J304",
    descripcion: "Rinitis alérgica no especificada",
    sistemaRevisar: "Nariz",
    recOcupacional: "Uso de protección respiratoria en exposición a polvos, humos o vapores irritantes.",
    recMedica: "Tratamiento y control por EPS.",
    restriccion: "",
    remision: "Medicina general EPS",
    sve: "SVE respiratorio",
  },
  {
    codigo: "J459",
    descripcion: "Asma no especificada",
    sistemaRevisar: "Pulmones",
    recOcupacional: "Evitar exposición a sensibilizantes e irritantes respiratorios. Uso de protección respiratoria.",
    recMedica: "Adherencia a tratamiento, portar inhalador de rescate.",
    restriccion: "No exposición a polvos, humos, gases o vapores irritantes sin control.",
    remision: "Neumología",
    sve: "SVE respiratorio",
  },
  {
    codigo: "J449",
    descripcion: "Enfermedad pulmonar obstructiva crónica",
    sistemaRevisar: "Pulmones",
    recOcupacional: "Evitar exposición a material particulado y temperaturas extremas.",
    recMedica: "Cesación de tabaquismo. Control por neumología.",
    restriccion: "No exposición a material particulado, humos ni gases. No trabajo en alturas ni espacios confinados.",
    remision: "Neumología",
    sve: "SVE respiratorio",
  },
  {
    codigo: "R942",
    descripcion: "Resultados anormales en pruebas de función pulmonar",
    sistemaRevisar: "Espirometría",
    recOcupacional: "Uso de protección respiratoria según riesgo.",
    recMedica: "Repetir espirometría y valoración por neumología.",
    restriccion: "",
    remision: "Neumología",
    sve: "SVE respiratorio",
  },
  {
    codigo: "K219",
    descripcion: "Enfermedad del reflujo gastroesofágico sin esofagitis",
    sistemaRevisar: "Abdomen",
    recOcupacional: "Permitir horarios regulares de alimentación.",
    recMedica: "Medidas antirreflujo y control por EPS.",
    restriccion: "",
    remision: "Medicina general EPS",
    sve: "",
  },
  {
    codigo: "K297",
    descripcion: "Gastritis no especificada",
    sistemaRevisar: "Abdomen",
    recOcupacional: "Permitir horarios regulares de alimentación.",
    recMedica: "Dieta fraccionada, evitar irritantes; control por EPS.",
    restriccion: "",
    remision: "Medicina general EPS",
    sve: "",
  },
  {
    codigo: "K409",
    descripcion: "Hernia inguinal unilateral sin obstrucción ni gangrena",
    sistemaRevisar: "Región inguinal / hernias",
    recOcupacional: "Manejo de cargas con ayudas mecánicas.",
    recMedica: "Valoración por cirugía general.",
    restriccion: "No levantar cargas >12,5 kg ni realizar esfuerzos con maniobra de Valsalva hasta corrección quirúrgica.",
    remision: "Cirugía general",
    sve: "SVE osteomuscular",
  },
  {
    codigo: "K429",
    descripcion: "Hernia umbilical sin obstrucción ni gangrena",
    sistemaRevisar: "Abdomen",
    recOcupacional: "Manejo de cargas con ayudas mecánicas.",
    recMedica: "Valoración por cirugía general.",
    restriccion: "No levantar cargas >12,5 kg hasta valoración por cirugía.",
    remision: "Cirugía general",
    sve: "SVE osteomuscular",
  },
  {
    codigo: "M545",
    descripcion: "Lumbago no especificado",
    sistemaRevisar: "Columna vertebral",
    recOcupacional: "Higiene postural, técnica de levantamiento seguro, pausas activas; ayudas mecánicas para cargas.",
    recMedica: "Ejercicios de fortalecimiento de core; control por EPS si persiste.",
    restriccion: "",
    remision: "Fisioterapia",
    sve: "SVE osteomuscular",
  },
  {
    codigo: "M544",
    descripcion: "Lumbago con ciática",
    sistemaRevisar: "Columna vertebral",
    recOcupacional: "Alternar postura sedente/bípeda; uso de ayudas mecánicas.",
    recMedica: "Valoración y manejo por EPS.",
    restriccion: "No levantar cargas >12,5 kg ni flexión repetitiva de tronco por 3 meses o hasta nueva valoración.",
    remision: "Fisiatría",
    sve: "SVE osteomuscular",
  },
  {
    codigo: "M542",
    descripcion: "Cervicalgia",
    sistemaRevisar: "Columna vertebral",
    recOcupacional: "Ajuste ergonómico del puesto (altura de pantalla a nivel de ojos), pausas activas.",
    recMedica: "Ejercicios de estiramiento cervical.",
    restriccion: "",
    remision: "Fisioterapia",
    sve: "SVE osteomuscular",
  },
  {
    codigo: "M419",
    descripcion: "Escoliosis no especificada",
    sistemaRevisar: "Columna vertebral",
    recOcupacional: "Higiene postural y manejo seguro de cargas.",
    recMedica: "Valoración por ortopedia si es estructural.",
    restriccion: "",
    remision: "Ortopedia",
    sve: "SVE osteomuscular",
  },
  {
    codigo: "M751",
    descripcion: "Síndrome del manguito rotatorio",
    sistemaRevisar: "Miembros superiores",
    recOcupacional: "Evitar trabajo con brazos por encima del nivel de hombros; rotación de tareas.",
    recMedica: "Manejo por ortopedia/fisioterapia.",
    restriccion: "No realizar tareas con elevación de brazos >90° ni levantar cargas >5 kg con miembro afectado por 3 meses.",
    remision: "Ortopedia",
    sve: "SVE osteomuscular",
  },
  {
    codigo: "M771",
    descripcion: "Epicondilitis lateral",
    sistemaRevisar: "Miembros superiores",
    recOcupacional: "Pausas activas, rotación de tareas, herramientas de agarre ergonómico.",
    recMedica: "Manejo por EPS/fisioterapia.",
    restriccion: "Evitar movimientos repetitivos de prono-supinación y agarre en fuerza con miembro afectado por 1 mes.",
    remision: "Fisioterapia",
    sve: "SVE osteomuscular",
  },
  {
    codigo: "M770",
    descripcion: "Epicondilitis medial",
    sistemaRevisar: "Miembros superiores",
    recOcupacional: "Pausas activas, rotación de tareas, herramientas ergonómicas.",
    recMedica: "Manejo por EPS/fisioterapia.",
    restriccion: "Evitar flexión repetitiva de muñeca y agarre en fuerza con miembro afectado por 1 mes.",
    remision: "Fisioterapia",
    sve: "SVE osteomuscular",
  },
  {
    codigo: "G560",
    descripcion: "Síndrome del túnel carpiano",
    sistemaRevisar: "Miembros superiores",
    recOcupacional: "Pausas activas cada hora, rotación de tareas, adecuación ergonómica (soporte de muñeca).",
    recMedica: "Valoración por EPS; estudio de neuroconducción.",
    restriccion: "Evitar movimientos repetitivos de flexo-extensión de muñeca y uso de herramientas vibratorias por 3 meses.",
    remision: "Fisiatría",
    sve: "SVE osteomuscular",
  },
  {
    codigo: "M654",
    descripcion: "Tenosinovitis de estiloides radial (De Quervain)",
    sistemaRevisar: "Miembros superiores",
    recOcupacional: "Pausas activas y rotación de tareas.",
    recMedica: "Manejo por EPS/fisioterapia.",
    restriccion: "Evitar movimientos repetitivos de pinza y desviación cubital de muñeca por 1 mes.",
    remision: "Fisioterapia",
    sve: "SVE osteomuscular",
  },
  {
    codigo: "M179",
    descripcion: "Gonartrosis no especificada",
    sistemaRevisar: "Miembros inferiores",
    recOcupacional: "Evitar bipedestación prolongada, cuclillas y subir/bajar escaleras de forma repetitiva.",
    recMedica: "Control de peso, fortalecimiento muscular.",
    restriccion: "No realizar tareas en cuclillas ni ascenso repetitivo de escaleras.",
    remision: "Ortopedia",
    sve: "SVE osteomuscular",
  },
  {
    codigo: "M796",
    descripcion: "Dolor en miembro",
    sistemaRevisar: "Miembros inferiores",
    recOcupacional: "Pausas activas.",
    recMedica: "Estudio por EPS si persiste.",
    restriccion: "",
    remision: "Medicina general EPS",
    sve: "SVE osteomuscular",
  },
  {
    codigo: "I839",
    descripcion: "Venas varicosas de miembros inferiores sin úlcera ni inflamación",
    sistemaRevisar: "Vascular periférico",
    recOcupacional: "Alternar postura sentado/de pie, pausas activas con movilización de miembros inferiores.",
    recMedica: "Uso de medias de gradiente según formulación.",
    restriccion: "",
    remision: "Cirugía vascular",
    sve: "",
  },
  {
    codigo: "L309",
    descripcion: "Dermatitis no especificada",
    sistemaRevisar: "Piel y faneras",
    recOcupacional: "Uso de guantes adecuados y cremas de barrera; evitar contacto con irritantes.",
    recMedica: "Tratamiento por EPS.",
    restriccion: "",
    remision: "Dermatología",
    sve: "",
  },
  {
    codigo: "L240",
    descripcion: "Dermatitis de contacto irritativa debida a detergentes",
    sistemaRevisar: "Piel y faneras",
    recOcupacional: "Uso de guantes de nitrilo; sustitución de productos irritantes si es posible.",
    recMedica: "Tratamiento por EPS.",
    restriccion: "Evitar contacto directo con detergentes/irritantes hasta resolución.",
    remision: "Dermatología",
    sve: "",
  },
  {
    codigo: "B351",
    descripcion: "Tiña de las uñas (onicomicosis)",
    sistemaRevisar: "Piel y faneras",
    recOcupacional: "En manipuladores de alimentos: uso de guantes durante la manipulación.",
    recMedica: "Tratamiento antimicótico por EPS.",
    restriccion: "",
    remision: "Medicina general EPS",
    sve: "",
  },
  {
    codigo: "G439",
    descripcion: "Migraña no especificada",
    sistemaRevisar: "Neurológico",
    recOcupacional: "Iluminación adecuada, evitar deslumbramientos, pausas.",
    recMedica: "Manejo por EPS.",
    restriccion: "",
    remision: "Medicina general EPS",
    sve: "",
  },
  {
    codigo: "G409",
    descripcion: "Epilepsia no especificada",
    sistemaRevisar: "Neurológico",
    recOcupacional: "Conocimiento de primeros auxilios por compañeros de área.",
    recMedica: "Adherencia a tratamiento; control por neurología.",
    restriccion: "No trabajo en alturas, espacios confinados, conducción de vehículos ni operación de maquinaria peligrosa.",
    remision: "Neurología",
    sve: "",
  },
  {
    codigo: "F419",
    descripcion: "Trastorno de ansiedad no especificado",
    sistemaRevisar: "Estado mental",
    recOcupacional: "Intervención en factores de riesgo psicosocial; participar en programa de bienestar.",
    recMedica: "Valoración y manejo por psicología.",
    restriccion: "",
    remision: "Psicología",
    sve: "SVE psicosocial",
  },
  {
    codigo: "F329",
    descripcion: "Episodio depresivo no especificado",
    sistemaRevisar: "Estado mental",
    recOcupacional: "Intervención en factores de riesgo psicosocial; seguimiento por SST.",
    recMedica: "Valoración por psicología/psiquiatría.",
    restriccion: "",
    remision: "Psiquiatría",
    sve: "SVE psicosocial",
  },
  {
    codigo: "G470",
    descripcion: "Trastornos del inicio y del mantenimiento del sueño (insomnio)",
    sistemaRevisar: "Estado mental",
    recOcupacional: "Evitar turnos nocturnos rotativos mientras persista.",
    recMedica: "Higiene del sueño; valoración por EPS.",
    restriccion: "",
    remision: "Medicina general EPS",
    sve: "SVE psicosocial",
  },
  {
    codigo: "Z720",
    descripcion: "Problemas relacionados con el uso del tabaco",
    sistemaRevisar: "Pulmones",
    recOcupacional: "Participar en programa de prevención de consumo de tabaco.",
    recMedica: "Programa de cesación de tabaquismo.",
    restriccion: "",
    remision: "Medicina general EPS",
    sve: "",
  },
  {
    codigo: "K020",
    descripcion: "Caries dental limitada al esmalte",
    sistemaRevisar: "Boca y orofaringe",
    recOcupacional: "Ninguna para la labor.",
    recMedica: "Valoración y tratamiento por odontología.",
    restriccion: "",
    remision: "Odontología",
    sve: "",
  },
  {
    codigo: "Z348",
    descripcion: "Supervisión de otros embarazos normales",
    sistemaRevisar: "Abdomen",
    recOcupacional: "Evaluar puesto frente a riesgos para la gestación (químicos, biológicos, radiaciones, cargas, alturas).",
    recMedica: "Control prenatal por EPS.",
    restriccion: "No trabajo en alturas, no levantar cargas >10 kg, no exposición a químicos teratógenos ni radiaciones ionizantes durante la gestación.",
    remision: "Ginecología",
    sve: "",
  },
  {
    codigo: "Z880",
    descripcion: "Historia personal de alergia a penicilina",
    sistemaRevisar: "Piel y faneras",
    recOcupacional: "Ninguna para la labor.",
    recMedica: "Informar alergia en toda atención médica.",
    restriccion: "",
    remision: "",
    sve: "",
  },
  {
    codigo: "S699",
    descripcion: "Traumatismo de la muñeca y de la mano, no especificado (secuela)",
    sistemaRevisar: "Miembros superiores",
    recOcupacional: "Adecuar tareas según capacidad funcional.",
    recMedica: "Rehabilitación por EPS/ARL.",
    restriccion: "Evitar agarre en fuerza con mano afectada hasta nueva valoración.",
    remision: "Fisiatría",
    sve: "SVE osteomuscular",
  },
  {
    codigo: "T905",
    descripcion: "Secuelas de traumatismo intracraneal",
    sistemaRevisar: "Neurológico",
    recOcupacional: "Adecuar tareas según capacidad funcional.",
    recMedica: "Control por neurología.",
    restriccion: "No trabajo en alturas ni espacios confinados hasta valoración por neurología.",
    remision: "Neurología",
    sve: "",
  },
];

export interface ConductaConsolidadaCIE10 {
  recomendacionesOcupacionales: string[];
  recomendacionesMedicas: string[];
  restricciones: string[];
  remisiones: string[];
  sve: string[];
  sistemasRevisar: string[];
}

export function buscarCIE10PorCodigo(
  codigo: string
): EntradaCatalogoCIE10 | undefined {
  const clean = codigo.trim().toUpperCase();
  return CATALOGO_CIE10_RES1843.find((d) => d.codigo === clean);
}

/**
 * Consolida sin duplicados las recomendaciones ocupacionales, médicas, restricciones,
 * especialidades de remisión y SVE para una lista de códigos CIE-10, replicando
 * exactamente las fórmulas SUMPRODUCT/TEXTJOIN de HCO_Res1843_Plantilla.xlsx.
 */
export function consolidarConductaPorDiagnosticos(
  codigos: string[]
): ConductaConsolidadaCIE10 {
  const recOc = new Set<string>();
  const recMe = new Set<string>();
  const restr = new Set<string>();
  const remis = new Set<string>();
  const sveSet = new Set<string>();
  const sistemas = new Set<string>();

  for (const raw of codigos) {
    const entry = buscarCIE10PorCodigo(raw);
    if (!entry) continue;

    if (
      entry.recOcupacional &&
      entry.recOcupacional !== "-" &&
      !entry.recOcupacional.startsWith("Ninguna")
    ) {
      recOc.add(entry.recOcupacional);
    }
    if (entry.recMedica && entry.recMedica !== "-") {
      recMe.add(entry.recMedica);
    }
    if (entry.restriccion && entry.restriccion !== "-") {
      restr.add(entry.restriccion);
    }
    if (entry.remision && entry.remision !== "-") {
      remis.add(entry.remision);
    }
    if (entry.sve && entry.sve !== "-") {
      sveSet.add(entry.sve);
    }
    if (entry.sistemaRevisar && entry.sistemaRevisar !== "-") {
      sistemas.add(entry.sistemaRevisar);
    }
  }

  return {
    recomendacionesOcupacionales: Array.from(recOc),
    recomendacionesMedicas: Array.from(recMe),
    restricciones: Array.from(restr),
    remisiones: Array.from(remis),
    sve: Array.from(sveSet),
    sistemasRevisar: Array.from(sistemas),
  };
}
