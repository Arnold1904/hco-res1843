"use client";

import { use, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useForm } from "react-hook-form";
import { createClient } from "@/lib/supabase/client";
import { getErrorMessage } from "@/lib/utils";
import {
  CATALOGO_SVE,
  CONCEPTOS_APTITUD,
  CONCEPTOS_POR_ENFASIS,
  DEFAULT_AUTORREPORTE,
  ENFASIS_OCUPACIONALES,
  EPP_COMUNES,
  ESPECIALIDADES_REMISION,
  JORNADAS_LABORALES,
  NIVELES_EXPOSICION_GTC45,
  RECOMENDACIONES_GENERALES_CATALOGO,
  RIESGOS_GTC45,
  SINTOMAS_AUTORREPORTE,
  SISTEMAS_EXAMEN_FISICO_LABELS,
  SISTEMAS_REVISION,
  TEMPORALIDADES_RESTRICCION,
  TIPO_EVALUACION_LABELS,
  calcularEdad,
  calcularIMC,
  clasificarTensionAHA,
  getDefaultClinicalData,
} from "@/lib/hco-mvp-config";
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
  Sexo,
} from "@/types/hco";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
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
  CheckCircle2,
  ClipboardCheck,
  FileSignature,
  Loader2,
  Lock,
  Plus,
  Save,
  Sparkles,
  Stethoscope,
  Trash2,
  User,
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

type TabKey = "identificacion" | "signos" | "paraclinicos" | "concepto";

const TABS: Array<{ key: TabKey; label: string; icon: React.ElementType }> = [
  { key: "identificacion", label: "1. Identificación, Cargo y Autorreporte", icon: User },
  { key: "signos", label: "2. Signos Vitales y Examen Físico", icon: Activity },
  { key: "paraclinicos", label: "3. Paraclínicos, Alertas y CIE-10", icon: Stethoscope },
  { key: "concepto", label: "4. Concepto, Remisión y Cierre", icon: ClipboardCheck },
];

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
    },
    antecedentes_familiares: {
      ...base.antecedentes_familiares,
      ...(raw.antecedentes_familiares ?? {}),
    },
    gineco_obstetricos: {
      ...base.gineco_obstetricos!,
      ...(raw.gineco_obstetricos ?? {}),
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
    historia_laboral:
      raw.historia_laboral && raw.historia_laboral.length > 0
        ? raw.historia_laboral
        : base.historia_laboral,
  };
}

function mergeClinicos(
  sexo: Sexo,
  raw?: Partial<DatosClinicos>,
  autorreporte?: DatosAutorreporte
): DatosClinicos {
  const base = getDefaultClinicalData(sexo);
  if (!raw || Object.keys(raw).length === 0) {
    return {
      ...base,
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
    firma_trabajador:
      raw.firma_trabajador || autorreporte?.firma_trabajador || "",
  };
}

function appendUniqueLines(existing: string | undefined, incoming: string[]): string {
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

export default function ConsultaMedicaPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [signing, setSigning] = useState(false);
  const [activeTab, setActiveTab] = useState<TabKey>("identificacion");
  const [atencion, setAtencion] = useState<AtencionHCO | null>(null);
  const [cie10Search, setCie10Search] = useState("");
  const [cie10Select, setCie10Select] = useState("");
  const [customParaclinico, setCustomParaclinico] = useState("");
  const [recGeneralSelect, setRecGeneralSelect] = useState("");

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
      // Intentar consulta incluyendo ips_sede; si la tabla ips_sedes aún no se ha migrado, hacer fallback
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
      const mergedClin = mergeClinicos(sexo, typed.datos_clinicos, mergedAuto);
      reset({
        autorreporte: mergedAuto,
        clinicos: mergedClin,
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

  // Observación reactiva completa para cálculos, alertas y contador de pendientes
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
    [
      atencion,
      watchedClinicos.diagnosticos,
      watchedClinicos.restricciones,
    ]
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

    // Si solo estaba Z100/Z000 por defecto y se agrega un diagnóstico patológico, reemplazar Z100 como principal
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
        `Completa los campos obligatorios antes de firmar (${faltantes.length}): ${faltantes
          .slice(0, 3)
          .join(", ")}${faltantes.length > 3 ? "..." : ""}`
      );
      return;
    }

    const confirmed = window.confirm(
      "¿Estás seguro de firmar y cerrar esta Historia Clínica Ocupacional? Conforme al art. 30 de la Resolución 1843 de 2025, pasará a estado inmutable de solo lectura y se habilitarán los 3 PDFs oficiales."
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
      toast.success("Historia Clínica firmada y cerrada. PDFs disponibles.");
      await loadAtencion();
    } catch (err) {
      toast.error(getErrorMessage(err, "Error firmando historia"));
    } finally {
      setSigning(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin mr-2" />
        Cargando consulta médica ocupacional...
      </div>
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

  const autorreporteCargado = Boolean(
    watchedAutorreporte.consentimiento_aceptado ||
      atencion.estado !== "pendiente_qr"
  );

  const nombrePrestador =
    atencion.ips_sede?.razon_social ||
    watchedClinicos.prestador_snapshot?.razon_social;

  return (
    <div className="space-y-5 pb-14">
      {/* Encabezado */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <Link
            href="/dashboard/historias"
            className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Volver a bandeja de historias
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">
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
                ? "Firmada e Inmutable"
                : atencion.estado === "en_consulta"
                  ? "En consulta"
                  : "Pendiente QR"}
            </Badge>
            {nombrePrestador && (
              <Badge variant="outline" className="text-xs">
                IPS: {nombrePrestador}
              </Badge>
            )}
          </div>
          <p className="text-xs text-muted-foreground">
            HCO #{atencion.codigo} · {atencion.paciente?.tipo_doc}{" "}
            {atencion.paciente?.documento} ·{" "}
            {edadPaciente !== null ? `${edadPaciente} años` : "—"} · Sexo{" "}
            {atencion.paciente?.sexo} ·{" "}
            {TIPO_EVALUACION_LABELS[atencion.tipo_evaluacion] ??
              atencion.tipo_evaluacion}{" "}
            · {atencion.empresa_usuaria?.razon_social} ({atencion.cargo})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isFirmada ? (
            <>
              <Button
                type="button"
                variant="outline"
                onClick={handleGuardarBorrador}
                disabled={saving || signing}
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                Guardar borrador
              </Button>
              <Button
                type="button"
                onClick={handleFirmarYCerrar}
                disabled={saving || signing}
              >
                {signing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <FileSignature className="h-4 w-4" />
                )}
                Firmar y Cerrar Historia
              </Button>
            </>
          ) : (
            <DownloadPdfButtons
              atencion={atencion}
              autorreporte={watchedAutorreporte}
              clinicos={watchedClinicos}
            />
          )}
        </div>
      </div>

      {/* Barra inductiva de control (equivalente a fila 4 de HCO_Res1843_Plantilla.xlsx) */}
      {!isFirmada && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 rounded-lg border border-border bg-card p-3 text-xs">
          <div className="flex items-center justify-between sm:justify-start gap-2">
            <span className="text-muted-foreground">
              Campos obligatorios pendientes:
            </span>
            <Badge variant={camposPendientes.length === 0 ? "success" : "warning"}>
              {camposPendientes.length === 0
                ? "0 (Lista para firmar)"
                : `${camposPendientes.length} pendiente(s)`}
            </Badge>
          </div>
          <div className="flex items-center justify-between sm:justify-start gap-2">
            <span className="text-muted-foreground">Autorreporte QR:</span>
            <Badge variant={autorreporteCargado ? "success" : "outline"}>
              {autorreporteCargado ? "CARGADO" : "PENDIENTE"}
            </Badge>
          </div>
          <div className="flex items-center justify-between sm:justify-start gap-2">
            <span className="text-muted-foreground">
              Consentimiento y firma trabajador:
            </span>
            <Badge
              variant={
                watchedClinicos.firma_trabajador ||
                watchedAutorreporte.firma_trabajador
                  ? "success"
                  : "warning"
              }
            >
              {watchedClinicos.firma_trabajador ||
              watchedAutorreporte.firma_trabajador
                ? "FIRMADO"
                : "PENDIENTE"}
            </Badge>
          </div>
          {camposPendientes.length > 0 && (
            <div className="sm:col-span-3 text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded px-2.5 py-1.5">
              <strong>Pendientes por completar:</strong>{" "}
              {camposPendientes.join(" · ")}
            </div>
          )}
        </div>
      )}

      {isFirmada && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          <Lock className="h-4 w-4 shrink-0" />
          <span>
            Esta historia clínica fue firmada y cerrada conforme al art. 30 de
            la Resolución 1843 de 2025. Se encuentra protegida contra edición en
            interfaz y en base de datos.
          </span>
        </div>
      )}

      {/* Navegación por 4 pestañas */}
      <div className="flex gap-1.5 overflow-x-auto border-b border-border pb-2">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setActiveTab(t.key)}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                active
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "bg-card text-muted-foreground border border-border hover:bg-secondary"
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
              {t.key === "paraclinicos" && alertasClinicas.length > 0 && (
                <span className="ml-1 rounded-full bg-amber-500 text-white px-1.5 py-0.2 text-[10px] font-bold">
                  {alertasClinicas.length}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Fieldset global bloqueado cuando estado === 'firmada' */}
      <fieldset disabled={isFirmada} className="space-y-6">
        {/* ================= PESTAÑA 1: IDENTIFICACIÓN, CARGO Y AUTORREPORTE ================= */}
        {activeTab === "identificacion" && (
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  Resumen de Admisión, Empleador y Trabajador
                </CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <div>
                  <p className="text-xs text-muted-foreground">Empleador / NIT</p>
                  <p className="font-medium">
                    {atencion.empresa_usuaria?.razon_social} (
                    {atencion.empresa_usuaria?.nit})
                    {atencion.empresa_usuaria?.clase_riesgo
                      ? ` · Riesgo ${atencion.empresa_usuaria.clase_riesgo}`
                      : ""}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">
                    Empresa en misión (EST)
                  </p>
                  <p className="font-medium">
                    {atencion.empresa_mision
                      ? `${atencion.empresa_mision.razon_social} (${atencion.empresa_mision.nit})`
                      : "NO APLICA"}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">EPS / ARL / AFP</p>
                  <p className="font-medium">
                    {[atencion.eps, atencion.arl, atencion.afp]
                      .filter(Boolean)
                      .join(" / ") || "No registrado"}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">
                    Contacto / Emergencia
                  </p>
                  <p className="font-medium text-xs">
                    Tel:{" "}
                    {watchedAutorreporte.datos_personales_reportados?.telefono ||
                      atencion.paciente?.telefono ||
                      "—"}{" "}
                    · Emerg:{" "}
                    {watchedAutorreporte.datos_personales_reportados
                      ?.contacto_emergencia ||
                      atencion.paciente?.contacto_emergencia ||
                      "—"}
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Sección 4 Excel: Información y Perfil del Cargo (Art. 16 Res. 1843) */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  Información y Perfil del Cargo Evaluado (Art. 16 Res. 1843)
                </CardTitle>
                <CardDescription>
                  Registra las condiciones de jornada, antigüedad y recepción de
                  insumos técnicos entregados por el empleador.
                </CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3.5">
                <div className="space-y-1">
                  <Label>Área / Sección</Label>
                  <Input
                    placeholder="Operaciones, Planta, Administración..."
                    {...register("clinicos.info_cargo.area")}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Jornada laboral</Label>
                  <Select {...register("clinicos.info_cargo.jornada")}>
                    {JORNADAS_LABORALES.map((j) => (
                      <option key={j} value={j}>
                        {j}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label>Horas / día</Label>
                  <Input
                    type="number"
                    placeholder="8"
                    {...register("clinicos.info_cargo.horas_dia")}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Antigüedad en el cargo (años)</Label>
                  <Input
                    placeholder="Ej. Aspirante / 2 años"
                    {...register("clinicos.info_cargo.antiguedad_anios")}
                  />
                </div>
                <div className="space-y-1 md:col-span-2">
                  <Label>¿Perfil del cargo recibido del empleador?</Label>
                  <Select
                    {...register("clinicos.info_cargo.perfil_cargo_recibido")}
                  >
                    <option value="Sí">Sí</option>
                    <option value="No">No</option>
                  </Select>
                </div>
                <div className="space-y-1 md:col-span-2">
                  <Label>¿Matriz de peligros (IPEVR) recibida?</Label>
                  <Select
                    {...register("clinicos.info_cargo.matriz_peligros_recibida")}
                  >
                    <option value="Sí">Sí</option>
                    <option value="No">No</option>
                  </Select>
                </div>
                <div className="space-y-1 sm:col-span-2 md:col-span-4">
                  <Label>Funciones y tareas principales del cargo</Label>
                  <Textarea
                    rows={2}
                    placeholder="Descripción de tareas y exigencias del puesto..."
                    {...register("clinicos.info_cargo.funciones_tareas")}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Riesgos GTC 45 con niveles de exposición y EPP del cargo actual */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  Factores de Riesgo GTC 45 (Niveles de Exposición y Controles)
                </CardTitle>
                <CardDescription>
                  Marca los peligros del cargo actual y especifica nivel de
                  exposición, horas/día y medidas de control (art. 29 Res. 1843).
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label className="mb-2 block">Factores de riesgo (GTC 45)</Label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {RIESGOS_GTC45.map((r) => (
                      <label
                        key={r}
                        className="flex items-start gap-2 rounded-md border border-border p-2 text-xs cursor-pointer hover:bg-secondary/40"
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
                </div>

                {riesgosActuales.length > 0 && (
                  <div className="space-y-2 rounded-lg border border-border bg-secondary/20 p-3">
                    <Label className="text-xs font-semibold">
                      Nivel de exposición y medidas de control por peligro seleccionado
                    </Label>
                    {riesgosActuales.map((r) => (
                      <div
                        key={r}
                        className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center bg-white p-2 rounded border border-border text-xs"
                      >
                        <div className="md:col-span-4 font-medium">{r}</div>
                        <div className="md:col-span-2">
                          <Select
                            className="h-8 text-xs"
                            value={riesgosDetalle[r]?.nivel ?? "Medio"}
                            onChange={(e) =>
                              setValue(
                                `clinicos.riesgos_cargo_detalle.${r}`,
                                {
                                  nivel: e.target.value as NivelExposicionGTC45,
                                  horas_dia: riesgosDetalle[r]?.horas_dia ?? "8",
                                  medidas_control:
                                    riesgosDetalle[r]?.medidas_control ?? "",
                                },
                                { shouldDirty: true }
                              )
                            }
                          >
                            {NIVELES_EXPOSICION_GTC45.map((niv) => (
                              <option key={niv} value={niv}>
                                Nivel {niv}
                              </option>
                            ))}
                          </Select>
                        </div>
                        <div className="md:col-span-2">
                          <Input
                            className="h-8 text-xs"
                            placeholder="h/día (ej. 8)"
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
                            className="h-8 text-xs"
                            placeholder="Medida de control / EPP específico..."
                            value={riesgosDetalle[r]?.medidas_control ?? ""}
                            onChange={(e) =>
                              setValue(
                                `clinicos.riesgos_cargo_detalle.${r}`,
                                {
                                  nivel: riesgosDetalle[r]?.nivel ?? "Medio",
                                  horas_dia: riesgosDetalle[r]?.horas_dia ?? "8",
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

                <div>
                  <Label className="mb-2 block">EPP requeridos en el cargo</Label>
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
                          className={`text-xs px-3 py-1.5 rounded-full border transition-colors cursor-pointer disabled:cursor-not-allowed ${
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

            {/* Autorreporte completo editable y verificable por el médico */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  Autorreporte del Trabajador — Verificación en Anamnesis
                </CardTitle>
                <CardDescription>
                  Precargado desde el portal móvil QR. Verifica cada bloque y
                  marca si fue Verificado o Corregido durante la consulta.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Síntomas positivos reportados */}
                <div className="rounded-lg border border-border bg-secondary/30 p-3 space-y-2">
                  <Label className="text-xs font-semibold">
                    Síntomas actuales reportados por el trabajador
                  </Label>
                  {sintomasPositivos.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      Niega los 16 síntomas del cuestionario previo.
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {sintomasPositivos.map((s) => (
                        <Badge key={s.key} variant="warning">
                          Sí: {s.label}
                        </Badge>
                      ))}
                    </div>
                  )}
                  {watchedAutorreporte.observaciones_trabajador && (
                    <p className="text-xs text-foreground">
                      <strong>Observación del trabajador:</strong>{" "}
                      {watchedAutorreporte.observaciones_trabajador}
                    </p>
                  )}
                </div>

                {/* Historia laboral previa editable */}
                <div className="space-y-3 border-t border-border pt-4">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm font-semibold">
                      Historia Laboral Previa
                    </Label>
                    <label className="flex items-center gap-2 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        className="accent-primary"
                        {...register("autorreporte.primer_empleo")}
                      />
                      <span>Primer empleo (sin experiencia previa)</span>
                    </label>
                  </div>

                  {!watchedAutorreporte.primer_empleo && (
                    <div className="space-y-2">
                      {(watchedAutorreporte.historia_laboral ?? []).map(
                        (emp, idx) => (
                          <div
                            key={idx}
                            className="grid grid-cols-1 sm:grid-cols-12 gap-2 rounded-lg border border-border p-2.5 text-xs items-center"
                          >
                            <div className="sm:col-span-3">
                              <Input
                                className="h-8 text-xs"
                                placeholder="Empresa anterior"
                                {...register(
                                  `autorreporte.historia_laboral.${idx}.empresa`
                                )}
                              />
                            </div>
                            <div className="sm:col-span-3">
                              <Input
                                className="h-8 text-xs"
                                placeholder="Cargo / oficio"
                                {...register(
                                  `autorreporte.historia_laboral.${idx}.cargo`
                                )}
                              />
                            </div>
                            <div className="sm:col-span-3">
                              <Input
                                className="h-8 text-xs"
                                placeholder="Actividad económica"
                                {...register(
                                  `autorreporte.historia_laboral.${idx}.actividad_economica`
                                )}
                              />
                            </div>
                            <div className="sm:col-span-2">
                              <Input
                                className="h-8 text-xs"
                                placeholder="Años"
                                {...register(
                                  `autorreporte.historia_laboral.${idx}.tiempo`
                                )}
                              />
                            </div>
                            <div className="sm:col-span-1 text-right">
                              {!isFirmada && (
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => {
                                    const curr =
                                      getValues(
                                        "autorreporte.historia_laboral"
                                      ) ?? [];
                                    setValue(
                                      "autorreporte.historia_laboral",
                                      curr.filter((_, i) => i !== idx),
                                      { shouldDirty: true }
                                    );
                                  }}
                                >
                                  <Trash2 className="h-3.5 w-3.5 text-destructive" />
                                </Button>
                              )}
                            </div>
                            {emp.riesgos?.length > 0 && (
                              <div className="sm:col-span-12 text-[11px] text-muted-foreground">
                                Riesgos: {emp.riesgos.join(", ")} · EPP:{" "}
                                {emp.epp?.length ? emp.epp.join(", ") : "Ninguno"}
                              </div>
                            )}
                          </div>
                        )
                      )}
                      {!isFirmada && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            const curr =
                              getValues("autorreporte.historia_laboral") ?? [];
                            setValue(
                              "autorreporte.historia_laboral",
                              [
                                ...curr,
                                {
                                  empresa: "",
                                  cargo: "",
                                  actividad_economica: "",
                                  tiempo: "",
                                  riesgos: [],
                                  epp: [],
                                },
                              ],
                              { shouldDirty: true }
                            );
                          }}
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Añadir empleo anterior
                        </Button>
                      )}
                    </div>
                  )}
                </div>

                {/* AT, EL e Incapacidades último año con verificación */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 border-t border-border pt-4">
                  {(
                    [
                      ["accidentes_trabajo", "Accidentes de trabajo"],
                      ["enfermedad_laboral", "Enfermedad laboral"],
                      ["incapacidades_ultimo_anio", "Incapacidades último año"],
                    ] as const
                  ).map(([k, label]) => (
                    <div
                      key={k}
                      className="space-y-2 rounded-lg border border-border p-3"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <Label className="text-xs">{label}</Label>
                        <div className="flex gap-1">
                          <Select
                            className="w-16 h-7 text-xs px-1.5"
                            {...register(`autorreporte.${k}.tiene`)}
                          >
                            <option value="No">No</option>
                            <option value="Sí">Sí</option>
                          </Select>
                          <Select
                            className="w-24 h-7 text-xs px-1.5"
                            {...register(`autorreporte.${k}.verificacion`)}
                          >
                            <option value="Verificado">Verificado</option>
                            <option value="Corregido">Corregido</option>
                          </Select>
                        </div>
                      </div>
                      <Textarea
                        rows={2}
                        className="text-xs"
                        placeholder="Niega / especificar detalle..."
                        {...register(`autorreporte.${k}.detalle`)}
                      />
                    </div>
                  ))}
                </div>

                {/* Antecedentes personales y familiares con Verificación */}
                <div className="space-y-2 border-t border-border pt-4">
                  <Label className="text-sm font-semibold">
                    Antecedentes Personales y Familiares
                  </Label>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {(
                      [
                        ["patologicos", "Patológicos"],
                        ["quirurgicos", "Quirúrgicos"],
                        ["traumaticos", "Traumáticos"],
                        ["farmacologicos", "Farmacológicos"],
                        ["alergicos", "Alérgicos"],
                        ["hospitalizaciones", "Hospitalizaciones"],
                        ["salud_mental", "Salud mental"],
                        ["transfusiones", "Transfusiones"],
                      ] as const
                    ).map(([k, label]) => (
                      <div
                        key={k}
                        className="rounded-lg border border-border p-2.5 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <Label className="text-xs">{label}</Label>
                          <div className="flex gap-1">
                            <Select
                              className="w-16 h-7 text-xs px-1.5"
                              {...register(
                                `autorreporte.antecedentes_personales.${k}.tiene`
                              )}
                            >
                              <option value="No">No</option>
                              <option value="Sí">Sí</option>
                            </Select>
                            <Select
                              className="w-24 h-7 text-xs px-1.5"
                              {...register(
                                `autorreporte.antecedentes_personales.${k}.verificacion`
                              )}
                            >
                              <option value="Verificado">Verificado</option>
                              <option value="Corregido">Corregido</option>
                            </Select>
                          </div>
                        </div>
                        <Input
                          className="h-8 text-xs"
                          placeholder="Sin antecedentes / detalle..."
                          {...register(
                            `autorreporte.antecedentes_personales.${k}.detalle`
                          )}
                        />
                      </div>
                    ))}

                    <div className="rounded-lg border border-border p-2.5 space-y-1.5 md:col-span-2">
                      <div className="flex items-center justify-between gap-2">
                        <Label className="text-xs">Antecedentes familiares</Label>
                        <div className="flex gap-1">
                          <Select
                            className="w-16 h-7 text-xs px-1.5"
                            {...register(
                              "autorreporte.antecedentes_familiares.tiene"
                            )}
                          >
                            <option value="No">No</option>
                            <option value="Sí">Sí</option>
                          </Select>
                          <Select
                            className="w-24 h-7 text-xs px-1.5"
                            {...register(
                              "autorreporte.antecedentes_familiares.verificacion"
                            )}
                          >
                            <option value="Verificado">Verificado</option>
                            <option value="Corregido">Corregido</option>
                          </Select>
                        </div>
                      </div>
                      <Input
                        className="h-8 text-xs"
                        placeholder="HTA, diabetes, cáncer, cardiopatías..."
                        {...register(
                          "autorreporte.antecedentes_familiares.detalle"
                        )}
                      />
                    </div>
                  </div>
                </div>

                {/* Gineco-obstétricos completos (solo si sexo === 'F') */}
                {esMujer && (
                  <div className="space-y-3 border-t border-border pt-4">
                    <Label className="text-sm font-semibold">
                      Antecedentes Gineco-Obstétricos (Arts. 21-22 Res. 1843)
                    </Label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2.5">
                      <div className="space-y-1">
                        <Label className="text-xs">Menarquia</Label>
                        <Input
                          className="h-8 text-xs"
                          {...register(
                            "autorreporte.gineco_obstetricos.menarquia"
                          )}
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Ciclos</Label>
                        <Input
                          className="h-8 text-xs"
                          {...register("autorreporte.gineco_obstetricos.ciclos")}
                        />
                      </div>
                      <div className="space-y-1 col-span-2">
                        <Label className="text-xs">FUM</Label>
                        <Input
                          type="date"
                          className="h-8 text-xs"
                          {...register("autorreporte.gineco_obstetricos.fum")}
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">G / P / A</Label>
                        <div className="grid grid-cols-3 gap-1">
                          <Input
                            className="h-8 text-xs px-1 text-center"
                            {...register(
                              "autorreporte.gineco_obstetricos.gestaciones"
                            )}
                          />
                          <Input
                            className="h-8 text-xs px-1 text-center"
                            {...register(
                              "autorreporte.gineco_obstetricos.partos"
                            )}
                          />
                          <Input
                            className="h-8 text-xs px-1 text-center"
                            {...register(
                              "autorreporte.gineco_obstetricos.abortos"
                            )}
                          />
                        </div>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">C / V</Label>
                        <div className="grid grid-cols-2 gap-1">
                          <Input
                            className="h-8 text-xs px-1 text-center"
                            {...register(
                              "autorreporte.gineco_obstetricos.cesareas"
                            )}
                          />
                          <Input
                            className="h-8 text-xs px-1 text-center"
                            {...register(
                              "autorreporte.gineco_obstetricos.vivos"
                            )}
                          />
                        </div>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">¿Planifica?</Label>
                        <Select
                          className="h-8 text-xs"
                          {...register(
                            "autorreporte.gineco_obstetricos.planifica"
                          )}
                        >
                          <option value="No">No</option>
                          <option value="Sí">Sí</option>
                        </Select>
                      </div>
                      <div className="space-y-1 col-span-2">
                        <Label className="text-xs">Método planificación</Label>
                        <Input
                          className="h-8 text-xs"
                          {...register(
                            "autorreporte.gineco_obstetricos.metodo_planificacion"
                          )}
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Últ. citología</Label>
                        <Input
                          type="date"
                          className="h-8 text-xs"
                          {...register(
                            "autorreporte.gineco_obstetricos.ultima_citologia"
                          )}
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Resultado citología</Label>
                        <Input
                          className="h-8 text-xs"
                          {...register(
                            "autorreporte.gineco_obstetricos.resultado_citologia"
                          )}
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Gestación (volunt.)</Label>
                        <Select
                          className="h-8 text-xs"
                          {...register(
                            "autorreporte.gineco_obstetricos.gestacion_actual"
                          )}
                        >
                          <option value="No">No</option>
                          <option value="Sí">Sí</option>
                          <option value="No responde">No responde</option>
                        </Select>
                      </div>
                    </div>
                  </div>
                )}

                {/* Hábitos completos y 6 Vacunas */}
                <div className="space-y-3 border-t border-border pt-4">
                  <Label className="text-sm font-semibold">
                    Hábitos, Estilo de Vida y Esquema de Vacunación
                  </Label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs">Tabaco</Label>
                      <Select
                        className="h-8 text-xs"
                        {...register("autorreporte.habitos.tabaco")}
                      >
                        <option value="No">No</option>
                        <option value="Sí">Sí</option>
                        <option value="Exfumador">Exfumador</option>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Cig/día · Años</Label>
                      <div className="grid grid-cols-2 gap-1">
                        <Input
                          className="h-8 text-xs px-1.5"
                          placeholder="Cig"
                          {...register("autorreporte.habitos.cigarrillos_dia")}
                        />
                        <Input
                          className="h-8 text-xs px-1.5"
                          placeholder="Años"
                          {...register("autorreporte.habitos.anios_fumando")}
                        />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Paquetes-año</Label>
                      <div className="h-8 flex items-center px-2 rounded border border-border bg-secondary/40 text-xs font-semibold">
                        {paquetesAno !== null ? `${paquetesAno}` : "N/A"}
                      </div>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Alcohol</Label>
                      <Select
                        className="h-8 text-xs"
                        {...register("autorreporte.habitos.alcohol")}
                      >
                        <option value="No">No</option>
                        <option value="Ocasional">Ocasional</option>
                        <option value="Frecuente">Frecuente</option>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">SPA</Label>
                      <Select
                        className="h-8 text-xs"
                        {...register("autorreporte.habitos.spa")}
                      >
                        <option value="No">No</option>
                        <option value="Sí">Sí</option>
                        <option value="Prefiere no responder">
                          No responde
                        </option>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Act. física</Label>
                      <Select
                        className="h-8 text-xs"
                        {...register("autorreporte.habitos.actividad_fisica")}
                      >
                        <option value="No">No</option>
                        <option value="Sí">Sí</option>
                      </Select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3 pt-1">
                    {(
                      [
                        ["tetanos", "Tétanos"],
                        ["hepatitis_b", "Hepatitis B"],
                        ["fiebre_amarilla", "Fiebre Amarilla"],
                        ["influenza", "Influenza"],
                        ["covid19", "COVID-19"],
                        ["sarampion_rubeola", "Sarampión-Rub."],
                      ] as const
                    ).map(([vk, vlabel]) => (
                      <div key={vk} className="space-y-1">
                        <Label className="text-xs">{vlabel}</Label>
                        <Select
                          className="h-8 text-xs"
                          {...register(`autorreporte.vacunas.${vk}`)}
                        >
                          <option value="Sí">Sí</option>
                          <option value="No">No</option>
                          <option value="No sabe">No sabe</option>
                        </Select>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* ================= PESTAÑA 2: SIGNOS VITALES Y EXAMEN FÍSICO ================= */}
        {activeTab === "signos" && (
          <div className="space-y-6">
            {/* Anamnesis y Revisión por Sistemas */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  Anamnesis y Revisión por Sistemas
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1">
                  <Label>Motivo de consulta / Enfermedad actual</Label>
                  <Textarea
                    rows={2}
                    {...register("clinicos.motivo_consulta")}
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {SISTEMAS_REVISION.map((s) => (
                    <div key={s.key} className="space-y-1">
                      <Label className="text-xs">{s.label}</Label>
                      <Input
                        className="h-8 text-xs"
                        {...register(`clinicos.revision_sistemas.${s.key}`)}
                      />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Signos Vitales con IMC, AHA y Perímetro IDF en tiempo real */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  Signos Vitales y Antropometría
                </CardTitle>
                <CardDescription>
                  IMC, clasificación AHA de tensión arterial y riesgo
                  cardiometabólico IDF se calculan automáticamente en vivo.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5">
                  <div className="space-y-1">
                    <Label>Peso (kg) *</Label>
                    <Input
                      type="number"
                      step="0.1"
                      placeholder="70"
                      {...register("clinicos.signos_vitales.peso_kg")}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Talla (cm) *</Label>
                    <Input
                      type="number"
                      step="0.1"
                      placeholder="170"
                      {...register("clinicos.signos_vitales.talla_cm")}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Perímetro abd. (cm)</Label>
                    <Input
                      type="number"
                      step="0.1"
                      placeholder="85"
                      {...register(
                        "clinicos.signos_vitales.perimetro_abdominal_cm"
                      )}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>TA Sistólica *</Label>
                    <Input
                      type="number"
                      placeholder="118"
                      {...register("clinicos.signos_vitales.ta_sistolica")}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>TA Diastólica *</Label>
                    <Input
                      type="number"
                      placeholder="76"
                      {...register("clinicos.signos_vitales.ta_diastolica")}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>FC (lpm) *</Label>
                    <Input
                      type="number"
                      placeholder="72"
                      {...register("clinicos.signos_vitales.fc_lpm")}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>FR (rpm) *</Label>
                    <Input
                      type="number"
                      placeholder="16"
                      {...register("clinicos.signos_vitales.fr_rpm")}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>SatO2 (%)</Label>
                    <Input
                      type="number"
                      placeholder="98"
                      {...register("clinicos.signos_vitales.sato2_pct")}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Temperatura (°C)</Label>
                    <Input
                      type="number"
                      step="0.1"
                      placeholder="36.5"
                      {...register("clinicos.signos_vitales.temperatura_c")}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Lateralidad</Label>
                    <Select
                      {...register("clinicos.signos_vitales.lateralidad")}
                    >
                      <option value="Derecho">Derecho</option>
                      <option value="Izquierdo">Izquierdo</option>
                      <option value="Ambidiestro">Ambidiestro</option>
                    </Select>
                  </div>
                </div>

                {/* 3 Tarjetas de cálculo automático */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                  <div className="rounded-lg border border-border bg-secondary/40 p-3 flex items-center justify-between">
                    <div>
                      <p className="text-xs text-muted-foreground">IMC</p>
                      <p className="text-base font-bold">
                        {imcCalc ? `${imcCalc.imc} kg/m²` : "—"}
                      </p>
                    </div>
                    {imcCalc && (
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${imcCalc.colorClass}`}
                      >
                        {imcCalc.clasificacion}
                      </span>
                    )}
                  </div>

                  <div className="rounded-lg border border-border bg-secondary/40 p-3 flex items-center justify-between">
                    <div>
                      <p className="text-xs text-muted-foreground">
                        Clasificación TA (AHA)
                      </p>
                      <p className="text-base font-bold">
                        {watchedClinicos.signos_vitales?.ta_sistolica &&
                        watchedClinicos.signos_vitales?.ta_diastolica
                          ? `${watchedClinicos.signos_vitales.ta_sistolica}/${watchedClinicos.signos_vitales.ta_diastolica}`
                          : "—"}
                      </p>
                    </div>
                    {taCalc && (
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${taCalc.colorClass}`}
                      >
                        {taCalc.categoria}
                      </span>
                    )}
                  </div>

                  <div className="rounded-lg border border-border bg-secondary/40 p-3 flex items-center justify-between">
                    <div>
                      <p className="text-xs text-muted-foreground">
                        Riesgo Abdominal (IDF)
                      </p>
                      <p className="text-base font-bold">
                        {watchedClinicos.signos_vitales?.perimetro_abdominal_cm
                          ? `${watchedClinicos.signos_vitales.perimetro_abdominal_cm} cm`
                          : "—"}
                      </p>
                    </div>
                    {perimetroCalc && (
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${perimetroCalc.colorClass}`}
                      >
                        {perimetroCalc.categoria}
                      </span>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Examen Físico por Sistemas (reactivo Normal/Anormal) */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  Examen Físico por Sistemas (Sexo {sexoPaciente})
                </CardTitle>
                <CardDescription>
                  En Normal registra normalidad fisiológica; al marcar Anormal se
                  exige describir el hallazgo clínico.
                </CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {Object.entries(watchedClinicos.examen_fisico ?? {}).map(
                  ([key, item]) => {
                    const esAnormal = item?.estado === "Anormal";
                    return (
                      <div
                        key={key}
                        className={`rounded-lg border p-3 space-y-2 ${
                          esAnormal
                            ? "border-amber-400 bg-amber-50/40"
                            : "border-border"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <Label className="text-xs font-semibold">
                            {SISTEMAS_EXAMEN_FISICO_LABELS[key] ??
                              key.replace(/_/g, " ")}
                          </Label>
                          <Select
                            className="w-28 h-8 text-xs"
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
                        <Input
                          className="h-8 text-xs"
                          placeholder={
                            esAnormal
                              ? "Describa obligatoriamente el hallazgo anormal..."
                              : "Sin alteraciones"
                          }
                          {...register(
                            `clinicos.examen_fisico.${key}.hallazgo`
                          )}
                        />
                      </div>
                    );
                  }
                )}
              </CardContent>
            </Card>

            {/* 8 Maniobras Específicas + Anexos Alturas y Osteomuscular */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  Maniobras Específicas (Osteomusculares y Vestibulares)
                </CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {(
                  [
                    ["phalen", "Phalen (muñeca)"],
                    ["tinel", "Tinel (mediano)"],
                    ["finkelstein", "Finkelstein"],
                    ["lasegue", "Lasègue (ciático)"],
                    ["romberg", "Romberg (equilibrio)"],
                    ["adams", "Adams (escoliosis)"],
                    ["jobe_neer", "Jobe / Neer (hombro)"],
                    ["cozen", "Cozen (codo)"],
                  ] as const
                ).map(([mk, mlabel]) => (
                  <div key={mk} className="space-y-1">
                    <Label className="text-xs">{mlabel}</Label>
                    <Select
                      className="h-8 text-xs"
                      {...register(`clinicos.maniobras.${mk}`)}
                    >
                      <option value="Negativo">Negativo</option>
                      <option value="Positivo">Positivo</option>
                      <option value="No realizado">No realizado</option>
                    </Select>
                  </div>
                ))}
              </CardContent>
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Anexo de Alturas</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="space-y-1">
                    <Label>Estado</Label>
                    <Select {...register("clinicos.anexos.alturas.estado")}>
                      <option value="Normal">Normal</option>
                      <option value="Anormal">Anormal</option>
                      <option value="No aplica">No aplica</option>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label>Vértigo / Equilibrio</Label>
                    <Input
                      {...register(
                        "clinicos.anexos.alturas.vertigo_equilibrio"
                      )}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Prueba de Romberg</Label>
                    <Input {...register("clinicos.anexos.alturas.romberg")} />
                  </div>
                  <div className="space-y-1">
                    <Label>Observaciones</Label>
                    <Textarea
                      rows={2}
                      {...register("clinicos.anexos.alturas.observaciones")}
                    />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base">
                    Anexo Osteomuscular
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="space-y-1">
                    <Label>Estado</Label>
                    <Select
                      {...register("clinicos.anexos.osteomuscular.estado")}
                    >
                      <option value="Normal">Normal</option>
                      <option value="Anormal">Anormal</option>
                      <option value="No aplica">No aplica</option>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label>Columna vertebral</Label>
                    <Input
                      {...register("clinicos.anexos.osteomuscular.columna")}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Maniobras Phalen / Tinel</Label>
                    <Input
                      {...register(
                        "clinicos.anexos.osteomuscular.phalen_tinel"
                      )}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Observaciones</Label>
                    <Textarea
                      rows={2}
                      {...register(
                        "clinicos.anexos.osteomuscular.observaciones"
                      )}
                    />
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {/* ================= PESTAÑA 3: PARACLÍNICOS, ALERTAS Y CIE-10 INDUCTIVO ================= */}
        {activeTab === "paraclinicos" && (
          <div className="space-y-6">
            {/* Sección 15 Excel: Motor de Alertas Automáticas */}
            <Card className="border-amber-200 bg-amber-50/30">
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-amber-600" />
                  Alertas Clínicas Automáticas (Apoyo a la Decisión)
                </CardTitle>
                <CardDescription>
                  Generadas automáticamente a partir de signos vitales, IMC,
                  perímetro IDF, paquetes-año, paraclínicos y énfasis.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {alertasClinicas.length === 0 ? (
                  <p className="text-xs text-emerald-800 font-medium">
                    Sin alertas clínicas activas con los parámetros registrados.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {alertasClinicas.map((al) => (
                      <div
                        key={al.id}
                        className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg border p-2.5 text-xs ${
                          al.nivel === "critica"
                            ? "bg-red-100 border-red-300 text-red-950"
                            : al.nivel === "advertencia"
                              ? "bg-amber-100/80 border-amber-300 text-amber-950"
                              : "bg-sky-50 border-sky-200 text-sky-950"
                        }`}
                      >
                        <span>• {al.mensaje}</span>
                        {!isFirmada && al.codigoSugerido && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="h-7 text-xs bg-white shrink-0"
                            onClick={() =>
                              handleAddDiagnostico(al.codigoSugerido!)
                            }
                          >
                            <Plus className="h-3 w-3" />
                            Añadir {al.codigoSugerido}
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Detalle de Optometría / Agudeza Visual */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  Detalle de Optometría / Visiometría (Sección 14)
                </CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs">AV Lejos OD</Label>
                  <Input
                    className="h-8 text-xs"
                    placeholder="20/20"
                    {...register("clinicos.optometria_detalle.lejos_od")}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">AV Lejos OI</Label>
                  <Input
                    className="h-8 text-xs"
                    placeholder="20/20"
                    {...register("clinicos.optometria_detalle.lejos_oi")}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">AV Cerca OD</Label>
                  <Input
                    className="h-8 text-xs"
                    placeholder="20/20"
                    {...register("clinicos.optometria_detalle.cerca_od")}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">AV Cerca OI</Label>
                  <Input
                    className="h-8 text-xs"
                    placeholder="20/20"
                    {...register("clinicos.optometria_detalle.cerca_oi")}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">¿Usa corrección?</Label>
                  <Select
                    className="h-8 text-xs"
                    {...register("clinicos.optometria_detalle.usa_correccion")}
                  >
                    <option value="No">No</option>
                    <option value="Sí">Sí</option>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Visión cromática</Label>
                  <Select
                    className="h-8 text-xs"
                    {...register(
                      "clinicos.optometria_detalle.vision_cromatica"
                    )}
                  >
                    <option value="Normal">Normal</option>
                    <option value="Alterada">Alterada</option>
                    <option value="No evaluada">No evaluada</option>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Estereopsis</Label>
                  <Input
                    className="h-8 text-xs"
                    placeholder="Normal"
                    {...register("clinicos.optometria_detalle.estereopsis")}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Paraclínicos */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  Paraclínicos y Pruebas Complementarias
                </CardTitle>
                <CardDescription>
                  Al cambiar a Normal completa &quot;Sin alteraciones&quot;; si es
                  Anormal se requiere describir el hallazgo.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {paraclinicos.map((p, idx) => (
                  <div
                    key={`${p.nombre}-${idx}`}
                    className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center rounded-lg border border-border p-2.5"
                  >
                    <div className="md:col-span-3 font-medium text-xs sm:text-sm">
                      {p.nombre}
                    </div>
                    <div className="md:col-span-3">
                      <Select
                        className="h-8 text-xs"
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
                    <div className="md:col-span-6">
                      <Input
                        className="h-8 text-xs"
                        disabled={p.resultado === "No realizado"}
                        placeholder={
                          p.resultado === "No realizado"
                            ? "NO APLICA"
                            : "Valor / hallazgos / interpretación..."
                        }
                        {...register(`clinicos.paraclinicos.${idx}.hallazgos`)}
                      />
                    </div>
                  </div>
                ))}

                {!isFirmada && (
                  <div className="flex gap-2 pt-2">
                    <Input
                      placeholder="Agregar otro paraclínico (ej. Rx Tórax, Alcoholimetría art. 24)..."
                      value={customParaclinico}
                      onChange={(e) => setCustomParaclinico(e.target.value)}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleAddParaclinico}
                    >
                      <Plus className="h-4 w-4" />
                      Agregar
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Diagnósticos CIE-10 Inductivos (56 códigos Res. 1843) */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  Impresión Diagnóstica Inductiva (Catálogo 56 CIE-10 Res. 1843)
                </CardTitle>
                <CardDescription>
                  Al elegir un CIE-10 se cargan automáticamente sin duplicados
                  las recomendaciones ocupacionales, médicas, restricciones,
                  especialidades de remisión y SVE. Los diagnósticos NUNCA se
                  imprimen en el Certificado para el empleador.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {!isFirmada && (
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-2">
                    <div className="md:col-span-4">
                      <Input
                        placeholder="Filtrar CIE-10 por código o nombre..."
                        value={cie10Search}
                        onChange={(e) => setCie10Search(e.target.value)}
                      />
                    </div>
                    <div className="md:col-span-6">
                      <Select
                        value={cie10Select}
                        onChange={(e) => setCie10Select(e.target.value)}
                      >
                        <option value="">
                          Seleccionar CIE-10 ({cie10Filtrados.length}{" "}
                          disponibles)...
                        </option>
                        {cie10Filtrados.map((dx) => (
                          <option key={dx.codigo} value={dx.codigo}>
                            {dx.codigo} — {dx.descripcion}
                          </option>
                        ))}
                      </Select>
                    </div>
                    <div className="md:col-span-2">
                      <Button
                        type="button"
                        className="w-full"
                        variant="secondary"
                        onClick={() => {
                          if (cie10Select) {
                            handleAddDiagnostico(cie10Select);
                            setCie10Select("");
                          }
                        }}
                      >
                        <Plus className="h-4 w-4" />
                        Añadir
                      </Button>
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  {diagnosticos.map((dx, idx) => (
                    <div
                      key={`${dx.codigo}-${idx}`}
                      className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center rounded-lg border border-border p-2.5"
                    >
                      <div className="md:col-span-2">
                        <Input
                          className="h-8 text-xs font-mono font-semibold"
                          placeholder="CIE-10"
                          {...register(`clinicos.diagnosticos.${idx}.codigo`)}
                        />
                      </div>
                      <div className="md:col-span-4">
                        <Input
                          className="h-8 text-xs"
                          placeholder="Descripción del diagnóstico"
                          {...register(
                            `clinicos.diagnosticos.${idx}.descripcion`
                          )}
                        />
                      </div>
                      <div className="md:col-span-2">
                        <Select
                          className="h-8 text-xs"
                          {...register(`clinicos.diagnosticos.${idx}.tipo`)}
                        >
                          <option value="Principal">Principal</option>
                          <option value="Relacionado">Relacionado</option>
                        </Select>
                      </div>
                      <div className="md:col-span-2">
                        <Select
                          className="h-8 text-xs"
                          {...register(
                            `clinicos.diagnosticos.${idx}.impresion_tipo`
                          )}
                        >
                          <option value="Impresión diagnóstica">
                            Impresión Dx
                          </option>
                          <option value="Confirmado nuevo">
                            Confirmado nuevo
                          </option>
                          <option value="Confirmado repetido">
                            Confirmado repetido
                          </option>
                        </Select>
                      </div>
                      <div className="md:col-span-2 flex items-center gap-1">
                        <Select
                          className="h-8 text-xs"
                          {...register(`clinicos.diagnosticos.${idx}.origen`)}
                        >
                          <option value="Común">Común</option>
                          <option value="Laboral">Laboral</option>
                          <option value="Por establecer">Por establecer</option>
                        </Select>
                        {!isFirmada && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 shrink-0"
                            onClick={() =>
                              setValue(
                                "clinicos.diagnosticos",
                                diagnosticos.filter((_, i) => i !== idx),
                                { shouldDirty: true }
                              )
                            }
                          >
                            <Trash2 className="h-3.5 w-3.5 text-destructive" />
                          </Button>
                        )}
                      </div>
                      {dx.sistema_revisar && (
                        <div className="md:col-span-12 text-[11px] text-primary font-medium">
                          → Sistema relacionado a verificar: {dx.sistema_revisar}
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {!isFirmada && (
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleAddDiagnostico("OTRO", "")}
                    >
                      <Plus className="h-4 w-4" />
                      Agregar CIE-10 manual
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        aplicarConductaInductivaCIE10(
                          diagnosticos.map((d) => d.codigo)
                        )
                      }
                    >
                      <Sparkles className="h-4 w-4 text-primary" />
                      Re-aplicar recomendaciones automáticas de CIE-10
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {/* ================= PESTAÑA 4: CONCEPTO, REMISIÓN, SVE Y CIERRE ================= */}
        {activeTab === "concepto" && (
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  Concepto Médico Ocupacional, Temporalidad y Seguimiento (Art. 19)
                </CardTitle>
                <CardDescription>
                  El concepto final, énfasis, recomendaciones ocupacionales,
                  restricciones con temporalidad y SVE se imprimen en el
                  Certificado para el empleador (sin diagnósticos).
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                {/* Sugerencia automática de concepto */}
                {conceptoSugerido && (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg border border-teal-200 bg-teal-50/60 p-3 text-xs">
                    <div>
                      <span className="text-muted-foreground">
                        Concepto sugerido según tipo de evaluación y hallazgos:{" "}
                      </span>
                      <strong className="text-teal-950">
                        {conceptoSugerido}
                      </strong>
                    </div>
                    {!isFirmada &&
                      watchedClinicos.concepto_aptitud !== conceptoSugerido && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="h-7 text-xs bg-white"
                          onClick={() =>
                            setValue(
                              "clinicos.concepto_aptitud",
                              conceptoSugerido,
                              { shouldDirty: true }
                            )
                          }
                        >
                          Usar sugerido
                        </Button>
                      )}
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label>
                    Concepto Final ({TIPO_EVALUACION_LABELS[atencion.tipo_evaluacion]})
                  </Label>
                  <Select {...register("clinicos.concepto_aptitud")}>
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

                {/* Énfasis ocupacionales y concepto por cada énfasis */}
                <div className="space-y-2.5">
                  <Label>Énfasis ocupacionales evaluados</Label>
                  <div className="flex flex-wrap gap-1.5">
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
                          className={`text-xs px-3 py-1.5 rounded-full border transition-colors cursor-pointer disabled:cursor-not-allowed ${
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

                  {enfasisActuales.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
                      {enfasisActuales.map((enf) => (
                        <div
                          key={enf}
                          className="flex items-center justify-between gap-2 rounded-lg border border-border p-2.5 text-xs"
                        >
                          <span className="font-medium">
                            Concepto para {enf}:
                          </span>
                          <Select
                            className="w-48 h-8 text-xs"
                            value={
                              watchedClinicos.concepto_por_enfasis?.[enf] ??
                              "Apto"
                            }
                            onChange={(e) =>
                              setValue(
                                "clinicos.concepto_por_enfasis",
                                {
                                  ...(watchedClinicos.concepto_por_enfasis ??
                                    {}),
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
                </div>

                {/* Recomendaciones Ocupacionales + Catálogo general */}
                <div className="space-y-2">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <Label>
                      Recomendaciones Ocupacionales (Van al Certificado del
                      empleador)
                    </Label>
                    {!isFirmada && (
                      <div className="flex gap-1.5">
                        <Select
                          className="h-8 text-xs max-w-xs"
                          value={recGeneralSelect}
                          onChange={(e) => {
                            const val = e.target.value;
                            if (val) {
                              setValue(
                                "clinicos.recomendaciones",
                                appendUniqueLines(
                                  watchedClinicos.recomendaciones,
                                  [val]
                                ),
                                { shouldDirty: true }
                              );
                              setRecGeneralSelect("");
                            }
                          }}
                        >
                          <option value="">
                            + Insertar recomendación general SG-SST...
                          </option>
                          {RECOMENDACIONES_GENERALES_CATALOGO.map((rg) => (
                            <option key={rg} value={rg}>
                              {rg}
                            </option>
                          ))}
                        </Select>
                      </div>
                    )}
                  </div>
                  <Textarea
                    rows={4}
                    placeholder="Recomendaciones ocupacionales para la labor..."
                    {...register("clinicos.recomendaciones")}
                  />
                </div>

                {/* Recomendaciones Médicas (Solo trabajador / Remisión) */}
                <div className="space-y-1.5">
                  <Label>
                    Recomendaciones Médicas para el Trabajador (Van a HC y Orden
                    de Remisión)
                  </Label>
                  <Textarea
                    rows={3}
                    placeholder="Recomendaciones médicas, controles por EPS, estilos de vida..."
                    {...register("clinicos.recomendaciones_medicas")}
                  />
                </div>

                {/* Restricciones + Temporalidad + Fecha revaloración */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 rounded-lg border border-border p-3.5">
                  <div className="space-y-1.5 md:col-span-3">
                    <Label>Restricciones laborales</Label>
                    <Textarea
                      rows={2}
                      placeholder="Sin restricciones. (o especificar restricciones concretas)"
                      {...register("clinicos.restricciones")}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Temporalidad de restricciones</Label>
                    <Select
                      {...register("clinicos.temporalidad_restricciones")}
                    >
                      {TEMPORALIDADES_RESTRICCION.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label>Fecha de revaloración</Label>
                    <Input
                      type="date"
                      {...register("clinicos.fecha_revaloracion")}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>¿Requiere seguimiento médico?</Label>
                    <Select {...register("clinicos.requiere_seguimiento")}>
                      <option value="No">No</option>
                      <option value="Sí">Sí</option>
                    </Select>
                  </div>
                  {watchedClinicos.requiere_seguimiento === "Sí" && (
                    <div className="space-y-1 md:col-span-3">
                      <Label>Detalle de seguimiento (cuándo / con qué)</Label>
                      <Input
                        placeholder="Ej. Control ocupacional en 3 meses con reporte de especialistas..."
                        {...register("clinicos.detalle_seguimiento")}
                      />
                    </div>
                  )}
                </div>

                {/* Sistemas de Vigilancia Epidemiológica (SVE) y Remisiones */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2 rounded-lg border border-border p-3.5">
                    <Label>
                      Ingreso a Sistemas de Vigilancia Epidemiológica (SVE)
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
                            className={`text-xs px-2.5 py-1 rounded-full border transition-colors cursor-pointer ${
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

                  <div className="space-y-2 rounded-lg border border-border p-3.5">
                    <Label>
                      Especialidades de Remisión (Orden de Remisión Trabajador)
                    </Label>
                    <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto">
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
                            className={`text-xs px-2.5 py-1 rounded-full border transition-colors cursor-pointer ${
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
                      className="h-8 text-xs mt-2"
                      placeholder="Observaciones adicionales para la orden de remisión..."
                      {...register("clinicos.observaciones_remision")}
                    />
                  </div>
                </div>

                {/* Análisis y Plan de Tratamiento / Reintegro */}
                <div
                  className={`space-y-1.5 rounded-lg p-3.5 ${
                    requiereAnalisis
                      ? "bg-amber-50 border border-amber-200"
                      : "bg-secondary/30 border border-border"
                  }`}
                >
                  <Label>
                    Análisis Clínico y Plan de Tratamiento / Reintegro{" "}
                    {requiereAnalisis && (
                      <span className="text-amber-800 font-semibold">
                        (Obligatorio para {atencion.tipo_evaluacion})
                      </span>
                    )}
                  </Label>
                  <Textarea
                    rows={3}
                    placeholder="Análisis ocupacional, correlación cargo-salud, conducta de reintegro o recomendaciones específicas..."
                    {...register("clinicos.analisis_tratamiento")}
                  />
                </div>

                {/* Firma digital del trabajador (recibí copia art. 19) */}
                <div className="rounded-lg border border-border p-3.5 bg-slate-50/60">
                  <SignaturePad
                    disabled={isFirmada}
                    label="Firma digital del trabajador (Constancia de consentimiento y recibo de concepto — Art. 19)"
                    helperText="Si el trabajador ya firmó desde el celular QR, su firma aparece aquí precargada. También puede firmar en este dispositivo."
                    value={
                      watchedClinicos.firma_trabajador ||
                      watchedAutorreporte.firma_trabajador
                    }
                    onChange={(dataUrl) =>
                      setValue("clinicos.firma_trabajador", dataUrl, {
                        shouldDirty: true,
                      })
                    }
                  />
                </div>
              </CardContent>
            </Card>

            {isFirmada && (
              <Card className="border-emerald-200 bg-emerald-50/40">
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2 text-emerald-900">
                    <CheckCircle2 className="h-5 w-5 text-emerald-700" />
                    Documentos Oficiales en PDF listos para descarga (Resolución
                    1843 de 2025)
                  </CardTitle>
                  <CardDescription>
                    Incluyen firmas digitales del médico especialista SST y del
                    trabajador. El Certificado para el empleador omite todo
                    diagnóstico CIE-10 por reserva legal.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <DownloadPdfButtons
                    atencion={atencion}
                    autorreporte={watchedAutorreporte}
                    clinicos={watchedClinicos}
                  />
                </CardContent>
              </Card>
            )}
          </div>
        )}
      </fieldset>
    </div>
  );
}
