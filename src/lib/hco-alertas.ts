import type {
  DatosAutorreporte,
  DatosClinicos,
  DiagnosticoCIE10,
  Profesional,
  Sexo,
  TipoEvaluacion,
} from "@/types/hco";
import { calcularIMC, clasificarTensionAHA } from "@/lib/hco-mvp-config";

export interface AlertaClinica {
  id: string;
  nivel: "critica" | "advertencia" | "info";
  mensaje: string;
  codigoSugerido?: string;
}

/**
 * Índice tabáquico en paquetes-año: (cigarrillos/día * años fumando) / 20
 */
export function calcularPaquetesAno(
  cigarrillosDia?: string | number | null,
  aniosFumando?: string | number | null
): number | null {
  const cig =
    typeof cigarrillosDia === "string"
      ? parseFloat(cigarrillosDia)
      : cigarrillosDia;
  const anios =
    typeof aniosFumando === "string" ? parseFloat(aniosFumando) : aniosFumando;

  if (!cig || !anios || cig <= 0 || anios <= 0) return null;
  return Math.round(((cig * anios) / 20) * 10) / 10;
}

/**
 * Clasificación de riesgo cardiometabólico por perímetro abdominal según IDF
 * (Hombres >= 90 cm, Mujeres >= 80 cm)
 */
export function clasificarPerimetroAbdominalIDF(
  perimetroCm?: string | number | null,
  sexo: Sexo = "M"
): { categoria: "Normal" | "Aumentado"; umbral: number; colorClass: string } | null {
  const val =
    typeof perimetroCm === "string" ? parseFloat(perimetroCm) : perimetroCm;
  if (!val || Number.isNaN(val) || val <= 0) return null;

  const umbral = sexo === "F" ? 80 : 90;
  if (val >= umbral) {
    return {
      categoria: "Aumentado",
      umbral,
      colorClass: "bg-amber-100 text-amber-800 border-amber-200",
    };
  }
  return {
    categoria: "Normal",
    umbral,
    colorClass: "bg-emerald-100 text-emerald-800 border-emerald-200",
  };
}

/**
 * Replica exactamente las reglas de la Sección 15 (Alertas Automáticas) de HCO_Res1843_Plantilla.xlsx.
 */
export function generarAlertasClinicas(
  autorreporte: Partial<DatosAutorreporte>,
  clinicos: Partial<DatosClinicos>,
  sexo: Sexo = "M"
): AlertaClinica[] {
  const alertas: AlertaClinica[] = [];
  const sv = clinicos.signos_vitales;
  const ta = clasificarTensionAHA(sv?.ta_sistolica, sv?.ta_diastolica);
  const imc = calcularIMC(sv?.peso_kg, sv?.talla_cm);
  const perim = clasificarPerimetroAbdominalIDF(sv?.perimetro_abdominal_cm, sexo);
  const paqAno = calcularPaquetesAno(
    autorreporte.habitos?.cigarrillos_dia,
    autorreporte.habitos?.anios_fumando
  );

  const tieneAlturas = (clinicos.enfasis ?? []).some((e) =>
    e.toLowerCase().includes("alturas")
  );

  if (ta?.categoria === "Crisis hipertensiva") {
    alertas.push({
      id: "ta-crisis",
      nivel: "critica",
      mensaje: "CRISIS HIPERTENSIVA (>180/120 mmHg): manejo inmediato / remisión a urgencias.",
      codigoSugerido: "I10X",
    });
  } else if (ta?.categoria.startsWith("HTA")) {
    alertas.push({
      id: "ta-hta",
      nivel: "advertencia",
      mensaje: `Tensión arterial en rango de ${ta.categoria}: considere diagnóstico I10X o R030 y seguimiento cardiovascular.`,
      codigoSugerido: "R030",
    });
  }

  if (imc && imc.imc >= 30) {
    alertas.push({
      id: "imc-obesidad",
      nivel: "advertencia",
      mensaje: `IMC ${imc.imc} kg/m² (${imc.clasificacion}): considere E669${
        tieneAlturas ? " y verifique capacidad nominal del arnés para trabajo en alturas" : ""
      }.`,
      codigoSugerido: "E669",
    });
  } else if (imc && imc.imc >= 25) {
    alertas.push({
      id: "imc-sobrepeso",
      nivel: "info",
      mensaje: `IMC ${imc.imc} kg/m² (Sobrepeso): considere E663 y recomendaciones de estilos de vida saludable.`,
      codigoSugerido: "E663",
    });
  }

  if (perim?.categoria === "Aumentado") {
    alertas.push({
      id: "perimetro-idf",
      nivel: "info",
      mensaje: `Perímetro abdominal aumentado (≥${perim.umbral} cm IDF): riesgo cardiometabólico incrementado.`,
    });
  }

  const paraclinicos = clinicos.paraclinicos ?? [];
  const opto = paraclinicos.find((p) => p.nombre.toLowerCase().includes("optometr"));
  const audio = paraclinicos.find((p) => p.nombre.toLowerCase().includes("audiometr"));
  const espiro = paraclinicos.find((p) => p.nombre.toLowerCase().includes("espirometr"));

  if (opto?.resultado === "Anormal") {
    alertas.push({
      id: "opto-anormal",
      nivel: "advertencia",
      mensaje: "Optometría / Visiometría anormal: registre diagnóstico visual (H52x) y remisión correspondiente.",
      codigoSugerido: "H527",
    });
  }

  if (clinicos.optometria_detalle?.vision_cromatica === "Alterada") {
    alertas.push({
      id: "cromatica-alterada",
      nivel: "advertencia",
      mensaje: "Visión cromática alterada: considere H535 según exigencias de seguridad del cargo (eléctrico, conducción).",
      codigoSugerido: "H535",
    });
  }

  if (audio?.resultado === "Anormal") {
    alertas.push({
      id: "audio-anormal",
      nivel: "advertencia",
      mensaje: "Audiometría anormal: considere H833 o H919 e ingreso a SVE auditivo.",
      codigoSugerido: "H919",
    });
  }

  if (espiro?.resultado === "Anormal") {
    alertas.push({
      id: "espiro-anormal",
      nivel: "advertencia",
      mensaje: "Espirometría anormal: considere R942 e ingreso a SVE respiratorio.",
      codigoSugerido: "R942",
    });
  }

  if (paqAno !== null && paqAno >= 10) {
    alertas.push({
      id: "tabaco-paq",
      nivel: "advertencia",
      mensaje: `Índice tabáquico de ${paqAno} paquetes-año (≥10): considere Z720 y valoración con espirometría.`,
      codigoSugerido: "Z720",
    });
  }

  if (sexo === "F" && autorreporte.gineco_obstetricos?.gestacion_actual === "Sí") {
    alertas.push({
      id: "gestacion",
      nivel: "advertencia",
      mensaje: "Gestación actual reportada voluntariamente: evalúe el puesto frente a riesgos para la gestante (Z348 · Res. 1843 arts. 21-22).",
      codigoSugerido: "Z348",
    });
  }

  if (
    autorreporte.accidentes_trabajo?.tiene === "Sí" ||
    autorreporte.enfermedad_laboral?.tiene === "Sí"
  ) {
    alertas.push({
      id: "at-el",
      nivel: "info",
      mensaje: "Antecedente de Accidente de Trabajo o Enfermedad Laboral reportado: verifique secuelas funcionales y restricciones vigentes.",
    });
  }

  const rombergPositivo =
    clinicos.maniobras?.romberg === "Positivo" ||
    clinicos.anexos?.alturas?.estado === "Anormal";

  if (
    tieneAlturas &&
    (rombergPositivo ||
      ta?.categoria.startsWith("HTA") ||
      ta?.categoria === "Crisis hipertensiva")
  ) {
    alertas.push({
      id: "alturas-hallazgo",
      nivel: "critica",
      mensaje: "Énfasis en Trabajo en Alturas con hallazgo clínico (Romberg+/anexo alturas anormal o TA elevada): revise cuidadosamente la aptitud para alturas.",
    });
  }

  return alertas;
}

export const CONCEPTOS_POR_TIPO_EVALUACION: Record<TipoEvaluacion, readonly string[]> = {
  Ingreso: [
    "Apto para el cargo sin restricciones",
    "Apto con recomendaciones",
    "Apto con restricciones",
    "Aplazado (requiere estudios o valoración complementaria)",
    "No apto para el cargo",
  ],
  Periodica: [
    "Puede continuar laborando sin restricciones",
    "Puede continuar con recomendaciones",
    "Puede continuar con restricciones",
    "Requiere reubicación o ajuste del puesto",
    "Aplazado (requiere estudios complementarios)",
  ],
  "Periodica cambio ocupacion": [
    "Puede continuar laborando sin restricciones",
    "Puede continuar con recomendaciones",
    "Puede continuar con restricciones",
    "Requiere reubicación o ajuste del puesto",
    "Aplazado (requiere estudios complementarios)",
  ],
  Egreso: [
    "Egreso: sin hallazgos patológicos relevantes",
    "Egreso: con hallazgos — requiere remisión a EPS",
    "Egreso: hallazgos sugestivos de enfermedad laboral — remitir a EPS/ARL",
  ],
  "Retorno laboral": [
    "Puede reintegrarse sin restricciones",
    "Reintegro con recomendaciones",
    "Reintegro con restricciones",
    "Reintegro con reubicación o readaptación",
    "Reintegro aplazado",
  ],
  "Post-incapacidad": [
    "Puede reintegrarse sin restricciones",
    "Reintegro con recomendaciones",
    "Reintegro con restricciones",
    "Reintegro con reubicación o readaptación",
    "Reintegro aplazado",
  ],
  Seguimiento: [
    "Se levantan las restricciones",
    "Se mantienen las restricciones",
    "Se modifican las restricciones",
    "Continúa en seguimiento",
    "Requiere nuevo control",
  ],
};

/**
 * Sugiere automáticamente el concepto médico ocupacional replicando la fórmula B194 del Excel.
 */
export function sugerirConceptoOcupacional(
  tipoEvaluacion: TipoEvaluacion,
  diagnosticos: DiagnosticoCIE10[],
  restriccionesTexto?: string
): string {
  if (tipoEvaluacion === "Seguimiento") {
    return "Continúa en seguimiento";
  }

  const codigosPatologicos = diagnosticos.filter((d) => {
    const c = (d.codigo || "").trim().toUpperCase();
    return c !== "" && c !== "Z100" && c !== "Z000";
  });

  const tieneRestricciones = Boolean(
    restriccionesTexto &&
      restriccionesTexto.trim() !== "" &&
      !/^(ninguna\.?|sin restricciones\.?|no aplica\.?|-)$/i.test(
        restriccionesTexto.trim()
      )
  );

  const lista = CONCEPTOS_POR_TIPO_EVALUACION[tipoEvaluacion];
  if (tipoEvaluacion === "Egreso") {
    const tieneOrigenLaboral = codigosPatologicos.some(
      (d) => d.origen === "Laboral" || d.origen === "Por establecer"
    );
    if (tieneOrigenLaboral) return lista[2];
    return codigosPatologicos.length > 0 ? lista[1] : lista[0];
  }

  if (tieneRestricciones) return lista[2];
  if (codigosPatologicos.length > 0) return lista[1];
  return lista[0];
}

/**
 * Valida los campos obligatorios pendientes antes de firmar y cerrar la Historia Clínica
 * (equivalente al contador de pendientes B4/E4 de HCO_Res1843_Plantilla.xlsx).
 */
export function validarCamposObligatoriosConsulta(params: {
  tipoEvaluacion: TipoEvaluacion;
  clinicos: DatosClinicos;
  medico?: Profesional | null;
}): string[] {
  const { tipoEvaluacion, clinicos, medico } = params;
  const pendientes: string[] = [];

  const sv = clinicos.signos_vitales;
  if (!sv?.peso_kg?.trim()) pendientes.push("Peso (kg)");
  if (!sv?.talla_cm?.trim()) pendientes.push("Talla (cm)");
  if (!sv?.ta_sistolica?.trim() || !sv?.ta_diastolica?.trim()) {
    pendientes.push("Tensión arterial (sistólica y diastólica)");
  }
  if (!sv?.fc_lpm?.trim()) pendientes.push("Frecuencia cardíaca (FC)");
  if (!sv?.fr_rpm?.trim()) pendientes.push("Frecuencia respiratoria (FR)");

  // Sistemas físicos marcados en Anormal deben tener descripción
  for (const [key, item] of Object.entries(clinicos.examen_fisico ?? {})) {
    if (
      item.estado === "Anormal" &&
      (!item.hallazgo?.trim() || item.hallazgo.trim() === "Sin alteraciones")
    ) {
      pendientes.push(`Hallazgo anormal en examen físico: ${key.replace(/_/g, " ")}`);
    }
  }

  // Paraclínicos anormales deben tener hallazgo
  for (const p of clinicos.paraclinicos ?? []) {
    if (p.resultado === "Anormal" && !p.hallazgos?.trim()) {
      pendientes.push(`Hallazgo de paraclínico anormal: ${p.nombre}`);
    }
  }

  // Al menos 1 diagnóstico CIE-10 válido
  const dxValidos = (clinicos.diagnosticos ?? []).filter(
    (d) => d.codigo && d.codigo.trim() !== ""
  );
  if (dxValidos.length === 0) {
    pendientes.push("Al menos un diagnóstico CIE-10");
  }

  if (!clinicos.concepto_aptitud?.trim()) {
    pendientes.push("Concepto médico ocupacional final");
  }

  if (
    (tipoEvaluacion === "Post-incapacidad" ||
      tipoEvaluacion === "Retorno laboral") &&
    !clinicos.analisis_tratamiento?.trim()
  ) {
    pendientes.push(`Análisis y plan de reintegro (${tipoEvaluacion})`);
  }

  if (
    medico &&
    (!medico.nombre_completo?.trim() ||
      !medico.registro_medico?.trim() ||
      !medico.licencia_sst?.trim())
  ) {
    pendientes.push(
      "Datos completos del médico evaluador (Nombre, RM y Licencia SST en Perfil)"
    );
  }

  return pendientes;
}
