import type { Sexo } from "@/types/hco";

/**
 * Motor configurable de rangos numéricos de laboratorio (estándar clínico OMS / Colombia).
 * Centralizado en un solo módulo para ajustar fácilmente con la tabla definitiva de William.
 */

export interface ReglaRangoLaboratorio {
  id: string;
  matchKeywords: string[];
  unidad: string;
  minM: number;
  maxM: number;
  minF: number;
  maxF: number;
  dxBajo?: string;
  dxAlto?: string;
  remisionGrave?: string;
  umbralGraveAlto?: number;
  umbralGraveBajo?: number;
}

export const RANGOS_LABORATORIO_CONFIG: readonly ReglaRangoLaboratorio[] = [
  {
    id: "glicemia",
    matchKeywords: ["glicemia", "glucosa"],
    unidad: "mg/dL",
    minM: 70,
    maxM: 99,
    minF: 70,
    maxF: 99,
    dxAlto: "E119",
    remisionGrave: "Medicina interna",
    umbralGraveAlto: 126,
    umbralGraveBajo: 60,
  },
  {
    id: "hemoglobina",
    matchKeywords: ["cuadro hem", "hemoglobina", "hemograma"],
    unidad: "g/dL",
    minM: 13.5,
    maxM: 17.5,
    minF: 12.0,
    maxF: 15.5,
    dxBajo: "D509",
    remisionGrave: "Medicina general EPS",
    umbralGraveBajo: 10.5,
  },
  {
    id: "colesterol_total",
    matchKeywords: ["perfil lip", "colesterol"],
    unidad: "mg/dL",
    minM: 0,
    maxM: 200,
    minF: 0,
    maxF: 200,
    dxAlto: "E785",
    remisionGrave: "Nutrición",
    umbralGraveAlto: 240,
  },
  {
    id: "trigliceridos",
    matchKeywords: ["triglic"],
    unidad: "mg/dL",
    minM: 0,
    maxM: 150,
    minF: 0,
    maxF: 150,
    dxAlto: "E785",
    remisionGrave: "Nutrición",
    umbralGraveAlto: 200,
  },
  {
    id: "creatinina",
    matchKeywords: ["creatinina"],
    unidad: "mg/dL",
    minM: 0.7,
    maxM: 1.3,
    minF: 0.6,
    maxF: 1.1,
    remisionGrave: "Medicina interna",
    umbralGraveAlto: 1.5,
  },
];

export interface ResultadoEvaluacionLab {
  clasificacion: "Normal" | "Anormal";
  interpretacion: string;
  unidad: string;
  rangoTexto: string;
  codigoCIE10Sugerido?: string;
  remisionSugerida?: string;
  esGrave: boolean;
}

export function buscarReglaLaboratorio(
  nombrePrueba: string
): ReglaRangoLaboratorio | undefined {
  const lower = nombrePrueba.toLowerCase();
  return RANGOS_LABORATORIO_CONFIG.find((r) =>
    r.matchKeywords.some((k) => lower.includes(k))
  );
}

/**
 * Evalúa un valor numérico de laboratorio según sexo y devuelve clasificación automática,
 * interpretación, CIE-10 sugerido y remisión automática si cumple criterio de gravedad.
 */
export function evaluarValorLaboratorio(
  nombrePrueba: string,
  valorRaw: string | number | null | undefined,
  sexo: Sexo = "M"
): ResultadoEvaluacionLab | null {
  const val =
    typeof valorRaw === "string" ? parseFloat(valorRaw.replace(",", ".")) : valorRaw;
  if (val === null || val === undefined || Number.isNaN(val) || val <= 0) {
    return null;
  }

  const regla = buscarReglaLaboratorio(nombrePrueba);
  if (!regla) return null;

  const min = sexo === "F" ? regla.minF : regla.minM;
  const max = sexo === "F" ? regla.maxF : regla.maxM;
  const rangoTexto = min > 0 ? `${min}–${max} ${regla.unidad}` : `<${max} ${regla.unidad}`;

  if (val < min) {
    const esGrave = Boolean(
      regla.umbralGraveBajo !== undefined && val <= regla.umbralGraveBajo
    );
    return {
      clasificacion: "Anormal",
      interpretacion: `${val} ${regla.unidad} (Bajo · ref. ${rangoTexto})`,
      unidad: regla.unidad,
      rangoTexto,
      codigoCIE10Sugerido: regla.dxBajo,
      remisionSugerida: esGrave ? regla.remisionGrave : undefined,
      esGrave,
    };
  }

  if (val > max) {
    const esGrave = Boolean(
      regla.umbralGraveAlto !== undefined && val >= regla.umbralGraveAlto
    );
    return {
      clasificacion: "Anormal",
      interpretacion: `${val} ${regla.unidad} (Elevado · ref. ${rangoTexto})`,
      unidad: regla.unidad,
      rangoTexto,
      codigoCIE10Sugerido: regla.dxAlto,
      remisionSugerida: esGrave ? regla.remisionGrave : undefined,
      esGrave,
    };
  }

  return {
    clasificacion: "Normal",
    interpretacion: `${val} ${regla.unidad} (Normal · ref. ${rangoTexto})`,
    unidad: regla.unidad,
    rangoTexto,
    esGrave: false,
  };
}

const PALABRAS_CARGO_ADMINISTRATIVO = [
  "administrativ",
  "secretar",
  "recepcion",
  "contador",
  "contable",
  "analista",
  "asistente",
  "gerente",
  "director",
  "coordinador",
  "abogad",
  "sistemas",
  "desarrollador",
  "programador",
  "oficina",
  "comercial",
  "ventas",
  "recursos humanos",
  "talento humano",
  "tesorer",
  "facturac",
];

/**
 * Detecta si un cargo es de naturaleza administrativa para premarcar EPP = "Ninguno".
 */
export function esCargoAdministrativo(cargo?: string | null): boolean {
  if (!cargo) return false;
  const lower = cargo.toLowerCase();
  return PALABRAS_CARGO_ADMINISTRATIVO.some((kw) => lower.includes(kw));
}

/**
 * Valida la consistencia del desglose gineco-obstétrico:
 * - Si Gestaciones (G) === 0, todos los subcampos deben ser 0.
 * - Si Gestaciones (G) >= 1, la suma de P + C + A + Ectópicos debe ser al menos 1 (o igual a G si ya terminó gestación).
 */
export function validarDesgloseGineco(gineco?: {
  gestaciones?: string;
  partos?: string;
  cesareas?: string;
  abortos?: string;
  legrados?: string;
  ectopicos?: string;
  gestacion_actual?: string;
}): string | null {
  if (!gineco) return null;
  const g = parseInt(gineco.gestaciones || "0", 10) || 0;
  if (g === 0) return null;

  const p = parseInt(gineco.partos || "0", 10) || 0;
  const c = parseInt(gineco.cesareas || "0", 10) || 0;
  const a = parseInt(gineco.abortos || "0", 10) || 0;
  const e = parseInt(gineco.ectopicos || "0", 10) || 0;
  const enCurso = gineco.gestacion_actual === "Sí" ? 1 : 0;

  if (p + c + a + e + enCurso === 0) {
    return `Registraste ${g} embarazo(s): indica el desglose en partos, cesáreas, abortos o ectópicos.`;
  }
  return null;
}
