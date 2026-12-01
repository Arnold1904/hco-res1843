"use client";

import { use, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useForm } from "react-hook-form";
import { createClient } from "@/lib/supabase/client";
import { getErrorMessage } from "@/lib/utils";
import { registrarEventoAuditoria } from "@/lib/auditoria";
import {
  ANTECEDENTES_FAMILIARES_CATALOGO,
  AREAS_CRITERIOS_EMPRESA,
  CATALOGO_SVE,
  CONCEPTOS_APTITUD,
  CONCEPTOS_POR_ENFASIS,
  DEFAULT_AUTORREPORTE,
  ENFASIS_OCUPACIONALES,
  EPP_COMUNES,
  ESPECIALIDADES_REMISION,
  EXPOSICIONES_PREVIAS_EXCEL,
  JORNADAS_LABORALES,
  METODOS_PLANIFICACION,
  NIVELES_EXPOSICION_GTC45,
  RECOMENDACIONES_GENERALES_CATALOGO,
  RIESGOS_GTC45,
  SINTOMAS_AUTORREPORTE,
  SISTEMAS_EXAMEN_FISICO_LABELS,
  SISTEMAS_REVISION,
  TEMPORALIDADES_RESTRICCION,
  TIPOS_SOPORTE_CLINICO,
  TIPO_EVALUACION_LABELS,
  calcularAntiguedadAnios,
  calcularEdad,
  calcularIMC,
  clasificarTensionAHA,
  formatearExposicionesPrevias,
  getDefaultClinicalData,
} from "@/lib/hco-mvp-config";
import {
  buscarReglaLaboratorio,
  evaluarValorLaboratorio,
  validarDesgloseGineco,
} from "@/lib/hco-lab-ranges";
import {
  CATALOGO_CIE10_RES1843,
  buscarCIE10PorCodigo,
  consolidarConductaPorDiagnosticos,
} from "@/lib/hco-cie10-catalog";
import {
  CONCEPTOS_POR_TIPO_EVALUACION,
  calcularPaquetesAno,
  clasificarPerimetroAbdominalIDF,
  generarAlertasClinicas,
  sugerirConceptoOcupacional,
  validarCamposObligatoriosConsulta,
} from "@/lib/hco-alertas";
import type {
  AtencionHCO,
  DatosAutorreporte,
  DatosClinicos,
  NivelExposicionGTC45,
  NotaEvolucionHCO,
  RolProfesional,
  Sexo,
  SoporteAtencion,
  TipoEvaluacion,
} from "@/types/hco";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { SignaturePad } from "@/components/ui/signature-pad";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Briefcase,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  FilePlus2,
  FileSignature,
  FlaskConical,
  HeartPulse,
  Loader2,
  Lock,
  Paperclip,
  PenTool,
  Plus,
  Save,
  ShieldAlert,
  Sparkles,
  Stethoscope,
  Trash2,
  Upload,
  User,
  X,
} from "lucide-react";
import { toast } from "sonner";

const DownloadPdfButtons = dynamic(
  () =>
    import("@/components/pdf/DownloadPdfButtons").then(
      (m) => m.DownloadPdfButtons
    ),
  { ssr: false }
);

interface ConsultaFormValues {
  autorreporte: DatosAutorreporte;
  clinicos: DatosClinicos;
}

type TabKey =
  | "rapida"
  | "cargo"
  | "autorreporte"
  | "examen"
  | "paraclinicos"
  | "conducta";

function mergeAutorreporte(
  raw?: Partial<DatosAutorreporte>
): DatosAutorreporte {
  const base = structuredClone(DEFAULT_AUTORREPORTE);
  if (!raw || Object.keys(raw).length === 0) return base;
  return {
    ...base,
    ...raw,
    datos_personales_reportados: {
      ...base.datos_personales_reportados!,
      ...(raw.datos_personales_reportados ?? {}),
    },
    accidentes_trabajo: {
      ...base.accidentes_trabajo,
      ...(raw.accidentes_trabajo ?? {}),
    },
    enfermedad_laboral: {
      ...base.enfermedad_laboral,
      ...(raw.enfermedad_laboral ?? {}),
    },
    incapacidades_ultimo_anio: {
      ...base.incapacidades_ultimo_anio!,
      ...(raw.incapacidades_ultimo_anio ?? {}),
    },
    antecedentes_personales: {
      patologicos: {
        ...base.antecedentes_personales.patologicos,
        ...(raw.antecedentes_personales?.patologicos ?? {}),
      },
      quirurgicos: {
        ...base.antecedentes_personales.quirurgicos,
        ...(raw.antecedentes_personales?.quirurgicos ?? {}),
      },
      traumaticos: {
        ...base.antecedentes_personales.traumaticos,
        ...(raw.antecedentes_personales?.traumaticos ?? {}),
      },
      farmacologicos: {
        ...base.antecedentes_personales.farmacologicos,
        ...(raw.antecedentes_personales?.farmacologicos ?? {}),
      },
      alergicos: {
        ...base.antecedentes_personales.alergicos,
        ...(raw.antecedentes_personales?.alergicos ?? {}),
      },
      hospitalizaciones: {
        ...base.antecedentes_personales.hospitalizaciones,
        ...(raw.antecedentes_personales?.hospitalizaciones ?? {}),
      },
      salud_mental: {
        ...base.antecedentes_personales.salud_mental,
        ...(raw.antecedentes_personales?.salud_mental ?? {}),
      },
      transfusiones: {
        ...base.antecedentes_personales.transfusiones,
        ...(raw.antecedentes_personales?.transfusiones ?? {}),
      },
      fobias: {
        ...base.antecedentes_personales.fobias!,
        ...(raw.antecedentes_personales?.fobias ?? {}),
      },
      otros: {
        ...base.antecedentes_personales.otros!,
        ...(raw.antecedentes_personales?.otros ?? {}),
      },
    },
    antecedentes_familiares: {
      ...base.antecedentes_familiares,
      ...(raw.antecedentes_familiares ?? {}),
    },
    antecedentes_familiares_detalle: {
      ...(base.antecedentes_familiares_detalle ?? {}),
      ...(raw.antecedentes_familiares_detalle ?? {}),
    },
    gineco_obstetricos: {
      ...base.gineco_obstetricos!,
      ...(raw.gineco_obstetricos ?? {}),
    },
    actividad_fisica_detalle: {
      ...base.actividad_fisica_detalle!,
      ...(raw.actividad_fisica_detalle ?? {}),
    },
    habitos: {
      ...base.habitos,
      ...(raw.habitos ?? {}),
    },
    vacunas: {
      ...base.vacunas,
      ...(raw.vacunas ?? {}),
    },
    sintomas_actuales: {
      ...base.sintomas_actuales!,
      ...(raw.sintomas_actuales ?? {}),
    },
    exposiciones_riesgos_anios: {
      ...base.exposiciones_riesgos_anios!,
      ...(raw.exposiciones_riesgos_anios ?? {}),
    },
    historia_laboral:
      raw.historia_laboral && raw.historia_laboral.length > 0
        ? raw.historia_laboral
        : base.historia_laboral,
  };
}

function mergeClinicos(
  sexo: Sexo,
  tipoEvaluacion: TipoEvaluacion,
  raw?: Partial<DatosClinicos>,
  autorreporte?: DatosAutorreporte
): DatosClinicos {
  const base = getDefaultClinicalData(sexo);
  const conceptoSanoPorTipo =
    CONCEPTOS_POR_TIPO_EVALUACION[tipoEvaluacion]?.[0] ?? base.concepto_aptitud;

  if (!raw || Object.keys(raw).length === 0) {
    return {
      ...base,
      concepto_aptitud: conceptoSanoPorTipo,
      info_cargo: {
        ...base.info_cargo!,
        funciones_tareas: autorreporte?.descripcion_tareas_actuales || "",
      },
      firma_trabajador: autorreporte?.firma_trabajador || "",
    };
  }
  return {
    ...base,
    ...raw,
    concepto_aptitud: raw.concepto_aptitud || conceptoSanoPorTipo,
    info_cargo: {
      ...base.info_cargo!,
      ...(raw.info_cargo ?? {}),
      funciones_tareas:
        raw.info_cargo?.funciones_tareas ||
        autorreporte?.descripcion_tareas_actuales ||
        "",
    },
    riesgos_cargo_detalle: {
      ...(base.riesgos_cargo_detalle ?? {}),
      ...(raw.riesgos_cargo_detalle ?? {}),
    },
    signos_vitales: {
      ...base.signos_vitales,
      ...(raw.signos_vitales ?? {}),
    },
    revision_sistemas: {
      ...base.revision_sistemas,
      ...(raw.revision_sistemas ?? {}),
    },
    examen_fisico: {
      ...base.examen_fisico,
      ...(raw.examen_fisico ?? {}),
    },
    maniobras: {
      ...base.maniobras!,
      ...(raw.maniobras ?? {}),
    },
    optometria_detalle: {
      ...base.optometria_detalle!,
      ...(raw.optometria_detalle ?? {}),
    },
    anexos: {
      alturas: { ...base.anexos.alturas, ...(raw.anexos?.alturas ?? {}) },
      osteomuscular: {
        ...base.anexos.osteomuscular,
        ...(raw.anexos?.osteomuscular ?? {}),
      },
    },
    paraclinicos:
      raw.paraclinicos && raw.paraclinicos.length > 0
        ? raw.paraclinicos
        : base.paraclinicos,
    diagnosticos:
      raw.diagnosticos && raw.diagnosticos.length > 0
        ? raw.diagnosticos
        : base.diagnosticos,
    concepto_por_enfasis: {
      ...(raw.concepto_por_enfasis ?? {}),
    },
    remisiones: raw.remisiones ?? [],
    sve: raw.sve ?? [],
    criterios_empresa_cumplimiento: {
      ...(raw.criterios_empresa_cumplimiento ?? {}),
    },
    firma_trabajador:
      raw.firma_trabajador || autorreporte?.firma_trabajador || "",
  };
}

function appendUniqueLines(
  existing: string | undefined,
  incoming: string[]
): string {
  const baseLines = (existing || "")
    .split("\n")
    .map((l) => l.replace(/^•\s*/, "").trim())
    .filter(
      (l) =>
        l !== "" &&
        !/^(ninguna\.?|sin restricciones\.?|no aplica\.?)$/i.test(l)
    );

  const set = new Set(baseLines);
  for (const item of incoming) {
    const clean = item.replace(/^•\s*/, "").trim();
    if (clean) set.add(clean);
  }
  if (set.size === 0) return existing || "";
  return Array.from(set)
    .map((l) => `• ${l}`)
    .join("\n");
}

function countAntecedentesPositivos(auto: DatosAutorreporte): number {
  let n = 0;
  if (auto.accidentes_trabajo?.tiene === "Sí") n++;
  if (auto.enfermedad_laboral?.tiene === "Sí") n++;
  if (auto.incapacidades_ultimo_anio?.tiene === "Sí") n++;
  if (auto.antecedentes_familiares?.tiene === "Sí") n++;
  for (const val of Object.values(auto.antecedentes_familiares_detalle ?? {})) {
    if (val?.tiene === "Sí") n++;
  }
  for (const item of Object.values(auto.antecedentes_personales ?? {})) {
    if (item?.tiene === "Sí") n++;
  }
  for (const val of Object.values(auto.sintomas_actuales ?? {})) {
    if (val === "Sí") n++;
  }
  if (auto.habitos?.tabaco && auto.habitos.tabaco !== "No") n++;
  if (auto.habitos?.vaper === "Sí") n++;
  if (auto.habitos?.spa === "Sí") n++;
  return n;
}

export default function ConsultaMedicaPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [signing, setSigning] = useState(false);
  const [activeTab, setActiveTab] = useState<TabKey>("rapida");
  const [atencion, setAtencion] = useState<AtencionHCO | null>(null);
  const [cie10Search, setCie10Search] = useState("");
  const [cie10Select, setCie10Select] = useState("");
  const [customParaclinico, setCustomParaclinico] = useState("");
  const [recGeneralSelect, setRecGeneralSelect] = useState("");
  const [userRol, setUserRol] = useState<RolProfesional>("medico");
  const [soportes, setSoportes] = useState<SoporteAtencion[]>([]);
  const [tipoSoporte, setTipoSoporte] = useState<string>(
    TIPOS_SOPORTE_CLINICO[0]
  );
  const [uploadingSoporte, setUploadingSoporte] = useState(false);
  const [showCriteriosModal, setShowCriteriosModal] = useState(false);
  const [notasEvolucion, setNotasEvolucion] = useState<NotaEvolucionHCO[]>([]);
  const [notaTipo, setNotaTipo] =
    useState<NotaEvolucionHCO["tipo"]>("Nota aclaratoria");
  const [notaContenido, setNotaContenido] = useState("");
  const [savingNota, setSavingNota] = useState(false);

  const { register, watch, setValue, reset, getValues } =
    useForm<ConsultaFormValues>({
      defaultValues: {
        autorreporte: structuredClone(DEFAULT_AUTORREPORTE),
        clinicos: getDefaultClinicalData("M"),
      },
    });

  const isFirmada = atencion?.estado === "firmada";

  const loadAtencion = async () => {
    setLoading(true);
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user?.id) {
        const { data: prof } = await supabase
          .from("profesionales")
          .select("rol")
          .eq("id", user.id)
          .maybeSingle();
        if (prof?.rol) {
          setUserRol(prof.rol as RolProfesional);
          if (prof.rol === "admisiones") {
            setLoading(false);
            return;
          }
        }
      }

      let typed: AtencionHCO | null = null;
      const { data, error } = await supabase
        .from("atenciones_hco")
        .select(
          `
          *,
          paciente:pacientes(*),
          empresa_usuaria:empresas!atenciones_hco_empresa_usuaria_id_fkey(*),
          empresa_mision:empresas!atenciones_hco_empresa_mision_id_fkey(*),
          medico:profesionales(*),
          ips_sede:ips_sedes(*)
        `
        )
        .eq("id", id)
        .single();

      if (error) {
        const { data: fbData, error: fbErr } = await supabase
          .from("atenciones_hco")
          .select(
            `
            *,
            paciente:pacientes(*),
            empresa_usuaria:empresas!atenciones_hco_empresa_usuaria_id_fkey(*),
            empresa_mision:empresas!atenciones_hco_empresa_mision_id_fkey(*),
            medico:profesionales(*)
          `
          )
          .eq("id", id)
          .single();
        if (fbErr) throw fbErr;
        typed = fbData as AtencionHCO;
      } else {
        typed = data as AtencionHCO;
      }

      setAtencion(typed);

      const sexo = (typed.paciente?.sexo ?? "M") as Sexo;
      const mergedAuto = mergeAutorreporte(typed.datos_autorreporte);
      const mergedClin = mergeClinicos(
        sexo,
        typed.tipo_evaluacion,
        typed.datos_clinicos,
        mergedAuto
      );
      reset({
        autorreporte: mergedAuto,
        clinicos: mergedClin,
      });

      // Cargar soportes clínicos adjuntos si la migración 002 ya fue aplicada
      const { data: sopData } = await supabase
        .from("soportes_atencion")
        .select("*")
        .eq("atencion_id", typed.id)
        .order("created_at", { ascending: false });
      if (sopData) setSoportes(sopData as SoporteAtencion[]);

      // Cargar notas aclaratorias / evoluciones / órdenes médicas (migración 003)
      const { data: notasData } = await supabase
        .from("notas_evolucion_hco")
        .select("*")
        .eq("atencion_id", typed.id)
        .order("created_at", { ascending: false });
      if (notasData) setNotasEvolucion(notasData as NotaEvolucionHCO[]);

      await registrarEventoAuditoria({
        atencionId: typed.id,
        accion: "apertura_historia",
        detalle: { codigo: typed.codigo, estado: typed.estado },
      });
    } catch (err) {
      toast.error(getErrorMessage(err, "Error cargando atención"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAtencion();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const watchedAutorreporte = watch("autorreporte");
  const watchedClinicos = watch("clinicos");

  const sexoPaciente: Sexo = (atencion?.paciente?.sexo ?? "M") as Sexo;
  const esMujer = sexoPaciente === "F";

  const imcCalc = calcularIMC(
    watchedClinicos.signos_vitales?.peso_kg,
    watchedClinicos.signos_vitales?.talla_cm
  );
  const taCalc = clasificarTensionAHA(
    watchedClinicos.signos_vitales?.ta_sistolica,
    watchedClinicos.signos_vitales?.ta_diastolica
  );
  const perimetroCalc = clasificarPerimetroAbdominalIDF(
    watchedClinicos.signos_vitales?.perimetro_abdominal_cm,
    sexoPaciente
  );
  const paquetesAno = calcularPaquetesAno(
    watchedAutorreporte.habitos?.cigarrillos_dia,
    watchedAutorreporte.habitos?.anios_fumando
  );
  const edadPaciente = calcularEdad(atencion?.paciente?.fecha_nacimiento);

  const alertasClinicas = useMemo(
    () =>
      generarAlertasClinicas(
        watchedAutorreporte,
        watchedClinicos,
        sexoPaciente
      ),
    [watchedAutorreporte, watchedClinicos, sexoPaciente]
  );

  const conceptoSugerido = useMemo(
    () =>
      atencion
        ? sugerirConceptoOcupacional(
            atencion.tipo_evaluacion,
            watchedClinicos.diagnosticos ?? [],
            watchedClinicos.restricciones
          )
        : "",
    [atencion, watchedClinicos.diagnosticos, watchedClinicos.restricciones]
  );

  const camposPendientes = useMemo(
    () =>
      atencion
        ? validarCamposObligatoriosConsulta({
            tipoEvaluacion: atencion.tipo_evaluacion,
            clinicos: watchedClinicos,
            medico: atencion.medico,
          })
        : [],
    [atencion, watchedClinicos]
  );

  const cie10Filtrados = useMemo(() => {
    const q = cie10Search.trim().toLowerCase();
    if (!q) return CATALOGO_CIE10_RES1843;
    return CATALOGO_CIE10_RES1843.filter(
      (d) =>
        d.codigo.toLowerCase().includes(q) ||
        d.descripcion.toLowerCase().includes(q)
    );
  }, [cie10Search]);

  const hallazgosAutorreporte = useMemo(
    () => countAntecedentesPositivos(watchedAutorreporte),
    [watchedAutorreporte]
  );

  const hallazgosExamen = useMemo(() => {
    let n = 0;
    for (const item of Object.values(watchedClinicos.examen_fisico ?? {})) {
      if (item?.estado === "Anormal") n++;
    }
    for (const val of Object.values(watchedClinicos.maniobras ?? {})) {
      if (val === "Positivo") n++;
    }
    for (const val of Object.values(watchedClinicos.revision_sistemas ?? {})) {
      if (val && val.trim().toLowerCase() !== "niega") n++;
    }
    if (watchedClinicos.anexos?.alturas?.estado === "Anormal") n++;
    if (watchedClinicos.anexos?.osteomuscular?.estado === "Anormal") n++;
    return n;
  }, [watchedClinicos]);

  const paraclinicosStats = useMemo(() => {
    const list = watchedClinicos.paraclinicos ?? [];
    const realizados = list.filter((p) => p.resultado !== "No realizado").length;
    const anormales = list.filter((p) => p.resultado === "Anormal").length;
    return { realizados, anormales };
  }, [watchedClinicos.paraclinicos]);

  const riesgosActuales = watchedClinicos.riesgos_cargo_actual ?? [];
  const riesgosDetalle = watchedClinicos.riesgos_cargo_detalle ?? {};
  const eppActuales = watchedClinicos.epp_cargo_actual ?? [];
  const enfasisActuales = watchedClinicos.enfasis ?? [];
  const paraclinicos = watchedClinicos.paraclinicos ?? [];
  const diagnosticos = watchedClinicos.diagnosticos ?? [];
  const remisionesActuales = watchedClinicos.remisiones ?? [];
  const sveActuales = watchedClinicos.sve ?? [];

  const toggleInField = (
    field:
      | "clinicos.riesgos_cargo_actual"
      | "clinicos.epp_cargo_actual"
      | "clinicos.enfasis"
      | "clinicos.remisiones"
      | "clinicos.sve",
    current: string[],
    item: string
  ) => {
    if (isFirmada) return;
    const exists = current.includes(item);
    const next = exists
      ? current.filter((v) => v !== item)
      : [...current, item];
    setValue(field, next, { shouldDirty: true });

    if (field === "clinicos.riesgos_cargo_actual" && !exists) {
      if (!riesgosDetalle[item]) {
        setValue(
          `clinicos.riesgos_cargo_detalle.${item}`,
          {
            nivel: "Medio",
            horas_dia: watchedClinicos.info_cargo?.horas_dia || "8",
            medidas_control: "EPP y controles del SG-SST",
          },
          { shouldDirty: true }
        );
      }
    }

    if (field === "clinicos.enfasis" && !exists) {
      const currMap = getValues("clinicos.concepto_por_enfasis") ?? {};
      if (!currMap[item]) {
        setValue(
          "clinicos.concepto_por_enfasis",
          { ...currMap, [item]: "Apto" },
          { shouldDirty: true }
        );
      }
    }
  };

  const aplicarConductaInductivaCIE10 = (codigos: string[]) => {
    const consolidado = consolidarConductaPorDiagnosticos(codigos);
    const currentVals = getValues("clinicos");

    if (consolidado.recomendacionesOcupacionales.length > 0) {
      setValue(
        "clinicos.recomendaciones",
        appendUniqueLines(
          currentVals.recomendaciones,
          consolidado.recomendacionesOcupacionales
        ),
        { shouldDirty: true }
      );
    }

    if (consolidado.recomendacionesMedicas.length > 0) {
      setValue(
        "clinicos.recomendaciones_medicas",
        appendUniqueLines(
          currentVals.recomendaciones_medicas,
          consolidado.recomendacionesMedicas
        ),
        { shouldDirty: true }
      );
    }

    if (consolidado.restricciones.length > 0) {
      setValue(
        "clinicos.restricciones",
        appendUniqueLines(
          currentVals.restricciones,
          consolidado.restricciones
        ),
        { shouldDirty: true }
      );
      if (
        !currentVals.temporalidad_restricciones ||
        currentVals.temporalidad_restricciones === "NO APLICA"
      ) {
        setValue("clinicos.temporalidad_restricciones", "3 meses", {
          shouldDirty: true,
        });
      }
    }

    if (consolidado.remisiones.length > 0) {
      const mergedRem = Array.from(
        new Set([...(currentVals.remisiones ?? []), ...consolidado.remisiones])
      );
      setValue("clinicos.remisiones", mergedRem, { shouldDirty: true });
    }

    if (consolidado.sve.length > 0) {
      const mergedSve = Array.from(
        new Set([...(currentVals.sve ?? []), ...consolidado.sve])
      );
      setValue("clinicos.sve", mergedSve, { shouldDirty: true });
    }
  };

  const handleAddDiagnostico = (codigo: string, descripcionManual?: string) => {
    if (isFirmada || !codigo.trim()) return;
    const cleanCode = codigo.trim().toUpperCase();
    const catalogEntry = buscarCIE10PorCodigo(cleanCode);

    const filteredPrev =
      cleanCode !== "Z100" &&
      cleanCode !== "Z000" &&
      diagnosticos.length === 1 &&
      (diagnosticos[0].codigo === "Z100" || diagnosticos[0].codigo === "Z000")
        ? []
        : diagnosticos;

    if (filteredPrev.some((d) => d.codigo.toUpperCase() === cleanCode)) {
      toast.info(`El código ${cleanCode} ya está en la impresión diagnóstica.`);
      return;
    }

    const next = [
      ...filteredPrev,
      {
        codigo: cleanCode,
        descripcion:
          descripcionManual?.trim() ||
          catalogEntry?.descripcion ||
          "Diagnóstico clínico",
        tipo: (filteredPrev.length === 0 ? "Principal" : "Relacionado") as
          | "Principal"
          | "Relacionado",
        impresion_tipo: "Confirmado nuevo" as const,
        origen: "Común" as const,
        sistema_revisar: catalogEntry?.sistemaRevisar,
      },
    ];

    setValue("clinicos.diagnosticos", next, { shouldDirty: true });
    aplicarConductaInductivaCIE10(next.map((d) => d.codigo));
    if (catalogEntry) {
      toast.success(
        `${cleanCode} añadido: recomendaciones, remisión y SVE actualizados.`
      );
    }
  };

  const handleAddParaclinico = () => {
    if (isFirmada || !customParaclinico.trim()) return;
    setValue("clinicos.paraclinicos", [
      ...paraclinicos,
      {
        nombre: customParaclinico.trim(),
        realizado: true,
        resultado: "Normal",
        hallazgos: "Sin alteraciones",
      },
    ]);
    setCustomParaclinico("");
  };

  const handleGuardarBorrador = async () => {
    if (!atencion || isFirmada) return;
    setSaving(true);
    try {
      const supabase = createClient();
      const values = getValues();
      const { error } = await supabase
        .from("atenciones_hco")
        .update({
          datos_autorreporte: values.autorreporte,
          datos_clinicos: values.clinicos,
          estado:
            atencion.estado === "pendiente_qr"
              ? "en_consulta"
              : atencion.estado,
        })
        .eq("id", atencion.id);

      if (error) throw error;
      await registrarEventoAuditoria({
        atencionId: atencion.id,
        accion: "guardado_borrador",
        detalle: { codigo: atencion.codigo },
      });
      toast.success("Borrador guardado correctamente.");
      if (atencion.estado === "pendiente_qr") {
        setAtencion({ ...atencion, estado: "en_consulta" });
      }
    } catch (err) {
      toast.error(getErrorMessage(err, "Error guardando datos"));
    } finally {
      setSaving(false);
    }
  };

  const handleFirmarYCerrar = async () => {
    if (!atencion || isFirmada) return;

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    let medicoActual = atencion.medico;
    if (user?.id) {
      const { data: prof } = await supabase
        .from("profesionales")
        .select("*")
        .eq("id", user.id)
        .maybeSingle();
      if (prof) medicoActual = prof;
    }

    const values = getValues();
    const faltantes = validarCamposObligatoriosConsulta({
      tipoEvaluacion: atencion.tipo_evaluacion,
      clinicos: values.clinicos,
      medico: medicoActual,
    });

    if (faltantes.length > 0) {
      toast.error(
        `Faltan campos obligatorios (${faltantes.length}): ${faltantes
          .slice(0, 3)
          .join(", ")}${faltantes.length > 3 ? "..." : ""}`
      );
      return;
    }

    const confirmed = window.confirm(
      "¿Firmar y cerrar esta Historia Clínica Ocupacional? Pasará a modo solo lectura inmutable (art. 30 Res. 1843) y se habilitarán los 3 PDFs oficiales."
    );
    if (!confirmed) return;

    setSigning(true);
    try {
      if (user?.id) {
        await supabase
          .from("profesionales")
          .upsert({ id: user.id }, { onConflict: "id", ignoreDuplicates: true });
      }

      const { error } = await supabase
        .from("atenciones_hco")
        .update({
          medico_id: user?.id ?? atencion.medico_id,
          datos_autorreporte: values.autorreporte,
          datos_clinicos: values.clinicos,
          estado: "firmada",
        })
        .eq("id", atencion.id);

      if (error) throw error;

      // Registrar en auditoría inalterable
      await registrarEventoAuditoria({
        atencionId: atencion.id,
        accion: "firma_cierre",
        detalle: {
          codigo: atencion.codigo,
          concepto: values.clinicos.concepto_aptitud,
        },
      });

      // Crear seguimientos automáticos si hay restricciones, remisiones o seguimiento médico
      try {
        const segRows: Array<Record<string, unknown>> = [];
        const hasRestr =
          values.clinicos.restricciones &&
          !/^(ninguna\.?|sin restricciones\.?|no aplica\.?|-)$/i.test(
            values.clinicos.restricciones.trim()
          );

        if (hasRestr) {
          segRows.push({
            atencion_id: atencion.id,
            paciente_id: atencion.paciente_id,
            empresa_id: atencion.empresa_usuaria_id,
            tipo: "Restriccion",
            descripcion: values.clinicos.restricciones.trim(),
            responsable: "Empleador / SG-SST",
            fecha_objetivo: values.clinicos.fecha_revaloracion || null,
            estado: "Pendiente",
          });
        }
        if ((values.clinicos.remisiones?.length ?? 0) > 0) {
          segRows.push({
            atencion_id: atencion.id,
            paciente_id: atencion.paciente_id,
            empresa_id: atencion.empresa_usuaria_id,
            tipo: "Remision",
            descripcion: `Remisión a: ${values.clinicos.remisiones!.join(", ")}`,
            responsable: "Trabajador / EPS",
            fecha_objetivo: values.clinicos.fecha_revaloracion || null,
            estado: "Pendiente",
          });
        }
        if (values.clinicos.requiere_seguimiento === "Sí") {
          segRows.push({
            atencion_id: atencion.id,
            paciente_id: atencion.paciente_id,
            empresa_id: atencion.empresa_usuaria_id,
            tipo: "Seguimiento medico",
            descripcion:
              values.clinicos.detalle_seguimiento?.trim() ||
              "Control médico ocupacional programado",
            responsable: "Médico SST",
            fecha_objetivo: values.clinicos.fecha_revaloracion || null,
            estado: "Pendiente",
          });
        }
        if (segRows.length > 0) {
          await supabase.from("seguimientos_hco").insert(segRows);
        }
      } catch {
        // Silencioso si migración 002 aún no ha sido aplicada
      }

      toast.success("Historia Clínica firmada y cerrada. PDFs disponibles.");
      await loadAtencion();
    } catch (err) {
      toast.error(getErrorMessage(err, "Error firmando historia"));
    } finally {
      setSigning(false);
    }
  };

  const handleUploadSoporte = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file || !atencion) return;
    setUploadingSoporte(true);
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const storagePath = `${atencion.id}/${Date.now()}-${safeName}`;

      const { error: upErr } = await supabase.storage
        .from("soportes")
        .upload(storagePath, file, { contentType: file.type });
      if (upErr) throw upErr;

      const { data: row, error: insErr } = await supabase
        .from("soportes_atencion")
        .insert({
          atencion_id: atencion.id,
          tipo_soporte: tipoSoporte,
          nombre_archivo: file.name,
          storage_path: storagePath,
          mime_type: file.type,
          tamano_bytes: file.size,
          subido_por: user?.id ?? null,
        })
        .select()
        .single();
      if (insErr) throw insErr;

      setSoportes((prev) => [row as SoporteAtencion, ...prev]);
      await registrarEventoAuditoria({
        atencionId: atencion.id,
        accion: "carga_soporte",
        detalle: { nombre: file.name, tipo: tipoSoporte },
      });
      toast.success("Soporte clínico adjuntado de forma privada.");
    } catch (err) {
      toast.error(
        getErrorMessage(
          err,
          "Error subiendo soporte (verifica que ejecutaste 002_res1843_gobernanza.sql)"
        )
      );
    } finally {
      setUploadingSoporte(false);
      e.target.value = "";
    }
  };

  const handleOpenSoporte = async (sop: SoporteAtencion) => {
    try {
      const supabase = createClient();
      const { data, error } = await supabase.storage
        .from("soportes")
        .createSignedUrl(sop.storage_path, 120);
      if (error) throw error;
      window.open(data.signedUrl, "_blank", "noopener,noreferrer");
    } catch (err) {
      toast.error(getErrorMessage(err, "No se pudo abrir el soporte"));
    }
  };

  const handleAddNotaEvolucion = async () => {
    if (!atencion || !notaContenido.trim()) {
      toast.error("Escribe el contenido de la nota u orden médica.");
      return;
    }
    setSavingNota(true);
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      const { data: inserted, error } = await supabase
        .from("notas_evolucion_hco")
        .insert({
          atencion_id: atencion.id,
          medico_id: user?.id ?? null,
          medico_nombre: atencion.medico?.nombre_completo ?? user?.email ?? null,
          tipo: notaTipo,
          contenido: notaContenido.trim(),
        })
        .select("*")
        .single();
      if (error) throw error;
      setNotasEvolucion((prev) => [inserted as NotaEvolucionHCO, ...prev]);
      setNotaContenido("");
      await registrarEventoAuditoria({
        atencionId: atencion.id,
        accion: "nota_evolucion_agregada",
        detalle: { tipo: notaTipo },
      });
      toast.success(`${notaTipo} registrada de forma inalterable.`);
    } catch (err) {
      toast.error(
        getErrorMessage(
          err,
          "No se pudo guardar la nota (verifica que ejecutaste 003_res1843_william_specs.sql)"
        )
      );
    } finally {
      setSavingNota(false);
    }
  };

  const handleAplicarReglaLaboratorio = (
    idx: number,
    nombreLab: string,
    valorRaw: string
  ) => {
    if (isFirmada) return;
    setValue(`clinicos.paraclinicos.${idx}.valor_numerico`, valorRaw, {
      shouldDirty: true,
    });
    const ev = evaluarValorLaboratorio(nombreLab, valorRaw, sexoPaciente);
    if (!ev) return;

    setValue(`clinicos.paraclinicos.${idx}.realizado`, true, {
      shouldDirty: true,
    });
    setValue(`clinicos.paraclinicos.${idx}.resultado`, ev.clasificacion, {
      shouldDirty: true,
    });
    setValue(`clinicos.paraclinicos.${idx}.hallazgos`, ev.interpretacion, {
      shouldDirty: true,
    });
    if (!paraclinicos[idx]?.consentimiento) {
      setValue(`clinicos.paraclinicos.${idx}.consentimiento`, "Sí", {
        shouldDirty: true,
      });
    }

    if (ev.clasificacion === "Anormal" && ev.codigoCIE10Sugerido) {
      const existsDx = diagnosticos.some(
        (d) => d.codigo.toUpperCase() === ev.codigoCIE10Sugerido!.toUpperCase()
      );
      if (!existsDx) {
        handleAddDiagnostico(ev.codigoCIE10Sugerido);
      }
      if (ev.esGrave && ev.remisionSugerida) {
        const currRem = getValues("clinicos.remisiones") ?? [];
        if (!currRem.includes(ev.remisionSugerida)) {
          setValue("clinicos.remisiones", [...currRem, ev.remisionSugerida], {
            shouldDirty: true,
          });
        }
        toast.warning(
          `Hallazgo grave en ${nombreLab}: se añadió remisión automática a ${ev.remisionSugerida}.`
        );
      }
    }
  };

  const navigateToSistema = (sistema: string) => {
    const lower = sistema.toLowerCase();
    if (
      lower.includes("optometr") ||
      lower.includes("audiometr") ||
      lower.includes("espirometr")
    ) {
      setActiveTab("paraclinicos");
    } else {
      setActiveTab("examen");
    }
    toast.info(`Revisar sección: ${sistema}`);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin mr-2" />
        Cargando historia clínica...
      </div>
    );
  }

  if (userRol === "admisiones") {
    return (
      <Card className="max-w-lg mx-auto my-12 border-amber-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base text-amber-900">
            <ShieldAlert className="h-5 w-5 text-amber-600" />
            Acceso restringido — Reserva de Historia Clínica (Art. 31 Res. 1843)
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm text-muted-foreground">
          <p>
            Tu perfil tiene rol <strong>Admisiones / Recepción</strong>. Por
            reserva legal de la historia clínica ocupacional, únicamente los
            profesionales médicos SST o administradores autorizados pueden
            visualizar o editar información clínica y diagnósticos.
          </p>
          <div className="flex gap-2">
            <Link href="/dashboard/admisiones">
              <Button>Ir a Admisiones y QR</Button>
            </Link>
            <Link href="/dashboard/historias">
              <Button variant="outline">Volver a bandeja</Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!atencion) {
    return (
      <div className="text-center py-20 space-y-3">
        <p className="text-muted-foreground">No se encontró la atención.</p>
        <Link href="/dashboard/historias">
          <Button variant="outline">Volver a bandeja</Button>
        </Link>
      </div>
    );
  }

  const requiereAnalisis =
    atencion.tipo_evaluacion === "Post-incapacidad" ||
    atencion.tipo_evaluacion === "Retorno laboral";

  const conceptosDelTipo =
    CONCEPTOS_POR_TIPO_EVALUACION[atencion.tipo_evaluacion] ??
    CONCEPTOS_APTITUD;

  const sintomasPositivos = SINTOMAS_AUTORREPORTE.filter(
    (s) => watchedAutorreporte.sintomas_actuales?.[s.key] === "Sí"
  );

  const firmaTrabajadorActual =
    watchedClinicos.firma_trabajador || watchedAutorreporte.firma_trabajador;

  const nombrePrestador =
    atencion.ips_sede?.razon_social ||
    watchedClinicos.prestador_snapshot?.razon_social;

  const TABS: Array<{
    key: TabKey;
    label: string;
    icon: React.ElementType;
    badge?: string;
    badgeTone?: "ok" | "warn" | "info";
  }> = [
    {
      key: "rapida",
      label: "Consulta Rápida",
      icon: HeartPulse,
      badge:
        !isFirmada && camposPendientes.length > 0
          ? `${camposPendientes.length}`
          : undefined,
      badgeTone: "warn",
    },
    {
      key: "cargo",
      label: "Cargo y Riesgos",
      icon: Briefcase,
      badge:
        riesgosActuales.length > 0 ? `${riesgosActuales.length}` : undefined,
      badgeTone: "info",
    },
    {
      key: "autorreporte",
      label: "Autorreporte",
      icon: User,
      badge:
        hallazgosAutorreporte > 0 ? `${hallazgosAutorreporte}` : "Neg.",
      badgeTone: hallazgosAutorreporte > 0 ? "warn" : "ok",
    },
    {
      key: "examen",
      label: "Examen Físico",
      icon: Activity,
      badge: hallazgosExamen > 0 ? `${hallazgosExamen}` : "Norm.",
      badgeTone: hallazgosExamen > 0 ? "warn" : "ok",
    },
    {
      key: "paraclinicos",
      label: "Paraclínicos",
      icon: FlaskConical,
      badge:
        paraclinicosStats.anormales > 0
          ? `${paraclinicosStats.anormales}!`
          : paraclinicosStats.realizados > 0
            ? `${paraclinicosStats.realizados}`
            : undefined,
      badgeTone: paraclinicosStats.anormales > 0 ? "warn" : "info",
    },
    {
      key: "conducta",
      label: "SVE, Remisión y Firma",
      icon: ClipboardCheck,
      badge: firmaTrabajadorActual ? "Firma OK" : undefined,
      badgeTone: "ok",
    },
  ];

  return (
    <div className="space-y-3">
      {/* ================= CABECERA COMPACTA ================= */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2 pb-2 border-b border-border">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/dashboard/historias"
              className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Bandeja
            </Link>
            <h1 className="text-lg font-bold tracking-tight truncate">
              {atencion.paciente?.nombres} {atencion.paciente?.apellidos}
            </h1>
            <Badge
              variant={
                isFirmada
                  ? "success"
                  : atencion.estado === "en_consulta"
                    ? "info"
                    : "warning"
              }
            >
              {isFirmada
                ? "Firmada"
                : atencion.estado === "en_consulta"
                  ? "En consulta"
                  : "Pendiente QR"}
            </Badge>
            {atencion.modalidad === "Virtual" && (
              <Badge variant="info" className="text-[11px]">
                Virtual
              </Badge>
            )}
            {nombrePrestador && (
              <Badge variant="outline" className="text-[11px] hidden xl:inline-flex">
                {nombrePrestador}
              </Badge>
            )}
          </div>
          <p className="text-xs text-muted-foreground truncate mt-0.5">
            HCO #{atencion.codigo} · {atencion.paciente?.tipo_doc}{" "}
            {atencion.paciente?.documento} ·{" "}
            {edadPaciente !== null ? `${edadPaciente} años` : "—"} · Sexo{" "}
            {atencion.paciente?.sexo} ·{" "}
            {TIPO_EVALUACION_LABELS[atencion.tipo_evaluacion] ??
              atencion.tipo_evaluacion}{" "}
            ({atencion.modalidad ?? "Presencial"}) ·{" "}
            <strong>{atencion.empresa_usuaria?.razon_social}</strong> (
            {atencion.cargo}) · EPS: {atencion.eps || "—"} / ARL:{" "}
            {atencion.arl || "—"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShowCriteriosModal(true)}
            title="Ver y verificar criterios específicos del profesiograma de la empresa cliente"
          >
            <Building2 className="h-3.5 w-3.5 text-primary" />
            Criterios Empresa
          </Button>
          {!isFirmada ? (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleGuardarBorrador}
                disabled={saving || signing}
              >
                {saving ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Save className="h-3.5 w-3.5" />
                )}
                Guardar borrador
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={handleFirmarYCerrar}
                disabled={saving || signing}
              >
                {signing ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <FileSignature className="h-3.5 w-3.5" />
                )}
                Firmar y Cerrar
              </Button>
            </>
          ) : (
            <DownloadPdfButtons
              atencion={atencion}
              autorreporte={watchedAutorreporte}
              clinicos={watchedClinicos}
              notasEvolucion={notasEvolucion}
            />
          )}
        </div>
      </div>

      {/* ================= BARRA DE PESTAÑAS ================= */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-0.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setActiveTab(t.key)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "bg-card text-muted-foreground border border-border hover:bg-secondary hover:text-foreground"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
                {t.badge && (
                  <span
                    className={`rounded-full px-1.5 py-0.2 text-[10px] font-semibold ${
                      active
                        ? "bg-white/20 text-white"
                        : t.badgeTone === "warn"
                          ? "bg-amber-100 text-amber-900"
                          : t.badgeTone === "ok"
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-sky-100 text-sky-800"
                    }`}
                  >
                    {t.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {!isFirmada && (
          <Badge
            variant={camposPendientes.length === 0 ? "success" : "warning"}
            className="text-[11px] shrink-0"
            title={camposPendientes.join(" · ")}
          >
            {camposPendientes.length === 0
              ? "Lista para firmar"
              : `${camposPendientes.length} campo(s) pendiente(s)`}
          </Badge>
        )}
      </div>

      {isFirmada && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
          <Lock className="h-3.5 w-3.5 shrink-0" />
          <span>
            Historia clínica firmada e inmutable (art. 30 Res. 1843). Solo
            lectura.
          </span>
        </div>
      )}

      {/* ================= CONTENIDO POR PESTAÑA ================= */}
      <fieldset disabled={isFirmada} className="space-y-3">
        {/* ==================== PESTAÑA 1: CONSULTA RÁPIDA (TODO SIN SCROLL) ==================== */}
        {activeTab === "rapida" && (
          <div className="space-y-3">
            {/* BLOQUE A: MEDICIONES COMPACTAS (SIN PRELLENAR) */}
            <Card className="border-primary/25">
              <CardContent className="p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
                    <HeartPulse className="h-3.5 w-3.5 text-primary" />
                    Mediciones obligatorias (Signos Vitales y Antropometría)
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className="rounded-full border border-border bg-secondary/50 px-2.5 py-0.5 font-medium">
                      IMC:{" "}
                      <strong>
                        {imcCalc
                          ? `${imcCalc.imc} (${imcCalc.clasificacion})`
                          : "—"}
                      </strong>
                    </span>
                    <span className="rounded-full border border-border bg-secondary/50 px-2.5 py-0.5 font-medium">
                      TA (AHA): <strong>{taCalc ? taCalc.categoria : "—"}</strong>
                    </span>
                    <span className="rounded-full border border-border bg-secondary/50 px-2.5 py-0.5 font-medium">
                      IDF:{" "}
                      <strong>
                        {perimetroCalc ? perimetroCalc.categoria : "—"}
                      </strong>
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-10 gap-2">
                  <div>
                    <Label className="text-[11px]">Peso (kg)*</Label>
                    <Input
                      className="h-8 text-xs px-2"
                      type="number"
                      step="0.1"
                      placeholder="70"
                      {...register("clinicos.signos_vitales.peso_kg")}
                    />
                  </div>
                  <div>
                    <Label className="text-[11px]">Talla (cm)*</Label>
                    <Input
                      className="h-8 text-xs px-2"
                      type="number"
                      step="0.1"
                      placeholder="170"
                      {...register("clinicos.signos_vitales.talla_cm")}
                    />
                  </div>
                  <div>
                    <Label className="text-[11px]">P. Abd (cm)</Label>
                    <Input
                      className="h-8 text-xs px-2"
                      type="number"
                      step="0.1"
                      placeholder="84"
                      {...register(
                        "clinicos.signos_vitales.perimetro_abdominal_cm"
                      )}
                    />
                  </div>
                  <div>
                    <Label className="text-[11px]">TA Sist.*</Label>
                    <Input
                      className="h-8 text-xs px-2"
                      type="number"
                      placeholder="118"
                      {...register("clinicos.signos_vitales.ta_sistolica")}
                    />
                  </div>
                  <div>
                    <Label className="text-[11px]">TA Diast.*</Label>
                    <Input
                      className="h-8 text-xs px-2"
                      type="number"
                      placeholder="76"
                      {...register("clinicos.signos_vitales.ta_diastolica")}
                    />
                  </div>
                  <div>
                    <Label className="text-[11px]">FC (lpm)*</Label>
                    <Input
                      className="h-8 text-xs px-2"
                      type="number"
                      placeholder="72"
                      {...register("clinicos.signos_vitales.fc_lpm")}
                    />
                  </div>
                  <div>
                    <Label className="text-[11px]">FR (rpm)*</Label>
                    <Input
                      className="h-8 text-xs px-2"
                      type="number"
                      placeholder="16"
                      {...register("clinicos.signos_vitales.fr_rpm")}
                    />
                  </div>
                  <div>
                    <Label className="text-[11px]">SatO2 (%)</Label>
                    <Input
                      className="h-8 text-xs px-2"
                      type="number"
                      placeholder="98"
                      {...register("clinicos.signos_vitales.sato2_pct")}
                    />
                  </div>
                  <div>
                    <Label className="text-[11px]">Temp (°C)</Label>
                    <Input
                      className="h-8 text-xs px-2"
                      type="number"
                      step="0.1"
                      placeholder="36.5"
                      {...register("clinicos.signos_vitales.temperatura_c")}
                    />
                  </div>
                  <div>
                    <Label className="text-[11px]">Lateralidad</Label>
                    <Select
                      className="h-8 text-xs px-1.5"
                      {...register("clinicos.signos_vitales.lateralidad")}
                    >
                      <option value="Derecho">Derecho</option>
                      <option value="Izquierdo">Izquierdo</option>
                      <option value="Ambidiestro">Ambidiestro</option>
                    </Select>
                  </div>
                </div>

                {/* Alertas inline solo si existen */}
                {alertasClinicas.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {alertasClinicas.map((al) => (
                      <div
                        key={al.id}
                        className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-[11px] ${
                          al.nivel === "critica"
                            ? "bg-red-100 border-red-300 text-red-950"
                            : "bg-amber-100/80 border-amber-300 text-amber-950"
                        }`}
                      >
                        <AlertTriangle className="h-3 w-3 shrink-0" />
                        <span>{al.mensaje}</span>
                        {!isFirmada && al.codigoSugerido && (
                          <button
                            type="button"
                            onClick={() =>
                              handleAddDiagnostico(al.codigoSugerido!)
                            }
                            className="font-semibold underline cursor-pointer ml-1"
                          >
                            +{al.codigoSugerido}
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* BLOQUE B: DIAGNÓSTICOS + CONCEPTO Y CONDUCTA LADO A LADO */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
              {/* Izquierda: CIE-10 Inductivo */}
              <Card className="lg:col-span-5">
                <CardContent className="p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                      <Stethoscope className="h-3.5 w-3.5 text-primary" />
                      Impresión Diagnóstica (CIE-10)
                    </span>
                    {!isFirmada && (
                      <button
                        type="button"
                        onClick={() =>
                          aplicarConductaInductivaCIE10(
                            diagnosticos.map((d) => d.codigo)
                          )
                        }
                        className="inline-flex items-center gap-1 text-[11px] text-primary hover:underline cursor-pointer"
                      >
                        <Sparkles className="h-3 w-3" />
                        Autocompletar conducta
                      </button>
                    )}
                  </div>

                  {!isFirmada && (
                    <div className="flex gap-1.5">
                      <Input
                        className="h-8 text-xs w-28 shrink-0 px-2"
                        placeholder="Filtrar..."
                        value={cie10Search}
                        onChange={(e) => setCie10Search(e.target.value)}
                      />
                      <Select
                        className="h-8 text-xs flex-1 min-w-0 px-2"
                        value={cie10Select}
                        onChange={(e) => {
                          const code = e.target.value;
                          if (code) {
                            handleAddDiagnostico(code);
                            setCie10Select("");
                          }
                        }}
                      >
                        <option value="">
                          + Añadir CIE-10 ({cie10Filtrados.length})...
                        </option>
                        {cie10Filtrados.map((dx) => (
                          <option key={dx.codigo} value={dx.codigo}>
                            {dx.codigo} — {dx.descripcion}
                          </option>
                        ))}
                      </Select>
                    </div>
                  )}

                  <div className="space-y-1.5 max-h-36 overflow-y-auto pr-0.5">
                    {diagnosticos.map((dx, idx) => (
                      <div
                        key={`${dx.codigo}-${idx}`}
                        className="rounded border border-border bg-secondary/20 px-2 py-1.5 space-y-1 text-xs"
                      >
                        <div className="flex items-center gap-1.5">
                          <Input
                            className="h-7 w-16 text-xs font-mono font-bold px-1.5 bg-white shrink-0"
                            {...register(`clinicos.diagnosticos.${idx}.codigo`)}
                          />
                          <Input
                            className="h-7 flex-1 text-xs px-2 bg-white min-w-0"
                            {...register(
                              `clinicos.diagnosticos.${idx}.descripcion`
                            )}
                          />
                          <Select
                            className="h-7 w-24 text-[11px] px-1 bg-white shrink-0"
                            {...register(
                              `clinicos.diagnosticos.${idx}.impresion_tipo`
                            )}
                          >
                            <option value="Impresión diagnóstica">
                              Impresión
                            </option>
                            <option value="Confirmado nuevo">Conf. nuevo</option>
                            <option value="Confirmado repetido">
                              Conf. rep.
                            </option>
                          </Select>
                          <Select
                            className="h-7 w-20 text-[11px] px-1 bg-white shrink-0"
                            {...register(`clinicos.diagnosticos.${idx}.origen`)}
                          >
                            <option value="Común">Común</option>
                            <option value="Laboral">Laboral</option>
                            <option value="Por establecer">Por est.</option>
                          </Select>
                          {!isFirmada && (
                            <button
                              type="button"
                              onClick={() =>
                                setValue(
                                  "clinicos.diagnosticos",
                                  diagnosticos.filter((_, i) => i !== idx),
                                  { shouldDirty: true }
                                )
                              }
                              className="text-destructive hover:opacity-80 cursor-pointer p-0.5"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                        {dx.sistema_revisar && (
                          <button
                            type="button"
                            onClick={() =>
                              navigateToSistema(dx.sistema_revisar!)
                            }
                            className="text-[10px] text-primary font-medium hover:underline cursor-pointer"
                          >
                            → Revisar en {dx.sistema_revisar}
                          </button>
                        )}
                      </div>
                    ))}
                  </div>

                  <Input
                    className="h-7 text-xs"
                    placeholder="Otros diagnósticos (texto libre — se incluye en HC y Remisión)..."
                    {...register("clinicos.otros_diagnosticos_texto")}
                  />

                  {/* Énfasis compactos */}
                  <div className="pt-1 border-t border-border space-y-1">
                    <Label className="text-[11px] text-muted-foreground">
                      Énfasis evaluados (clic para activar)
                    </Label>
                    <div className="flex flex-wrap gap-1">
                      {ENFASIS_OCUPACIONALES.map((enf) => {
                        const active = enfasisActuales.includes(enf);
                        return (
                          <button
                            key={enf}
                            type="button"
                            disabled={isFirmada}
                            onClick={() =>
                              toggleInField(
                                "clinicos.enfasis",
                                enfasisActuales,
                                enf
                              )
                            }
                            className={`text-[10px] px-2 py-0.5 rounded-full border transition-colors cursor-pointer ${
                              active
                                ? "bg-primary text-primary-foreground border-primary"
                                : "bg-white text-foreground border-border"
                            }`}
                          >
                            {enf}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Derecha: Concepto, Recomendaciones y Restricciones */}
              <Card className="lg:col-span-7">
                <CardContent className="p-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                      <ClipboardCheck className="h-3.5 w-3.5 text-primary" />
                      Concepto de Aptitud, Recomendaciones y Restricciones
                    </span>
                    {!isFirmada &&
                      conceptoSugerido &&
                      watchedClinicos.concepto_aptitud !== conceptoSugerido && (
                        <button
                          type="button"
                          onClick={() =>
                            setValue(
                              "clinicos.concepto_aptitud",
                              conceptoSugerido,
                              { shouldDirty: true }
                            )
                          }
                          className="text-[11px] text-primary font-medium underline cursor-pointer"
                        >
                          Aplicar sugerido: {conceptoSugerido}
                        </button>
                      )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                    <div className="sm:col-span-7">
                      <Label className="text-[11px]">Concepto Final</Label>
                      <Select
                        className="h-8 text-xs font-medium"
                        {...register("clinicos.concepto_aptitud")}
                      >
                        {Array.from(
                          new Set([
                            ...conceptosDelTipo,
                            ...(watchedClinicos.concepto_aptitud
                              ? [watchedClinicos.concepto_aptitud]
                              : []),
                          ])
                        ).map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </Select>
                    </div>
                    <div className="sm:col-span-3">
                      <Label className="text-[11px]">Temporalidad</Label>
                      <Select
                        className="h-8 text-xs"
                        {...register("clinicos.temporalidad_restricciones")}
                      >
                        {TEMPORALIDADES_RESTRICCION.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </Select>
                    </div>
                    <div className="sm:col-span-2">
                      <Label className="text-[11px]">Seguimiento</Label>
                      <Select
                        className="h-8 text-xs"
                        {...register("clinicos.requiere_seguimiento")}
                      >
                        <option value="No">No</option>
                        <option value="Sí">Sí</option>
                      </Select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                      <Label className="text-[11px]">
                        Recomendaciones Ocupacionales (Certificado)
                      </Label>
                      <Textarea
                        rows={2}
                        className="text-xs min-h-[58px]"
                        {...register("clinicos.recomendaciones")}
                      />
                    </div>
                    <div>
                      <Label className="text-[11px]">
                        Restricciones Laborales
                      </Label>
                      <Textarea
                        rows={2}
                        className="text-xs min-h-[58px]"
                        {...register("clinicos.restricciones")}
                      />
                    </div>
                  </div>

                  {requiereAnalisis && (
                    <div>
                      <Label className="text-[11px] text-amber-900 font-semibold">
                        Análisis y Plan de Reintegro (Obligatorio para{" "}
                        {atencion.tipo_evaluacion})
                      </Label>
                      <Input
                        className="h-8 text-xs border-amber-300 bg-amber-50/40"
                        placeholder="Describe el plan de reintegro o tratamiento..."
                        {...register("clinicos.analisis_tratamiento")}
                      />
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* BLOQUE C: TARJETAS DE ESTADO POR EXCEPCIÓN (CLIC PARA IR A LA PESTAÑA SI HAY ALGO ANORMAL) */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
              <button
                type="button"
                onClick={() => setActiveTab("cargo")}
                className="rounded-lg border border-border bg-card p-2.5 text-left hover:bg-secondary/40 transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold">
                    Cargo y Riesgos
                  </span>
                  <Briefcase className="h-3.5 w-3.5 text-primary" />
                </div>
                <p className="text-[11px] text-emerald-700 mt-0.5 truncate">
                  {riesgosActuales.length > 0
                    ? `${riesgosActuales.length} riesgo(s) · ${eppActuales.length} EPP`
                    : "Perfil y matriz OK"}
                </p>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("autorreporte")}
                className={`rounded-lg border p-2.5 text-left hover:bg-secondary/40 transition-colors cursor-pointer ${
                  hallazgosAutorreporte > 0
                    ? "border-amber-300 bg-amber-50/50"
                    : "border-border bg-card"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold">Autorreporte</span>
                  <User className="h-3.5 w-3.5 text-primary" />
                </div>
                <p
                  className={`text-[11px] mt-0.5 truncate ${
                    hallazgosAutorreporte > 0
                      ? "text-amber-900 font-semibold"
                      : "text-emerald-700"
                  }`}
                >
                  {hallazgosAutorreporte === 0
                    ? "Todo negativo"
                    : `${hallazgosAutorreporte} positivo(s)`}
                </p>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("examen")}
                className={`rounded-lg border p-2.5 text-left hover:bg-secondary/40 transition-colors cursor-pointer ${
                  hallazgosExamen > 0
                    ? "border-amber-300 bg-amber-50/50"
                    : "border-border bg-card"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold">
                    Examen Físico
                  </span>
                  <Activity className="h-3.5 w-3.5 text-primary" />
                </div>
                <p
                  className={`text-[11px] mt-0.5 truncate ${
                    hallazgosExamen > 0
                      ? "text-amber-900 font-semibold"
                      : "text-emerald-700"
                  }`}
                >
                  {hallazgosExamen === 0
                    ? "19 sist. Normal / Neg."
                    : `${hallazgosExamen} hallazgo(s)`}
                </p>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("paraclinicos")}
                className={`rounded-lg border p-2.5 text-left hover:bg-secondary/40 transition-colors cursor-pointer ${
                  paraclinicosStats.anormales > 0
                    ? "border-amber-300 bg-amber-50/50"
                    : "border-border bg-card"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold">Paraclínicos</span>
                  <FlaskConical className="h-3.5 w-3.5 text-primary" />
                </div>
                <p
                  className={`text-[11px] mt-0.5 truncate ${
                    paraclinicosStats.anormales > 0
                      ? "text-amber-900 font-semibold"
                      : "text-emerald-700"
                  }`}
                >
                  {paraclinicosStats.realizados === 0
                    ? "No realizados"
                    : paraclinicosStats.anormales > 0
                      ? `${paraclinicosStats.anormales} anormal(es)`
                      : `${paraclinicosStats.realizados} normal(es)`}
                </p>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("conducta")}
                className="rounded-lg border border-border bg-card p-2.5 text-left hover:bg-secondary/40 transition-colors cursor-pointer col-span-2 md:col-span-1"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold">
                    SVE / Firma
                  </span>
                  <PenTool className="h-3.5 w-3.5 text-primary" />
                </div>
                <p className="text-[11px] text-muted-foreground mt-0.5 truncate">
                  {firmaTrabajadorActual ? "Firma OK" : "Capturar firma"} ·{" "}
                  {remisionesActuales.length} rem.
                </p>
              </button>
            </div>
          </div>
        )}

        {/* ==================== PESTAÑA 2: CARGO Y RIESGOS GTC 45 ==================== */}
        {activeTab === "cargo" && (
          <Card>
            <CardHeader className="py-3">
              <CardTitle className="text-sm">
                Perfil del Cargo (Art. 16), Riesgos GTC 45 y EPP
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-6 gap-2.5">
                <div className="space-y-1">
                  <Label className="text-xs">Área</Label>
                  <Input
                    className="h-8 text-xs"
                    placeholder="Operaciones..."
                    {...register("clinicos.info_cargo.area")}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Jornada</Label>
                  <Select
                    className="h-8 text-xs"
                    {...register("clinicos.info_cargo.jornada")}
                  >
                    {JORNADAS_LABORALES.map((j) => (
                      <option key={j} value={j}>
                        {j}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Horas/día</Label>
                  <Input
                    className="h-8 text-xs"
                    type="number"
                    {...register("clinicos.info_cargo.horas_dia")}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Fecha ingreso cargo</Label>
                  <Input
                    type="date"
                    className="h-8 text-xs"
                    value={watchedClinicos.info_cargo?.fecha_ingreso ?? ""}
                    onChange={(e) => {
                      const v = e.target.value;
                      setValue("clinicos.info_cargo.fecha_ingreso", v, {
                        shouldDirty: true,
                      });
                      const ant = calcularAntiguedadAnios(v);
                      if (ant) {
                        setValue("clinicos.info_cargo.antiguedad_anios", ant, {
                          shouldDirty: true,
                        });
                      }
                    }}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Antigüedad</Label>
                  <Input
                    className="h-8 text-xs"
                    placeholder="Aspirante / años"
                    {...register("clinicos.info_cargo.antiguedad_anios")}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">¿Perfil recibido?</Label>
                  <Select
                    className="h-8 text-xs"
                    {...register("clinicos.info_cargo.perfil_cargo_recibido")}
                  >
                    <option value="Sí">Sí</option>
                    <option value="No">No</option>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">¿Matriz recibida?</Label>
                  <Select
                    className="h-8 text-xs"
                    {...register(
                      "clinicos.info_cargo.matriz_peligros_recibida"
                    )}
                  >
                    <option value="Sí">Sí</option>
                    <option value="No">No</option>
                  </Select>
                </div>
                <div className="col-span-2 md:col-span-6 space-y-1">
                  <Label className="text-xs">Funciones y tareas</Label>
                  <Input
                    className="h-8 text-xs"
                    placeholder="Descripción breve de tareas del cargo..."
                    {...register("clinicos.info_cargo.funciones_tareas")}
                  />
                </div>
              </div>

              <div className="space-y-2 border-t border-border pt-3">
                <Label className="text-xs font-semibold">
                  Factores de riesgo GTC 45 del cargo actual
                </Label>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-1.5">
                  {RIESGOS_GTC45.map((r) => (
                    <label
                      key={r}
                      className="flex items-start gap-1.5 rounded border border-border p-1.5 text-[11px] cursor-pointer hover:bg-secondary/40"
                    >
                      <input
                        type="checkbox"
                        className="mt-0.5 accent-primary"
                        checked={riesgosActuales.includes(r)}
                        onChange={() =>
                          toggleInField(
                            "clinicos.riesgos_cargo_actual",
                            riesgosActuales,
                            r
                          )
                        }
                        disabled={isFirmada}
                      />
                      <span>{r}</span>
                    </label>
                  ))}
                </div>

                {riesgosActuales.length > 0 && (
                  <div className="space-y-1.5 pt-2">
                    {riesgosActuales.map((r) => (
                      <div
                        key={r}
                        className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center bg-secondary/20 p-1.5 rounded border border-border text-xs"
                      >
                        <div className="md:col-span-4 font-medium truncate">
                          {r}
                        </div>
                        <div className="md:col-span-2">
                          <Select
                            className="h-7 text-xs"
                            value={riesgosDetalle[r]?.nivel ?? "Medio"}
                            onChange={(e) =>
                              setValue(
                                `clinicos.riesgos_cargo_detalle.${r}`,
                                {
                                  nivel: e.target.value as NivelExposicionGTC45,
                                  horas_dia:
                                    riesgosDetalle[r]?.horas_dia ?? "8",
                                  medidas_control:
                                    riesgosDetalle[r]?.medidas_control ?? "",
                                },
                                { shouldDirty: true }
                              )
                            }
                          >
                            {NIVELES_EXPOSICION_GTC45.map((niv) => (
                              <option key={niv} value={niv}>
                                {niv}
                              </option>
                            ))}
                          </Select>
                        </div>
                        <div className="md:col-span-2">
                          <Input
                            className="h-7 text-xs"
                            placeholder="h/día"
                            value={riesgosDetalle[r]?.horas_dia ?? "8"}
                            onChange={(e) =>
                              setValue(
                                `clinicos.riesgos_cargo_detalle.${r}`,
                                {
                                  nivel: riesgosDetalle[r]?.nivel ?? "Medio",
                                  horas_dia: e.target.value,
                                  medidas_control:
                                    riesgosDetalle[r]?.medidas_control ?? "",
                                },
                                { shouldDirty: true }
                              )
                            }
                          />
                        </div>
                        <div className="md:col-span-4">
                          <Input
                            className="h-7 text-xs"
                            placeholder="Control / EPP..."
                            value={riesgosDetalle[r]?.medidas_control ?? ""}
                            onChange={(e) =>
                              setValue(
                                `clinicos.riesgos_cargo_detalle.${r}`,
                                {
                                  nivel: riesgosDetalle[r]?.nivel ?? "Medio",
                                  horas_dia:
                                    riesgosDetalle[r]?.horas_dia ?? "8",
                                  medidas_control: e.target.value,
                                },
                                { shouldDirty: true }
                              )
                            }
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="border-t border-border pt-3">
                <Label className="text-xs font-semibold mb-1.5 block">
                  EPP requeridos
                </Label>
                <div className="flex flex-wrap gap-1.5">
                  {EPP_COMUNES.map((epp) => {
                    const active = eppActuales.includes(epp);
                    return (
                      <button
                        key={epp}
                        type="button"
                        disabled={isFirmada}
                        onClick={() =>
                          toggleInField(
                            "clinicos.epp_cargo_actual",
                            eppActuales,
                            epp
                          )
                        }
                        className={`text-xs px-2.5 py-1 rounded-full border cursor-pointer ${
                          active
                            ? "bg-primary text-primary-foreground border-primary"
                            : "bg-white text-foreground border-border"
                        }`}
                      >
                        {epp}
                      </button>
                    );
                  })}
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* ==================== PESTAÑA 3: AUTORREPORTE Y ANTECEDENTES ==================== */}
        {activeTab === "autorreporte" && (
          <Card>
            <CardContent className="p-4 space-y-4">
              {atencion.autorreporte_enviado_at && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-teal-200 bg-teal-50/50 px-3 py-2 text-xs text-teal-900">
                  <span>
                    <strong>Autorreporte original congelado:</strong> enviado por
                    el trabajador el{" "}
                    {new Date(atencion.autorreporte_enviado_at).toLocaleString(
                      "es-CO"
                    )}
                    . Tus cambios aquí se guardan como versión verificada sin
                    sobrescribir la declaración original.
                  </span>
                </div>
              )}

              {sintomasPositivos.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 p-2.5 text-xs">
                  <strong className="text-amber-950">
                    Síntomas reportados en QR:
                  </strong>
                  {sintomasPositivos.map((s) => (
                    <Badge key={s.key} variant="warning">
                      {s.label}
                    </Badge>
                  ))}
                </div>
              )}

              {/* AT / EL / Incapacidades + 10 Antecedentes + Familiares en grilla compacta */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                {(
                  [
                    ["accidentes_trabajo", "Accidentes de trabajo", "root"],
                    ["enfermedad_laboral", "Enfermedad laboral", "root"],
                    [
                      "incapacidades_ultimo_anio",
                      "Incapacidades (12m)",
                      "root",
                    ],
                    ["patologicos", "Patológicos", "pers"],
                    ["quirurgicos", "Quirúrgicos", "pers"],
                    ["traumaticos", "Traumáticos", "pers"],
                    ["farmacologicos", "Farmacológicos", "pers"],
                    ["alergicos", "Alérgicos", "pers"],
                    ["hospitalizaciones", "Hospitalizaciones", "pers"],
                    ["salud_mental", "Psiquiátricos / Salud mental", "pers"],
                    ["transfusiones", "Transfusiones", "pers"],
                    ["fobias", "Fobias", "pers"],
                    ["otros", "Otros personales", "pers"],
                    ["antecedentes_familiares", "Familiares (general)", "root"],
                  ] as const
                ).map(([key, label, scope]) => {
                  const path =
                    scope === "pers"
                      ? (`autorreporte.antecedentes_personales.${key}` as const)
                      : (`autorreporte.${key}` as const);
                  const val =
                    scope === "pers"
                      ? watchedAutorreporte.antecedentes_personales?.[
                          key as keyof DatosAutorreporte["antecedentes_personales"]
                        ]
                      : (watchedAutorreporte[
                          key as
                            | "accidentes_trabajo"
                            | "enfermedad_laboral"
                            | "incapacidades_ultimo_anio"
                            | "antecedentes_familiares"
                        ] as { tiene: "No" | "Sí"; detalle: string } | undefined);
                  const esPos = val?.tiene === "Sí";
                  return (
                    <div
                      key={key}
                      className={`rounded-lg border p-2 space-y-1.5 ${
                        esPos
                          ? "border-amber-400 bg-amber-50/50"
                          : "border-border"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-medium truncate">
                          {label}
                        </span>
                        <div className="flex gap-1 shrink-0">
                          <Select
                            className="w-14 h-6 text-[11px] px-1"
                            {...register(`${path}.tiene`)}
                          >
                            <option value="No">No</option>
                            <option value="Sí">Sí</option>
                          </Select>
                          <Select
                            className="w-16 h-6 text-[10px] px-1"
                            {...register(`${path}.verificacion`)}
                          >
                            <option value="Verificado">Verif.</option>
                            <option value="Corregido">Corr.</option>
                          </Select>
                        </div>
                      </div>
                      {esPos && (
                        <div className="space-y-1">
                          {key === "accidentes_trabajo" && (
                            <Input
                              className="h-6 text-[11px] bg-white"
                              placeholder="Tipo de accidente..."
                              {...register(`${path}.tipo_accidente`)}
                            />
                          )}
                          <Input
                            className="h-7 text-xs bg-white"
                            placeholder="Detalle..."
                            {...register(`${path}.detalle`)}
                          />
                          {key !== "antecedentes_familiares" && (
                            <div className="grid grid-cols-2 gap-1">
                              <Input
                                type="date"
                                className="h-6 text-[10px] px-1 bg-white"
                                title="Fecha diagnóstico / evento"
                                {...register(`${path}.fecha_diagnostico`)}
                              />
                              <Select
                                className="h-6 text-[10px] px-1 bg-white"
                                {...register(`${path}.secuelas`)}
                              >
                                <option value="No">Secuelas: No</option>
                                <option value="Sí">Secuelas: Sí</option>
                              </Select>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* 9 Antecedentes Familiares individuales ("Niega" por defecto) */}
              <div className="space-y-1.5 border-t border-border pt-3">
                <Label className="text-xs font-semibold">
                  Antecedentes Familiares por Patología (&quot;Niega&quot; por defecto)
                </Label>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-1.5">
                  {ANTECEDENTES_FAMILIARES_CATALOGO.map((fam) => {
                    const fval = watchedAutorreporte
                      .antecedentes_familiares_detalle?.[fam.key] ?? {
                      tiene: "No" as const,
                      detalle: "",
                    };
                    const tieneHallazgo = fval.tiene === "Sí";
                    return (
                      <div
                        key={fam.key}
                        className={`rounded border p-1.5 space-y-1 ${
                          tieneHallazgo
                            ? "border-amber-400 bg-amber-50/40"
                            : "border-border"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[11px] font-medium truncate">
                            {fam.label}
                          </span>
                          <Select
                            className="w-16 h-6 text-[10px] px-1 shrink-0"
                            value={fval.tiene}
                            onChange={(e) => {
                              const nextTiene = e.target.value as "No" | "Sí";
                              setValue(
                                `autorreporte.antecedentes_familiares_detalle.${fam.key}`,
                                {
                                  tiene: nextTiene,
                                  detalle: nextTiene === "No" ? "" : fval.detalle,
                                },
                                { shouldDirty: true }
                              );
                            }}
                          >
                            <option value="No">Niega</option>
                            <option value="Sí">Sí</option>
                          </Select>
                        </div>
                        {tieneHallazgo && (
                          <Input
                            className="h-6 text-[11px] bg-white"
                            placeholder="Parentesco / detalle..."
                            {...register(
                              `autorreporte.antecedentes_familiares_detalle.${fam.key}.detalle`
                            )}
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Hábitos completos (con Vaper + Actividad física 4 tipos) y Vacunas detalladas */}
              <div className="space-y-3 border-t border-border pt-3">
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-9 gap-2">
                  <div>
                    <Label className="text-[11px]">Tabaco</Label>
                    <Select
                      className="h-7 text-xs"
                      {...register("autorreporte.habitos.tabaco")}
                    >
                      <option value="No">No fuma</option>
                      <option value="Sí">Fumador</option>
                      <option value="Exfumador">Exfumador</option>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-[11px]">Vaper</Label>
                    <Select
                      className="h-7 text-xs"
                      {...register("autorreporte.habitos.vaper")}
                    >
                      <option value="No">No</option>
                      <option value="Sí">Sí</option>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-[11px]">
                      Cig/d · Años ({paquetesAno ?? "N/A"})
                    </Label>
                    <div className="grid grid-cols-2 gap-1">
                      <Input
                        className="h-7 text-xs px-1"
                        placeholder="Cig"
                        {...register("autorreporte.habitos.cigarrillos_dia")}
                      />
                      <Input
                        className="h-7 text-xs px-1"
                        placeholder="Años"
                        {...register("autorreporte.habitos.anios_fumando")}
                      />
                    </div>
                  </div>
                  <div>
                    <Label className="text-[11px]">Alcohol</Label>
                    <Select
                      className="h-7 text-xs"
                      {...register("autorreporte.habitos.alcohol")}
                    >
                      <option value="No consume">No consume</option>
                      <option value="Ocasional (social)">Ocasional</option>
                      <option value="Semanal">Semanal</option>
                      <option value="Diario">Diario</option>
                      <option value="No">No</option>
                      <option value="Ocasional">Ocasional</option>
                      <option value="Frecuente">Frecuente</option>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-[11px]">SPA</Label>
                    <Select
                      className="h-7 text-xs"
                      {...register("autorreporte.habitos.spa")}
                    >
                      <option value="No">No</option>
                      <option value="Sí">Sí</option>
                      <option value="Prefiere no responder">No resp.</option>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-[11px]">Act. física</Label>
                    <Select
                      className="h-7 text-xs"
                      {...register("autorreporte.habitos.actividad_fisica")}
                    >
                      <option value="No">No</option>
                      <option value="Sí">Sí</option>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-[11px]">Veces/sem</Label>
                    <Input
                      className="h-7 text-xs"
                      placeholder="Ej. 3"
                      {...register("autorreporte.habitos.actividad_frecuencia")}
                    />
                  </div>
                  <div>
                    <Label className="text-[11px]">Sueño (h)</Label>
                    <Input
                      className="h-7 text-xs"
                      placeholder="7"
                      {...register("autorreporte.habitos.horas_sueno")}
                    />
                  </div>
                  <div>
                    <Label className="text-[11px]">Pasatiempos</Label>
                    <Input
                      className="h-7 text-xs"
                      placeholder="Caminar..."
                      {...register("autorreporte.habitos.pasatiempos")}
                    />
                  </div>
                </div>

                {/* Actividad física detallada (4 tipos en "Niega") */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {(
                    [
                      ["manual", "Act. Manual"],
                      ["deportes", "Deportes"],
                      ["deportes_choque", "Deportes de choque"],
                      ["oficios_domesticos", "Oficios domésticos"],
                    ] as const
                  ).map(([akey, alabel]) => {
                    const actVal = watchedAutorreporte
                      .actividad_fisica_detalle?.[akey] ?? {
                      tiene: "No" as const,
                      detalle: "",
                    };
                    const esSi = actVal.tiene === "Sí";
                    return (
                      <div
                        key={akey}
                        className={`rounded border p-1.5 space-y-1 ${
                          esSi ? "border-amber-300 bg-amber-50/40" : "border-border"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[10px] font-medium truncate">
                            {alabel}
                          </span>
                          <Select
                            className="w-16 h-6 text-[10px] px-1 shrink-0"
                            value={actVal.tiene}
                            onChange={(e) => {
                              const nextTiene = e.target.value as "No" | "Sí";
                              setValue(
                                `autorreporte.actividad_fisica_detalle.${akey}`,
                                {
                                  tiene: nextTiene,
                                  detalle: nextTiene === "No" ? "" : actVal.detalle,
                                },
                                { shouldDirty: true }
                              );
                            }}
                          >
                            <option value="No">Niega</option>
                            <option value="Sí">Sí</option>
                          </Select>
                        </div>
                        {esSi && (
                          <Input
                            className="h-6 text-[11px] bg-white"
                            placeholder="Observaciones..."
                            {...register(
                              `autorreporte.actividad_fisica_detalle.${akey}.detalle`
                            )}
                          />
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Vacunación detallada: Tétanos 3 dosis, Fiebre amarilla + fecha, Hep B, Hep C, etc. */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-2 pt-1">
                  <div className="lg:col-span-4 rounded border border-border p-2 space-y-1">
                    <div className="flex items-center justify-between gap-1">
                      <Label className="text-[11px] font-semibold">
                        Tétanos (3 dosis)
                      </Label>
                      <Select
                        className="w-24 h-6 text-[10px] px-1"
                        {...register("autorreporte.vacunas.tetanos")}
                      >
                        <option value="Completo">Completo</option>
                        <option value="Incompleto">Incompleto</option>
                        <option value="No sabe">No sabe</option>
                        <option value="Sí">Sí</option>
                        <option value="No">No</option>
                      </Select>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      <label className="inline-flex items-center gap-1 cursor-pointer">
                        <input
                          type="checkbox"
                          className="accent-primary"
                          {...register("autorreporte.vacunas.tetanos_dosis1")}
                        />
                        Dosis 1
                      </label>
                      <label className="inline-flex items-center gap-1 cursor-pointer">
                        <input
                          type="checkbox"
                          className="accent-primary"
                          {...register("autorreporte.vacunas.tetanos_dosis2")}
                        />
                        Dosis 2
                      </label>
                      <div className="flex items-center gap-1 flex-1 min-w-[110px]">
                        <span className="text-[10px] text-muted-foreground">
                          3ra:
                        </span>
                        <Input
                          type="date"
                          className="h-6 text-[10px] px-1"
                          {...register(
                            "autorreporte.vacunas.tetanos_fecha_dosis3"
                          )}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="lg:col-span-3 rounded border border-border p-2 space-y-1">
                    <div className="flex items-center justify-between gap-1">
                      <Label className="text-[11px] font-semibold">
                        Fiebre amarilla
                      </Label>
                      <Select
                        className="w-24 h-6 text-[10px] px-1"
                        {...register("autorreporte.vacunas.fiebre_amarilla")}
                      >
                        <option value="No sabe">No sabe</option>
                        <option value="Sí">Sí (Única)</option>
                        <option value="No">No</option>
                        <option value="Completo">Completo</option>
                      </Select>
                    </div>
                    <Input
                      type="date"
                      className="h-6 text-[10px] px-1"
                      title="Fecha dosis única Fiebre Amarilla"
                      {...register(
                        "autorreporte.vacunas.fiebre_amarilla_fecha"
                      )}
                    />
                  </div>

                  <div className="lg:col-span-5 grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                    {(
                      [
                        ["hepatitis_b", "Hep. B"],
                        ["hepatitis_c", "Hep. C"],
                        ["influenza", "Influenza"],
                        ["covid19", "COVID-19"],
                        ["sarampion_rubeola", "Saramp.-Rub."],
                      ] as const
                    ).map(([vk, vlabel]) => (
                      <div key={vk}>
                        <Label className="text-[10px]">{vlabel}</Label>
                        <Select
                          className="h-7 text-[11px] px-1"
                          {...register(`autorreporte.vacunas.${vk}`)}
                        >
                          <option value="No sabe">No sabe</option>
                          <option value="Completo">Completo</option>
                          <option value="Incompleto">Incompleto</option>
                          <option value="Sí">Sí</option>
                          <option value="No">No</option>
                        </Select>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Exposiciones previas acumuladas (16 riesgos con años) */}
              <div className="space-y-2 border-t border-border pt-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Label className="text-xs font-semibold">
                    Exposiciones Previas Acumuladas (16 riesgos con años)
                  </Label>
                  <span className="text-[11px] text-muted-foreground">
                    {formatearExposicionesPrevias(
                      watchedAutorreporte.exposiciones_riesgos_anios
                    ) || "Sin exposiciones previas marcadas"}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {EXPOSICIONES_PREVIAS_EXCEL.map((exp) => {
                    const cur =
                      watchedAutorreporte.exposiciones_riesgos_anios?.[
                        exp.key
                      ] ?? { expuesto: "No" as const, anios: "" };
                    return (
                      <div
                        key={exp.key}
                        className={`rounded border p-1.5 flex items-center justify-between gap-1 text-[11px] ${
                          cur.expuesto === "Sí"
                            ? "border-amber-400 bg-amber-50/40"
                            : "border-border"
                        }`}
                      >
                        <span className="truncate">{exp.label}</span>
                        <div className="flex items-center gap-1 shrink-0">
                          <Select
                            className="w-12 h-6 text-[10px] px-1"
                            value={cur.expuesto}
                            onChange={(e) =>
                              setValue(
                                `autorreporte.exposiciones_riesgos_anios.${exp.key}`,
                                {
                                  expuesto: e.target.value as "No" | "Sí",
                                  anios:
                                    e.target.value === "Sí"
                                      ? cur.anios || "1"
                                      : "",
                                },
                                { shouldDirty: true }
                              )
                            }
                          >
                            <option value="No">No</option>
                            <option value="Sí">Sí</option>
                          </Select>
                          {cur.expuesto === "Sí" && (
                            <Input
                              className="w-11 h-6 text-[10px] px-1"
                              placeholder="Años"
                              value={cur.anios}
                              onChange={(e) =>
                                setValue(
                                  `autorreporte.exposiciones_riesgos_anios.${exp.key}.anios`,
                                  e.target.value,
                                  { shouldDirty: true }
                                )
                              }
                            />
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Síntomas actuales editables + observaciones */}
              <div className="space-y-2 border-t border-border pt-3">
                <Label className="text-xs font-semibold">
                  16 Síntomas Actuales (verificación médica)
                </Label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {SINTOMAS_AUTORREPORTE.map((s) => {
                    const sval =
                      watchedAutorreporte.sintomas_actuales?.[s.key] ?? "No";
                    return (
                      <div
                        key={s.key}
                        className={`flex items-center justify-between gap-1 rounded border p-1.5 text-[11px] ${
                          sval === "Sí"
                            ? "border-amber-400 bg-amber-50/40"
                            : "border-border"
                        }`}
                      >
                        <span className="truncate">{s.label}</span>
                        <Select
                          className="w-12 h-6 text-[10px] px-1 shrink-0"
                          {...register(
                            `autorreporte.sintomas_actuales.${s.key}`
                          )}
                        >
                          <option value="No">No</option>
                          <option value="Sí">Sí</option>
                        </Select>
                      </div>
                    );
                  })}
                </div>
                <Input
                  className="h-7 text-xs"
                  placeholder="Observaciones / otro síntoma reportado por el trabajador..."
                  {...register("autorreporte.observaciones_trabajador")}
                />
              </div>

              {/* Gineco-obstétricos solo si es mujer (G=0 bloquea P/C/A/L/E) */}
              {esMujer && (() => {
                const gObj = (watchedAutorreporte.gineco_obstetricos ??
                  DEFAULT_AUTORREPORTE.gineco_obstetricos!) as NonNullable<
                  DatosAutorreporte["gineco_obstetricos"]
                >;
                const gVal = parseInt(String(gObj.gestaciones ?? "0"), 10);
                const bloquearDesglose = !Number.isFinite(gVal) || gVal <= 0;
                const ginecoCheck = validarDesgloseGineco(gObj);
                return (
                  <div className="space-y-2 border-t border-border pt-3">
                    <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
                      <div>
                        <Label className="text-[11px]">Menarquia / Ciclos</Label>
                        <div className="grid grid-cols-2 gap-1">
                          <Input
                            className="h-7 text-xs px-1"
                            placeholder="Edad"
                            {...register(
                              "autorreporte.gineco_obstetricos.menarquia"
                            )}
                          />
                          <Input
                            className="h-7 text-xs px-1"
                            {...register(
                              "autorreporte.gineco_obstetricos.ciclos"
                            )}
                          />
                        </div>
                      </div>
                      <div>
                        <Label className="text-[11px]">FUM</Label>
                        <Input
                          type="date"
                          className="h-7 text-xs"
                          {...register("autorreporte.gineco_obstetricos.fum")}
                        />
                      </div>
                      <div className="col-span-2">
                        <Label className="text-[11px]">
                          G / P / C / A / Leg / Ect / V
                        </Label>
                        <div className="grid grid-cols-7 gap-0.5">
                          <Input
                            type="number"
                            min={0}
                            className="h-7 text-[10px] px-0.5 text-center font-semibold"
                            title="Gestaciones / Embarazos"
                            value={gObj.gestaciones ?? "0"}
                            onChange={(e) => {
                              const v = e.target.value;
                              setValue(
                                "autorreporte.gineco_obstetricos.gestaciones",
                                v,
                                { shouldDirty: true }
                              );
                              if (parseInt(v, 10) <= 0 || v === "") {
                                setValue("autorreporte.gineco_obstetricos.partos", "0");
                                setValue("autorreporte.gineco_obstetricos.cesareas", "0");
                                setValue("autorreporte.gineco_obstetricos.abortos", "0");
                                setValue("autorreporte.gineco_obstetricos.legrados", "0");
                                setValue("autorreporte.gineco_obstetricos.ectopicos", "0");
                                setValue("autorreporte.gineco_obstetricos.vivos", "0");
                              }
                            }}
                          />
                          <Input
                            type="number"
                            min={0}
                            disabled={isFirmada || bloquearDesglose}
                            className="h-7 text-[10px] px-0.5 text-center"
                            title="Partos"
                            {...register("autorreporte.gineco_obstetricos.partos")}
                          />
                          <Input
                            type="number"
                            min={0}
                            disabled={isFirmada || bloquearDesglose}
                            className="h-7 text-[10px] px-0.5 text-center"
                            title="Cesáreas"
                            {...register("autorreporte.gineco_obstetricos.cesareas")}
                          />
                          <Input
                            type="number"
                            min={0}
                            disabled={isFirmada || bloquearDesglose}
                            className="h-7 text-[10px] px-0.5 text-center"
                            title="Abortos"
                            {...register("autorreporte.gineco_obstetricos.abortos")}
                          />
                          <Input
                            type="number"
                            min={0}
                            disabled={isFirmada || bloquearDesglose}
                            className="h-7 text-[10px] px-0.5 text-center"
                            title="Legrados"
                            {...register("autorreporte.gineco_obstetricos.legrados")}
                          />
                          <Input
                            type="number"
                            min={0}
                            disabled={isFirmada || bloquearDesglose}
                            className="h-7 text-[10px] px-0.5 text-center"
                            title="Ectópicos"
                            {...register("autorreporte.gineco_obstetricos.ectopicos")}
                          />
                          <Input
                            type="number"
                            min={0}
                            disabled={isFirmada || bloquearDesglose}
                            className="h-7 text-[10px] px-0.5 text-center"
                            title="Vivos"
                            {...register("autorreporte.gineco_obstetricos.vivos")}
                          />
                        </div>
                      </div>
                      <div>
                        <Label className="text-[11px]">¿Planifica? / Método</Label>
                        <div className="grid grid-cols-3 gap-1">
                          <Select
                            className="h-7 text-[11px] px-1"
                            {...register("autorreporte.gineco_obstetricos.planifica")}
                          >
                            <option value="No">No</option>
                            <option value="Sí">Sí</option>
                          </Select>
                          <Select
                            className="h-7 text-[11px] px-1 col-span-2"
                            disabled={isFirmada || gObj.planifica !== "Sí"}
                            {...register(
                              "autorreporte.gineco_obstetricos.metodo_planificacion"
                            )}
                          >
                            <option value="">Método...</option>
                            {METODOS_PLANIFICACION.map((m) => (
                              <option key={m} value={m}>
                                {m}
                              </option>
                            ))}
                          </Select>
                        </div>
                      </div>
                      <div>
                        <Label className="text-[11px]">Mamografía / Gest.</Label>
                        <div className="grid grid-cols-2 gap-1">
                          <Select
                            className="h-7 text-[10px] px-1"
                            {...register(
                              "autorreporte.gineco_obstetricos.mamografia"
                            )}
                          >
                            <option value="No">Mam: No</option>
                            <option value="Sí">Mam: Sí</option>
                          </Select>
                          <Select
                            className="h-7 text-[10px] px-1"
                            {...register(
                              "autorreporte.gineco_obstetricos.gestacion_actual"
                            )}
                          >
                            <option value="No">Gest: No</option>
                            <option value="Sí">Gest: Sí</option>
                            <option value="No responde">No resp.</option>
                          </Select>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-end">
                      <div>
                        <Label className="text-[11px]">¿Citología realizada?</Label>
                        <Select
                          className="h-7 text-xs"
                          {...register(
                            "autorreporte.gineco_obstetricos.citologia_realizada"
                          )}
                        >
                          <option value="No">No</option>
                          <option value="Sí">Sí</option>
                        </Select>
                      </div>
                      {gObj.citologia_realizada === "Sí" && (
                        <>
                          <div>
                            <Label className="text-[11px]">Fecha citología</Label>
                            <Input
                              type="date"
                              className="h-7 text-xs"
                              {...register(
                                "autorreporte.gineco_obstetricos.ultima_citologia"
                              )}
                            />
                          </div>
                          <div>
                            <Label className="text-[11px]">Resultado citología</Label>
                            <Input
                              className="h-7 text-xs"
                              placeholder="Normal"
                              {...register(
                                "autorreporte.gineco_obstetricos.resultado_citologia"
                              )}
                            />
                          </div>
                        </>
                      )}
                      {ginecoCheck && (
                        <div className="sm:col-span-4 text-[11px] text-amber-800 bg-amber-50 border border-amber-300 rounded px-2 py-1">
                          {ginecoCheck}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()}

              {/* Historia laboral previa */}
              <div className="space-y-2 border-t border-border pt-3">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-semibold">
                    Historia Laboral Previa
                  </Label>
                  <label className="flex items-center gap-1.5 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      className="accent-primary"
                      {...register("autorreporte.primer_empleo")}
                    />
                    <span>Primer empleo</span>
                  </label>
                </div>
                {!watchedAutorreporte.primer_empleo && (
                  <div className="space-y-1.5">
                    {(watchedAutorreporte.historia_laboral ?? []).map(
                      (_, idx) => (
                        <div
                          key={idx}
                          className="grid grid-cols-12 gap-1.5 items-center"
                        >
                          <Input
                            className="h-7 text-xs col-span-4"
                            placeholder="Empresa anterior"
                            {...register(
                              `autorreporte.historia_laboral.${idx}.empresa`
                            )}
                          />
                          <Input
                            className="h-7 text-xs col-span-3"
                            placeholder="Cargo"
                            {...register(
                              `autorreporte.historia_laboral.${idx}.cargo`
                            )}
                          />
                          <Input
                            className="h-7 text-xs col-span-3"
                            placeholder="Actividad"
                            {...register(
                              `autorreporte.historia_laboral.${idx}.actividad_economica`
                            )}
                          />
                          <Input
                            className="h-7 text-xs col-span-1"
                            placeholder="Años"
                            {...register(
                              `autorreporte.historia_laboral.${idx}.tiempo`
                            )}
                          />
                          {!isFirmada && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 col-span-1"
                              onClick={() =>
                                setValue(
                                  "autorreporte.historia_laboral",
                                  (
                                    getValues(
                                      "autorreporte.historia_laboral"
                                    ) ?? []
                                  ).filter((__, i) => i !== idx),
                                  { shouldDirty: true }
                                )
                              }
                            >
                              <Trash2 className="h-3.5 w-3.5 text-destructive" />
                            </Button>
                          )}
                        </div>
                      )
                    )}
                    {!isFirmada && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-7 text-xs"
                        onClick={() =>
                          setValue("autorreporte.historia_laboral", [
                            ...(getValues("autorreporte.historia_laboral") ??
                              []),
                            {
                              empresa: "",
                              cargo: "",
                              actividad_economica: "",
                              tiempo: "",
                              riesgos: [],
                              epp: [],
                            },
                          ])
                        }
                      >
                        <Plus className="h-3 w-3" />
                        Añadir empleo
                      </Button>
                    )}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* ==================== PESTAÑA 4: EXAMEN FÍSICO, MANIOBRAS Y REVISIÓN ==================== */}
        {activeTab === "examen" && (
          <Card>
            <CardContent className="p-4 space-y-4">
              <div className="space-y-1">
                <Label className="text-xs font-semibold">
                  Motivo de consulta / Enfermedad actual
                </Label>
                <Input
                  className="h-8 text-xs"
                  {...register("clinicos.motivo_consulta")}
                />
              </div>

              {/* 19 sistemas en grilla compacta 4 cols */}
              <div className="space-y-2">
                <Label className="text-xs font-semibold">
                  Examen Físico por Sistemas (Sexo {sexoPaciente} — cambia a
                  Anormal solo lo alterado)
                </Label>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-1.5">
                  {Object.entries(watchedClinicos.examen_fisico ?? {}).map(
                    ([key, item]) => {
                      const esAnormal = item?.estado === "Anormal";
                      return (
                        <div
                          key={key}
                          className={`rounded border p-1.5 space-y-1 ${
                            esAnormal
                              ? "border-amber-400 bg-amber-50/60 sm:col-span-2"
                              : "border-border bg-white"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[11px] font-medium truncate">
                              {SISTEMAS_EXAMEN_FISICO_LABELS[key] ??
                                key.replace(/_/g, " ")}
                            </span>
                            <Select
                              className={`w-22 h-6 text-[11px] px-1 shrink-0 ${
                                esAnormal
                                  ? "border-amber-500 font-semibold text-amber-900"
                                  : "text-emerald-800"
                              }`}
                              value={item?.estado ?? "Normal"}
                              onChange={(e) => {
                                const nextEstado = e.target.value as
                                  | "Normal"
                                  | "Anormal";
                                setValue(
                                  `clinicos.examen_fisico.${key}.estado`,
                                  nextEstado,
                                  { shouldDirty: true }
                                );
                                if (nextEstado === "Anormal") {
                                  setValue(
                                    `clinicos.examen_fisico.${key}.hallazgo`,
                                    "",
                                    { shouldDirty: true }
                                  );
                                } else {
                                  const def =
                                    getDefaultClinicalData(sexoPaciente)
                                      .examen_fisico[key]?.hallazgo ||
                                    "Sin alteraciones";
                                  setValue(
                                    `clinicos.examen_fisico.${key}.hallazgo`,
                                    def,
                                    { shouldDirty: true }
                                  );
                                }
                              }}
                            >
                              <option value="Normal">Normal</option>
                              <option value="Anormal">Anormal</option>
                            </Select>
                          </div>
                          {esAnormal && (
                            <Input
                              className="h-7 text-xs bg-white"
                              placeholder="Describa hallazgo anormal..."
                              {...register(
                                `clinicos.examen_fisico.${key}.hallazgo`
                              )}
                            />
                          )}
                        </div>
                      );
                    }
                  )}
                </div>
              </div>

              {/* 8 Maniobras en 1 sola fila en desktop */}
              <div className="space-y-1.5 border-t border-border pt-3">
                <Label className="text-xs font-semibold">
                  Maniobras Específicas (Negativo por defecto)
                </Label>
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-1.5">
                  {(
                    [
                      ["phalen", "Phalen"],
                      ["tinel", "Tinel"],
                      ["finkelstein", "Finkelstein"],
                      ["lasegue", "Lasègue"],
                      ["romberg", "Romberg"],
                      ["adams", "Adams"],
                      ["jobe_neer", "Jobe/Neer"],
                      ["cozen", "Cozen"],
                    ] as const
                  ).map(([mk, mlabel]) => (
                    <div
                      key={mk}
                      className={`rounded border p-1.5 space-y-0.5 ${
                        watchedClinicos.maniobras?.[mk] === "Positivo"
                          ? "border-amber-400 bg-amber-50"
                          : "border-border"
                      }`}
                    >
                      <Label className="text-[10px]">{mlabel}</Label>
                      <Select
                        className="h-6 text-[11px] px-1"
                        {...register(`clinicos.maniobras.${mk}`)}
                      >
                        <option value="Negativo">Negativo</option>
                        <option value="Positivo">Positivo</option>
                        <option value="No realizado">No real.</option>
                      </Select>
                    </div>
                  ))}
                </div>
              </div>

              {/* Revisión por sistemas (16 órganos con Niega / Hallazgo) + Anexos compactos */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 border-t border-border pt-3">
                <div className="lg:col-span-8 space-y-1.5">
                  <Label className="text-xs font-semibold">
                    Revisión por Sistemas — 16 órganos (&quot;Niega&quot; por defecto; cambia a Hallazgo solo si hay síntoma)
                  </Label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {SISTEMAS_REVISION.map((s) => {
                      const sval =
                        watchedClinicos.revision_sistemas?.[s.key] ?? "Niega";
                      const tieneHallazgo =
                        sval.trim().toLowerCase() !== "niega" &&
                        sval.trim() !== "";
                      return (
                        <div
                          key={s.key}
                          className={`rounded border p-1.5 space-y-1 ${
                            tieneHallazgo
                              ? "border-amber-400 bg-amber-50/50"
                              : "border-border bg-white"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[10px] font-medium truncate">
                              {s.label}
                            </span>
                            <Select
                              className={`w-18 h-6 text-[10px] px-1 shrink-0 ${
                                tieneHallazgo
                                  ? "border-amber-500 font-semibold text-amber-900"
                                  : "text-emerald-800"
                              }`}
                              value={tieneHallazgo ? "Hallazgo" : "Niega"}
                              onChange={(e) => {
                                setValue(
                                  `clinicos.revision_sistemas.${s.key}`,
                                  e.target.value === "Niega"
                                    ? "Niega"
                                    : "Hallazgo: ",
                                  { shouldDirty: true }
                                );
                              }}
                            >
                              <option value="Niega">Niega</option>
                              <option value="Hallazgo">Hallazgo</option>
                            </Select>
                          </div>
                          {tieneHallazgo && (
                            <Input
                              className="h-6 text-[11px] bg-white"
                              placeholder="Describa síntoma..."
                              {...register(
                                `clinicos.revision_sistemas.${s.key}`
                              )}
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
                <div className="lg:col-span-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
                  <div className="rounded border border-border p-2 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold">Alturas</span>
                      <Select
                        className="w-22 h-6 text-[11px] px-1"
                        {...register("clinicos.anexos.alturas.estado")}
                      >
                        <option value="Normal">Normal</option>
                        <option value="Anormal">Anormal</option>
                        <option value="No aplica">No aplica</option>
                      </Select>
                    </div>
                    <Input
                      className="h-7 text-[11px]"
                      placeholder="Observaciones..."
                      {...register("clinicos.anexos.alturas.observaciones")}
                    />
                  </div>
                  <div className="rounded border border-border p-2 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold">
                        Osteomusc.
                      </span>
                      <Select
                        className="w-22 h-6 text-[11px] px-1"
                        {...register("clinicos.anexos.osteomuscular.estado")}
                      >
                        <option value="Normal">Normal</option>
                        <option value="Anormal">Anormal</option>
                        <option value="No aplica">No aplica</option>
                      </Select>
                    </div>
                    <Input
                      className="h-7 text-[11px]"
                      placeholder="Observaciones..."
                      {...register(
                        "clinicos.anexos.osteomuscular.observaciones"
                      )}
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* ==================== PESTAÑA 5: PARACLÍNICOS Y OPTOMETRÍA ==================== */}
        {activeTab === "paraclinicos" && (
          <Card>
            <CardContent className="p-4 space-y-3.5">
              <div className="grid grid-cols-2 sm:grid-cols-7 gap-2 pb-3 border-b border-border">
                <div>
                  <Label className="text-[11px]">AV Lejos OD</Label>
                  <Input
                    className="h-7 text-xs"
                    {...register("clinicos.optometria_detalle.lejos_od")}
                  />
                </div>
                <div>
                  <Label className="text-[11px]">AV Lejos OI</Label>
                  <Input
                    className="h-7 text-xs"
                    {...register("clinicos.optometria_detalle.lejos_oi")}
                  />
                </div>
                <div>
                  <Label className="text-[11px]">AV Cerca OD</Label>
                  <Input
                    className="h-7 text-xs"
                    {...register("clinicos.optometria_detalle.cerca_od")}
                  />
                </div>
                <div>
                  <Label className="text-[11px]">AV Cerca OI</Label>
                  <Input
                    className="h-7 text-xs"
                    {...register("clinicos.optometria_detalle.cerca_oi")}
                  />
                </div>
                <div>
                  <Label className="text-[11px]">Corrección</Label>
                  <Select
                    className="h-7 text-xs"
                    {...register("clinicos.optometria_detalle.usa_correccion")}
                  >
                    <option value="No">No</option>
                    <option value="Sí">Sí</option>
                  </Select>
                </div>
                <div>
                  <Label className="text-[11px]">Cromática</Label>
                  <Select
                    className="h-7 text-xs"
                    {...register(
                      "clinicos.optometria_detalle.vision_cromatica"
                    )}
                  >
                    <option value="Normal">Normal</option>
                    <option value="Alterada">Alterada</option>
                    <option value="No evaluada">No eval.</option>
                  </Select>
                </div>
                <div>
                  <Label className="text-[11px]">Estereopsis</Label>
                  <Input
                    className="h-7 text-xs"
                    {...register("clinicos.optometria_detalle.estereopsis")}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
                {paraclinicos.map((p, idx) => {
                  const reglaLab = buscarReglaLaboratorio(p.nombre);
                  return (
                    <div
                      key={`${p.nombre}-${idx}`}
                      className={`rounded border p-2 space-y-1.5 ${
                        p.resultado === "Anormal" ||
                        p.consentimiento === "Negativa"
                          ? "border-amber-400 bg-amber-50/50"
                          : "border-border"
                      }`}
                    >
                      <div className="grid grid-cols-12 gap-1.5 items-center">
                        <span className="col-span-4 text-xs font-medium truncate">
                          {p.nombre}
                        </span>
                        <div className="col-span-4">
                          <Select
                            className="h-7 text-[11px] px-1"
                            value={p.consentimiento ?? "No aplica"}
                            title="Consentimiento previo (Art. 18 Res. 1843)"
                            onChange={(e) =>
                              setValue(
                                `clinicos.paraclinicos.${idx}.consentimiento`,
                                e.target.value as
                                  | "Sí"
                                  | "Negativa"
                                  | "No aplica",
                                { shouldDirty: true }
                              )
                            }
                          >
                            <option value="No aplica">Cons.: N/A</option>
                            <option value="Sí">Cons.: Sí (Art. 18)</option>
                            <option value="Negativa">Negativa trabajador</option>
                          </Select>
                        </div>
                        <div className="col-span-4">
                          <Select
                            className="h-7 text-[11px] px-1"
                            value={p.resultado}
                            onChange={(e) => {
                              const res = e.target.value as
                                | "No realizado"
                                | "Normal"
                                | "Anormal";
                              setValue(
                                `clinicos.paraclinicos.${idx}.resultado`,
                                res,
                                { shouldDirty: true }
                              );
                              setValue(
                                `clinicos.paraclinicos.${idx}.realizado`,
                                res !== "No realizado",
                                { shouldDirty: true }
                              );
                              if (res !== "No realizado" && !p.consentimiento) {
                                setValue(
                                  `clinicos.paraclinicos.${idx}.consentimiento`,
                                  "Sí",
                                  { shouldDirty: true }
                                );
                              }
                              if (res === "Normal" && !p.hallazgos) {
                                setValue(
                                  `clinicos.paraclinicos.${idx}.hallazgos`,
                                  "Sin alteraciones",
                                  { shouldDirty: true }
                                );
                              } else if (res === "No realizado") {
                                setValue(
                                  `clinicos.paraclinicos.${idx}.hallazgos`,
                                  "",
                                  { shouldDirty: true }
                                );
                              }
                            }}
                          >
                            <option value="No realizado">No realizado</option>
                            <option value="Normal">Normal</option>
                            <option value="Anormal">Anormal</option>
                          </Select>
                        </div>
                      </div>

                      {reglaLab && (
                        <div className="flex items-center gap-1.5">
                          <Input
                            type="number"
                            step="0.1"
                            className="h-7 w-32 text-xs bg-white"
                            placeholder={`Valor (${reglaLab.unidad})`}
                            value={p.valor_numerico ?? ""}
                            onChange={(e) =>
                              setValue(
                                `clinicos.paraclinicos.${idx}.valor_numerico`,
                                e.target.value,
                                { shouldDirty: true }
                              )
                            }
                            onBlur={(e) => {
                              if (e.target.value.trim()) {
                                handleAplicarReglaLaboratorio(
                                  idx,
                                  p.nombre,
                                  e.target.value
                                );
                              }
                            }}
                          />
                          {!isFirmada && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="h-7 text-[11px] px-2"
                              onClick={() =>
                                handleAplicarReglaLaboratorio(
                                  idx,
                                  p.nombre,
                                  p.valor_numerico ?? ""
                                )
                              }
                            >
                              <Sparkles className="h-3 w-3 text-primary" />
                              Evaluar rango
                            </Button>
                          )}
                          <span className="text-[10px] text-muted-foreground truncate">
                            Auto-clasifica Normal/Anormal y dispara CIE-10
                          </span>
                        </div>
                      )}

                      {p.resultado !== "No realizado" && (
                        <Input
                          className="h-7 text-xs bg-white"
                          placeholder="Valor / hallazgo / interpretación..."
                          {...register(`clinicos.paraclinicos.${idx}.hallazgos`)}
                        />
                      )}

                      {p.consentimiento === "Negativa" && (
                        <Input
                          className="h-7 text-xs bg-white border-amber-400"
                          placeholder="Art. 18: Registre consecuencias explicadas ante la negativa del trabajador..."
                          {...register(
                            `clinicos.paraclinicos.${idx}.consecuencias_negativa`
                          )}
                        />
                      )}
                    </div>
                  );
                })}
              </div>

              {!isFirmada && (
                <div className="flex gap-2">
                  <Input
                    className="h-8 text-xs"
                    placeholder="Agregar otra prueba..."
                    value={customParaclinico}
                    onChange={(e) => setCustomParaclinico(e.target.value)}
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={handleAddParaclinico}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Agregar
                  </Button>
                </div>
              )}

              {/* Soportes clínicos adjuntos (bucket privado) */}
              <div className="border-t border-border pt-3 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Label className="text-xs font-semibold inline-flex items-center gap-1.5">
                    <Paperclip className="h-3.5 w-3.5 text-primary" />
                    Soportes Clínicos Adjuntos (Almacenamiento privado)
                  </Label>
                  {!isFirmada && (
                    <div className="flex items-center gap-1.5">
                      <Select
                        className="h-7 text-xs w-56"
                        value={tipoSoporte}
                        onChange={(e) => setTipoSoporte(e.target.value)}
                      >
                        {TIPOS_SOPORTE_CLINICO.map((ts) => (
                          <option key={ts} value={ts}>
                            {ts}
                          </option>
                        ))}
                      </Select>
                      <label className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-md border border-input bg-secondary/50 hover:bg-secondary text-xs font-medium cursor-pointer">
                        {uploadingSoporte ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Upload className="h-3.5 w-3.5 text-primary" />
                        )}
                        Adjuntar PDF/IMG
                        <input
                          type="file"
                          accept=".pdf,image/png,image/jpeg"
                          className="hidden"
                          onChange={handleUploadSoporte}
                          disabled={uploadingSoporte}
                        />
                      </label>
                    </div>
                  )}
                </div>

                {soportes.length === 0 ? (
                  <p className="text-[11px] text-muted-foreground">
                    Sin soportes adjuntos en este episodio.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {soportes.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => handleOpenSoporte(s)}
                        className="inline-flex items-center gap-1.5 rounded-md border border-border bg-secondary/30 hover:bg-secondary px-2.5 py-1 text-xs cursor-pointer"
                      >
                        <Paperclip className="h-3 w-3 text-primary" />
                        <span className="font-medium">{s.tipo_soporte}:</span>
                        <span className="text-muted-foreground">
                          {s.nombre_archivo}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* ==================== PESTAÑA 6: SVE, REMISIONES, ÉNFASIS Y FIRMA ==================== */}
        {activeTab === "conducta" && (
          <Card>
            <CardContent className="p-4 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                <div className="space-y-2">
                  <Label className="text-xs font-semibold">
                    Recomendaciones Médicas (para Orden de Remisión)
                  </Label>
                  <Textarea
                    rows={3}
                    className="text-xs"
                    {...register("clinicos.recomendaciones_medicas")}
                  />
                  {!isFirmada && (
                    <Select
                      className="h-7 text-xs"
                      value={recGeneralSelect}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val) {
                          setValue(
                            "clinicos.recomendaciones",
                            appendUniqueLines(watchedClinicos.recomendaciones, [
                              val,
                            ]),
                            { shouldDirty: true }
                          );
                          setRecGeneralSelect("");
                          toast.success(
                            "Recomendación agregada al certificado."
                          );
                        }
                      }}
                    >
                      <option value="">
                        + Insertar recomendación general en Certificado...
                      </option>
                      {RECOMENDACIONES_GENERALES_CATALOGO.map((rg) => (
                        <option key={rg} value={rg}>
                          {rg}
                        </option>
                      ))}
                    </Select>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <Label className="text-xs">Fecha de revaloración</Label>
                    <Input
                      type="date"
                      className="h-8 text-xs"
                      {...register("clinicos.fecha_revaloracion")}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Detalle seguimiento</Label>
                    <Input
                      className="h-8 text-xs"
                      placeholder="Ej. Control en 3 meses..."
                      {...register("clinicos.detalle_seguimiento")}
                    />
                  </div>
                  {requiereAnalisis && (
                    <div className="col-span-2 space-y-1">
                      <Label className="text-xs text-amber-900 font-semibold">
                        Análisis Clínico / Plan de Reintegro (Obligatorio en{" "}
                        {atencion.tipo_evaluacion})
                      </Label>
                      <Textarea
                        rows={2}
                        className="text-xs border-amber-300 bg-amber-50/40"
                        {...register("clinicos.analisis_tratamiento")}
                      />
                    </div>
                  )}
                </div>
              </div>

              {enfasisActuales.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 border-t border-border pt-3">
                  {enfasisActuales.map((enf) => (
                    <div
                      key={enf}
                      className="flex items-center justify-between gap-2 rounded border border-border p-2 text-xs"
                    >
                      <span className="font-medium truncate">{enf}</span>
                      <Select
                        className="w-36 h-7 text-xs"
                        value={
                          watchedClinicos.concepto_por_enfasis?.[enf] ?? "Apto"
                        }
                        onChange={(e) =>
                          setValue(
                            "clinicos.concepto_por_enfasis",
                            {
                              ...(watchedClinicos.concepto_por_enfasis ?? {}),
                              [enf]: e.target.value,
                            },
                            { shouldDirty: true }
                          )
                        }
                      >
                        {CONCEPTOS_POR_ENFASIS.map((ce) => (
                          <option key={ce} value={ce}>
                            {ce}
                          </option>
                        ))}
                      </Select>
                    </div>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 border-t border-border pt-3">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">
                    Sistemas de Vigilancia Epidemiológica (SVE)
                  </Label>
                  <div className="flex flex-wrap gap-1.5">
                    {CATALOGO_SVE.map((sveItem) => {
                      const active = sveActuales.includes(sveItem);
                      return (
                        <button
                          key={sveItem}
                          type="button"
                          disabled={isFirmada}
                          onClick={() =>
                            toggleInField("clinicos.sve", sveActuales, sveItem)
                          }
                          className={`text-xs px-2.5 py-1 rounded-full border cursor-pointer ${
                            active
                              ? "bg-primary text-primary-foreground border-primary"
                              : "bg-white text-foreground border-border"
                          }`}
                        >
                          {sveItem}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">
                    Especialidades de Remisión
                  </Label>
                  <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto">
                    {ESPECIALIDADES_REMISION.map((rem) => {
                      const active = remisionesActuales.includes(rem);
                      return (
                        <button
                          key={rem}
                          type="button"
                          disabled={isFirmada}
                          onClick={() =>
                            toggleInField(
                              "clinicos.remisiones",
                              remisionesActuales,
                              rem
                            )
                          }
                          className={`text-[11px] px-2 py-0.5 rounded-full border cursor-pointer ${
                            active
                              ? "bg-primary text-primary-foreground border-primary"
                              : "bg-white text-foreground border-border"
                          }`}
                        >
                          {rem}
                        </button>
                      );
                    })}
                  </div>
                  <Input
                    className="h-7 text-xs"
                    placeholder="Observaciones para la orden de remisión..."
                    {...register("clinicos.observaciones_remision")}
                  />
                </div>
              </div>

              <div className="border-t border-border pt-3">
                <SignaturePad
                  disabled={isFirmada}
                  label="Firma digital del trabajador (Constancia de consentimiento y recibo — Art. 19)"
                  helperText="Si el trabajador ya firmó en el portal QR, su firma aparece aquí precargada."
                  value={firmaTrabajadorActual}
                  onChange={(dataUrl) =>
                    setValue("clinicos.firma_trabajador", dataUrl, {
                      shouldDirty: true,
                    })
                  }
                />
              </div>
            </CardContent>
          </Card>
        )}

        {isFirmada && (
          <Card className="border-emerald-200 bg-emerald-50/40">
            <CardContent className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-emerald-900">
                <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                Documentos oficiales listos para descarga
              </div>
              <DownloadPdfButtons
                atencion={atencion}
                autorreporte={watchedAutorreporte}
                clinicos={watchedClinicos}
                notasEvolucion={notasEvolucion}
              />
            </CardContent>
          </Card>
        )}
      </fieldset>

      {/* ================= NOTAS ACLARATORIAS / EVOLUCIONES / ÓRDENES MÉDICAS (INALTERABLE POST-FIRMA) ================= */}
      {(activeTab === "conducta" || isFirmada) && (
        <Card className="border-border">
          <CardHeader className="py-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <FilePlus2 className="h-4 w-4 text-primary" />
              Notas Aclaratorias, Evoluciones y Órdenes Médicas (Registro inalterable)
              {notasEvolucion.length > 0 && (
                <Badge variant="info">{notasEvolucion.length}</Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-2 items-start">
              <div className="md:col-span-3">
                <Select
                  className="h-8 text-xs"
                  value={notaTipo}
                  onChange={(e) =>
                    setNotaTipo(e.target.value as NotaEvolucionHCO["tipo"])
                  }
                >
                  <option value="Nota aclaratoria">Nota aclaratoria</option>
                  <option value="Evolución">Evolución clínica</option>
                  <option value="Orden médica">Orden médica / Paraclínico</option>
                </Select>
              </div>
              <div className="md:col-span-7">
                <Input
                  className="h-8 text-xs"
                  placeholder="Escriba nota aclaratoria, evolución o solicitud de orden médica (queda sellada con fecha y autor)..."
                  value={notaContenido}
                  onChange={(e) => setNotaContenido(e.target.value)}
                />
              </div>
              <div className="md:col-span-2">
                <Button
                  type="button"
                  size="sm"
                  className="w-full h-8 text-xs"
                  onClick={handleAddNotaEvolucion}
                  disabled={savingNota || !notaContenido.trim()}
                >
                  {savingNota ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Plus className="h-3.5 w-3.5" />
                  )}
                  Registrar
                </Button>
              </div>
            </div>

            {notasEvolucion.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                Sin notas adicionales registradas. Puedes añadir evoluciones u
                órdenes médicas incluso después de firmar la historia clínica.
              </p>
            ) : (
              <div className="space-y-1.5">
                {notasEvolucion.map((n) => (
                  <div
                    key={n.id}
                    className="rounded-lg border border-border bg-secondary/20 px-3 py-2 text-xs space-y-0.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge
                        variant={
                          n.tipo === "Orden médica"
                            ? "warning"
                            : n.tipo === "Evolución"
                              ? "info"
                              : "outline"
                        }
                        className="text-[10px]"
                      >
                        {n.tipo}
                      </Badge>
                      <span className="text-[11px] text-muted-foreground">
                        {new Date(n.created_at).toLocaleString("es-CO")}
                        {n.medico_nombre ? ` · ${n.medico_nombre}` : ""}
                      </span>
                    </div>
                    <p className="text-foreground whitespace-pre-wrap pt-0.5">
                      {n.contenido}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* ================= MODAL: CRITERIOS ESPECÍFICOS DE EMPRESA ================= */}
      {showCriteriosModal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-card rounded-xl border border-border shadow-xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-5 space-y-4">
            <div className="flex items-start justify-between gap-3 border-b border-border pb-3">
              <div>
                <h2 className="text-base font-bold flex items-center gap-2">
                  <Building2 className="h-4 w-4 text-primary" />
                  Criterios Específicos de Empresa
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Profesiograma / requisitos definidos para{" "}
                  <strong>{atencion.empresa_usuaria?.razon_social}</strong> (Cargo:{" "}
                  {atencion.cargo}).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCriteriosModal(false)}
                className="text-muted-foreground hover:text-foreground cursor-pointer p-1"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {(() => {
              const criterios =
                atencion.empresa_usuaria?.criterios_empresa ?? {};
              const cumplimiento =
                watchedClinicos.criterios_empresa_cumplimiento ?? {};
              const tieneAlguno = AREAS_CRITERIOS_EMPRESA.some((a) =>
                Boolean(criterios[a.key]?.aplica || criterios[a.key]?.criterio?.trim())
              );

              return (
                <div className="space-y-3">
                  {!tieneAlguno && (
                    <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                      Esta empresa aún no tiene criterios específicos
                      configurados. Puedes definirlos en el módulo{" "}
                      <Link
                        href="/dashboard/empresas"
                        className="underline font-semibold"
                      >
                        Empresas
                      </Link>
                      . Aun así puedes marcar el cumplimiento por área clínica:
                    </div>
                  )}

                  {criterios.observaciones_generales && (
                    <div className="rounded-lg border border-border bg-secondary/30 p-2.5 text-xs">
                      <strong>Observaciones generales del cliente:</strong>{" "}
                      {criterios.observaciones_generales}
                    </div>
                  )}

                  <div className="space-y-2">
                    {AREAS_CRITERIOS_EMPRESA.map((area) => {
                      const areaCfg = criterios[area.key];
                      const textoCriterio = areaCfg?.criterio?.trim();
                      const estado = cumplimiento[area.key] ?? "No aplica";
                      return (
                        <div
                          key={area.key}
                          className={`rounded-lg border p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                            estado === "No cumple"
                              ? "border-amber-400 bg-amber-50/50"
                              : estado === "Cumple"
                                ? "border-emerald-300 bg-emerald-50/40"
                                : "border-border"
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <p className="text-xs font-semibold">
                                {area.label}
                              </p>
                              {areaCfg?.aplica && (
                                <Badge variant="info" className="text-[10px]">
                                  Requerido por empresa
                                </Badge>
                              )}
                            </div>
                            <p className="text-[11px] text-muted-foreground">
                              {textoCriterio ||
                                (areaCfg?.aplica
                                  ? "Área requerida según profesiograma del cliente"
                                  : "Sin criterio específico definido")}
                            </p>
                          </div>
                          <Select
                            className="h-7 w-32 text-xs shrink-0 bg-white"
                            disabled={isFirmada}
                            value={estado}
                            onChange={(e) =>
                              setValue(
                                "clinicos.criterios_empresa_cumplimiento",
                                {
                                  ...cumplimiento,
                                  [area.key]: e.target.value as
                                    | "Cumple"
                                    | "No cumple"
                                    | "No aplica",
                                },
                                { shouldDirty: true }
                              )
                            }
                          >
                            <option value="No aplica">No aplica</option>
                            <option value="Cumple">Cumple</option>
                            <option value="No cumple">No cumple</option>
                          </Select>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })()}

            <div className="flex justify-end gap-2 pt-2 border-t border-border">
              <Button
                type="button"
                size="sm"
                onClick={() => setShowCriteriosModal(false)}
              >
                Cerrar panel
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
