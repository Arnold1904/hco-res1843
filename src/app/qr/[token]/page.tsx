"use client";

import { use, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  ANTECEDENTES_FAMILIARES_CATALOGO,
  DEFAULT_AUTORREPORTE,
  DOMINANCIAS,
  EPP_COMUNES,
  ESTRATOS,
  ETNIAS,
  EXPOSICIONES_PREVIAS_EXCEL,
  METODOS_PLANIFICACION,
  RIESGOS_GTC45,
  SINTOMAS_AUTORREPORTE,
} from "@/lib/hco-mvp-config";
import { calcularPaquetesAno } from "@/lib/hco-alertas";
import { validarDesgloseGineco } from "@/lib/hco-lab-ranges";
import type {
  DatosAutorreporte,
  EstadoVacuna,
  FrecuenciaAlcohol,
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
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Loader2,
  Plus,
  Send,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

interface TokenPayload {
  id: string;
  codigo: number;
  estado: "pendiente_qr" | "en_consulta" | "firmada";
  fecha: string;
  tipo_evaluacion: string;
  cargo: string;
  ciudad: string | null;
  datos_autorreporte: Partial<DatosAutorreporte>;
  paciente: {
    nombres: string;
    apellidos: string;
    tipo_doc: string;
    documento: string;
    sexo: Sexo;
    fecha_nacimiento: string;
    telefono?: string | null;
    email?: string | null;
    direccion?: string | null;
    contacto_emergencia?: string | null;
    parentesco_emergencia?: string | null;
  };
  empresa: {
    razon_social: string;
  };
  ips_sede?: {
    razon_social: string;
    nit: string;
    ciudad?: string | null;
  } | null;
}

const ANTECEDENTES_KEYS: Array<{
  key: keyof DatosAutorreporte["antecedentes_personales"];
  label: string;
}> = [
  { key: "patologicos", label: "Patológicos (HTA, diabetes, asma, tiroides, etc.)" },
  { key: "quirurgicos", label: "Quirúrgicos (cirugías previas)" },
  { key: "traumaticos", label: "Traumáticos (fracturas, luxaciones, golpes)" },
  { key: "farmacologicos", label: "Farmacológicos (medicamentos actuales)" },
  { key: "alergicos", label: "Alérgicos (medicamentos, alimentos, otros)" },
  { key: "hospitalizaciones", label: "Hospitalizaciones previas" },
  { key: "salud_mental", label: "Psiquiátricos / Salud mental" },
  { key: "fobias", label: "Fobias (alturas, espacios cerrados, etc.)" },
  { key: "transfusiones", label: "Transfusiones sanguíneas" },
  { key: "otros", label: "Otros antecedentes personales" },
];

function CollapsibleSection({
  title,
  subtitle,
  defaultOpen = false,
  children,
}: {
  title: string;
  subtitle?: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <Card className="overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between p-4 text-left hover:bg-secondary/40 transition-colors cursor-pointer"
      >
        <div>
          <h2 className="font-semibold text-sm sm:text-base">{title}</h2>
          {subtitle && (
            <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>
          )}
        </div>
        {open ? (
          <ChevronUp className="h-5 w-5 text-muted-foreground shrink-0" />
        ) : (
          <ChevronDown className="h-5 w-5 text-muted-foreground shrink-0" />
        )}
      </button>
      {open && (
        <CardContent className="pt-3 border-t border-border space-y-4">
          {children}
        </CardContent>
      )}
    </Card>
  );
}

export default function PortalMovilQRPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = use(params);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [atencion, setAtencion] = useState<TokenPayload | null>(null);
  const [enviado, setEnviado] = useState(false);
  const [form, setForm] = useState<DatosAutorreporte>(() =>
    structuredClone(DEFAULT_AUTORREPORTE)
  );

  useEffect(() => {
    const loadByToken = async () => {
      try {
        const supabase = createClient();
        const { data, error } = await supabase.rpc("get_atencion_por_token", {
          p_token: token,
        });

        if (error) throw error;
        if (data) {
          const payload = data as TokenPayload;
          setAtencion(payload);
          const pre = payload.datos_autorreporte?.datos_personales_reportados;
          setForm((prev) => ({
            ...prev,
            datos_personales_reportados: {
              ...prev.datos_personales_reportados!,
              telefono: pre?.telefono || payload.paciente.telefono || "",
              email: pre?.email || payload.paciente.email || "",
              direccion: pre?.direccion || payload.paciente.direccion || "",
              estrato: pre?.estrato || "3",
              etnia: pre?.etnia || "Ninguno",
              dominancia: pre?.dominancia || "Diestro",
              contacto_emergencia:
                pre?.contacto_emergencia ||
                payload.paciente.contacto_emergencia ||
                "",
              parentesco_emergencia:
                pre?.parentesco_emergencia ||
                payload.paciente.parentesco_emergencia ||
                "",
            },
          }));
        }
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : "No se pudo validar el código QR";
        toast.error(msg);
      } finally {
        setLoading(false);
      }
    };

    loadByToken();
  }, [token]);

  const toggleArrayItem = (arr: string[], item: string) =>
    arr.includes(item) ? arr.filter((i) => i !== item) : [...arr, item];

  const paquetesAno = calcularPaquetesAno(
    form.habitos.cigarrillos_dia,
    form.habitos.anios_fumando
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const consentOk =
      Boolean(form.consentimiento_veracidad) &&
      Boolean(form.consentimiento_evaluacion) &&
      Boolean(form.consentimiento_datos);

    if (!consentOk) {
      toast.error(
        "Debes marcar las 3 casillas de declaración, consentimiento informado y tratamiento de datos."
      );
      return;
    }

    if (!form.firma_trabajador) {
      toast.error("Por favor dibuja tu firma en el recuadro antes de enviar.");
      return;
    }

    if (atencion?.paciente.sexo === "F") {
      const ginecoErr = validarDesgloseGineco(form.gineco_obstetricos);
      if (ginecoErr) {
        toast.error(ginecoErr);
        return;
      }
    }

    setSubmitting(true);
    try {
      const supabase = createClient();
      const payload: DatosAutorreporte = {
        ...form,
        consentimiento_aceptado: true,
        historia_laboral: form.primer_empleo ? [] : form.historia_laboral,
        gineco_obstetricos:
          atencion?.paciente.sexo === "F" ? form.gineco_obstetricos : undefined,
      };

      const { data: ok, error } = await supabase.rpc(
        "submit_autorreporte_por_token",
        {
          p_token: token,
          p_datos: payload,
        }
      );

      if (error) throw error;
      if (!ok) {
        toast.error("Este enlace ya fue utilizado o no está disponible.");
        return;
      }

      setEnviado(true);
      toast.success("Autorreporte y firma enviados correctamente.");
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Error enviando autorreporte";
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin mr-2" />
        Cargando formulario de autorreporte...
      </div>
    );
  }

  if (!atencion) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card className="max-w-md w-full text-center">
          <CardHeader>
            <CardTitle>Enlace QR no válido</CardTitle>
            <CardDescription>
              Verifica con recepción o solicita un nuevo código QR.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  if (enviado || atencion.estado !== "pendiente_qr") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-teal-50/50 p-4">
        <Card className="max-w-md w-full text-center shadow-md">
          <CardHeader className="space-y-3">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <CardTitle>¡Autorreporte y firma registrados!</CardTitle>
            <CardDescription>
              Gracias, {atencion.paciente.nombres}. Tu información confidencial y
              tu firma ya quedaron disponibles para el médico ocupacional en
              consulta. Puedes cerrar esta ventana.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  const esMujer = atencion.paciente.sexo === "F";

  return (
    <div className="min-h-screen bg-slate-50 pb-12">
      <header className="bg-primary text-primary-foreground px-4 py-5 shadow-xs">
        <div className="max-w-xl mx-auto space-y-1">
          <div className="flex items-center justify-between gap-2">
            <Badge className="bg-white/20 text-white border-white/30">
              Autorreporte Res. 1843 / 2025
            </Badge>
            <span className="text-xs opacity-90">HCO #{atencion.codigo}</span>
          </div>
          {atencion.ips_sede?.razon_social && (
            <p className="text-[11px] opacity-85">
              Prestador SST: {atencion.ips_sede.razon_social}
            </p>
          )}
          <h1 className="text-lg font-bold">
            Hola, {atencion.paciente.nombres} {atencion.paciente.apellidos}
          </h1>
          <p className="text-xs text-primary-foreground/90">
            {atencion.empresa.razon_social} · {atencion.cargo} (
            {atencion.tipo_evaluacion})
          </p>
        </div>
      </header>

      <form
        onSubmit={handleSubmit}
        className="max-w-xl mx-auto px-4 pt-5 space-y-4"
      >
        {/* 1. Datos de Contacto y Cargo */}
        <CollapsibleSection
          title="1. Datos de contacto y tareas del cargo"
          subtitle="Verifica tu teléfono, dirección, contacto de emergencia y funciones"
          defaultOpen
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label>Teléfono / Celular</Label>
              <Input
                placeholder="300 123 4567"
                value={form.datos_personales_reportados?.telefono ?? ""}
                onChange={(e) =>
                  setForm({
                    ...form,
                    datos_personales_reportados: {
                      ...form.datos_personales_reportados!,
                      telefono: e.target.value,
                    },
                  })
                }
              />
            </div>
            <div className="space-y-1">
              <Label>Correo electrónico</Label>
              <Input
                type="email"
                placeholder="correo@ejemplo.com"
                value={form.datos_personales_reportados?.email ?? ""}
                onChange={(e) =>
                  setForm({
                    ...form,
                    datos_personales_reportados: {
                      ...form.datos_personales_reportados!,
                      email: e.target.value,
                    },
                  })
                }
              />
            </div>
            <div className="space-y-1">
              <Label>Dirección de residencia</Label>
              <Input
                placeholder="Dirección actual"
                value={form.datos_personales_reportados?.direccion ?? ""}
                onChange={(e) =>
                  setForm({
                    ...form,
                    datos_personales_reportados: {
                      ...form.datos_personales_reportados!,
                      direccion: e.target.value,
                    },
                  })
                }
              />
            </div>
            <div className="space-y-1">
              <Label>Ciudad / municipio residencia</Label>
              <Input
                placeholder="Bogotá D.C."
                value={form.datos_personales_reportados?.ciudad_residencia ?? ""}
                onChange={(e) =>
                  setForm({
                    ...form,
                    datos_personales_reportados: {
                      ...form.datos_personales_reportados!,
                      ciudad_residencia: e.target.value,
                    },
                  })
                }
              />
            </div>
            <div className="space-y-1">
              <Label>Estrato / Dominancia</Label>
              <div className="grid grid-cols-2 gap-2">
                <Select
                  value={form.datos_personales_reportados?.estrato ?? "3"}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      datos_personales_reportados: {
                        ...form.datos_personales_reportados!,
                        estrato: e.target.value,
                      },
                    })
                  }
                >
                  {ESTRATOS.map((s) => (
                    <option key={s} value={s}>
                      Estrato {s}
                    </option>
                  ))}
                </Select>
                <Select
                  value={form.datos_personales_reportados?.dominancia ?? "Diestro"}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      datos_personales_reportados: {
                        ...form.datos_personales_reportados!,
                        dominancia: e.target.value,
                      },
                    })
                  }
                >
                  {DOMINANCIAS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
            <div className="space-y-1">
              <Label>Grupo étnico</Label>
              <Select
                value={form.datos_personales_reportados?.etnia ?? "Ninguno"}
                onChange={(e) =>
                  setForm({
                    ...form,
                    datos_personales_reportados: {
                      ...form.datos_personales_reportados!,
                      etnia: e.target.value,
                    },
                  })
                }
              >
                {ETNIAS.map((et) => (
                  <option key={et} value={et}>
                    {et}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Contacto de emergencia</Label>
              <Input
                placeholder="Nombre completo"
                value={
                  form.datos_personales_reportados?.contacto_emergencia ?? ""
                }
                onChange={(e) =>
                  setForm({
                    ...form,
                    datos_personales_reportados: {
                      ...form.datos_personales_reportados!,
                      contacto_emergencia: e.target.value,
                    },
                  })
                }
              />
            </div>
            <div className="space-y-1">
              <Label>Parentesco y teléfono</Label>
              <Input
                placeholder="Ej. Madre · 310 555 0000"
                value={
                  form.datos_personales_reportados?.parentesco_emergencia ?? ""
                }
                onChange={(e) =>
                  setForm({
                    ...form,
                    datos_personales_reportados: {
                      ...form.datos_personales_reportados!,
                      parentesco_emergencia: e.target.value,
                    },
                  })
                }
              />
            </div>
            <div className="space-y-1">
              <Label>Fecha de ingreso al cargo (opcional)</Label>
              <Input
                type="date"
                value={form.fecha_ingreso_cargo ?? ""}
                onChange={(e) =>
                  setForm({ ...form, fecha_ingreso_cargo: e.target.value })
                }
              />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <Label>
                Describa brevemente las tareas del cargo ({atencion.cargo})
              </Label>
              <Textarea
                rows={2}
                placeholder="Ej. Mantenimiento eléctrico, manejo de herramientas, inspección en planta..."
                value={form.descripcion_tareas_actuales ?? ""}
                onChange={(e) =>
                  setForm({
                    ...form,
                    descripcion_tareas_actuales: e.target.value,
                  })
                }
              />
            </div>
          </div>
        </CollapsibleSection>

        {/* 2. Historia Laboral Previa */}
        <CollapsibleSection
          title="2. Historia laboral previa"
          subtitle="Empresas anteriores, actividad económica, riesgos GTC 45 y EPP"
        >
          <label className="flex items-center gap-2.5 p-3 rounded-lg bg-secondary/50 cursor-pointer">
            <input
              type="checkbox"
              className="h-4 w-4 accent-primary"
              checked={form.primer_empleo}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  primer_empleo: e.target.checked,
                }))
              }
            />
            <span className="text-sm font-medium">
              Es mi primer empleo (no tengo experiencia laboral previa)
            </span>
          </label>

          {!form.primer_empleo && (
            <div className="space-y-4">
              {form.historia_laboral.map((emp, idx) => (
                <div
                  key={idx}
                  className="rounded-lg border border-border p-3.5 space-y-3 bg-slate-50/60"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-primary">
                      Empleo anterior #{idx + 1}
                    </span>
                    {form.historia_laboral.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            historia_laboral: prev.historia_laboral.filter(
                              (_, i) => i !== idx
                            ),
                          }))
                        }
                      >
                        <Trash2 className="h-3.5 w-3.5 text-destructive" />
                      </Button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label>Empresa</Label>
                      <Input
                        placeholder="Nombre de la empresa"
                        value={emp.empresa}
                        onChange={(e) => {
                          const list = [...form.historia_laboral];
                          list[idx] = { ...list[idx], empresa: e.target.value };
                          setForm({ ...form, historia_laboral: list });
                        }}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label>Cargo / oficio</Label>
                      <Input
                        placeholder="Cargo desempeñado"
                        value={emp.cargo}
                        onChange={(e) => {
                          const list = [...form.historia_laboral];
                          list[idx] = { ...list[idx], cargo: e.target.value };
                          setForm({ ...form, historia_laboral: list });
                        }}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label>Actividad económica</Label>
                      <Input
                        placeholder="Construcción, transporte, salud..."
                        value={emp.actividad_economica ?? ""}
                        onChange={(e) => {
                          const list = [...form.historia_laboral];
                          list[idx] = {
                            ...list[idx],
                            actividad_economica: e.target.value,
                          };
                          setForm({ ...form, historia_laboral: list });
                        }}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label>Tiempo laborado (años)</Label>
                      <Input
                        placeholder="Ej. 2 años"
                        value={emp.tiempo}
                        onChange={(e) => {
                          const list = [...form.historia_laboral];
                          list[idx] = { ...list[idx], tiempo: e.target.value };
                          setForm({ ...form, historia_laboral: list });
                        }}
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label>Riesgos GTC 45 a los que estuvo expuesto</Label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-44 overflow-y-auto p-2 rounded border border-border bg-white">
                      {RIESGOS_GTC45.map((r) => (
                        <label
                          key={r}
                          className="flex items-start gap-2 text-xs cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            className="mt-0.5 accent-primary"
                            checked={emp.riesgos.includes(r)}
                            onChange={() => {
                              const list = [...form.historia_laboral];
                              list[idx] = {
                                ...list[idx],
                                riesgos: toggleArrayItem(emp.riesgos, r),
                              };
                              setForm({ ...form, historia_laboral: list });
                            }}
                          />
                          <span>{r}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label>EPP utilizados</Label>
                    <div className="flex flex-wrap gap-1.5">
                      {EPP_COMUNES.map((eppItem) => {
                        const active = emp.epp.includes(eppItem);
                        return (
                          <button
                            key={eppItem}
                            type="button"
                            onClick={() => {
                              const list = [...form.historia_laboral];
                              list[idx] = {
                                ...list[idx],
                                epp: toggleArrayItem(emp.epp, eppItem),
                              };
                              setForm({ ...form, historia_laboral: list });
                            }}
                            className={`text-xs px-2.5 py-1 rounded-full border cursor-pointer transition-colors ${
                              active
                                ? "bg-primary text-primary-foreground border-primary"
                                : "bg-white text-foreground border-border"
                            }`}
                          >
                            {eppItem}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ))}

              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full"
                onClick={() =>
                  setForm((prev) => ({
                    ...prev,
                    historia_laboral: [
                      ...prev.historia_laboral,
                      {
                        empresa: "",
                        cargo: "",
                        actividad_economica: "",
                        tiempo: "",
                        riesgos: [],
                        epp: [],
                      },
                    ],
                  }))
                }
              >
                <Plus className="h-4 w-4" />
                Agregar otro empleo anterior
              </Button>
            </div>
          )}
        </CollapsibleSection>

        {/* 2B. Exposición a Riesgos en Trabajos Anteriores o Actual (16 riesgos con años) */}
        <CollapsibleSection
          title="Exposición acumulada a riesgos (trabajos anteriores o actual)"
          subtitle="Todos en No — marca Sí e indica los años aproximados solo donde hayas estado expuesto"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {EXPOSICIONES_PREVIAS_EXCEL.map((exp) => {
              const cur = form.exposiciones_riesgos_anios?.[exp.key] ?? {
                expuesto: "No" as const,
                anios: "",
              };
              return (
                <div
                  key={exp.key}
                  className="rounded-md border border-border p-2 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs leading-tight">{exp.label}</span>
                    <Select
                      className="w-20 h-8 text-xs shrink-0"
                      value={cur.expuesto}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          exposiciones_riesgos_anios: {
                            ...(form.exposiciones_riesgos_anios ?? {}),
                            [exp.key]: {
                              expuesto: e.target.value as "No" | "Sí",
                              anios:
                                e.target.value === "Sí" ? cur.anios || "1" : "",
                            },
                          },
                        })
                      }
                    >
                      <option value="No">No</option>
                      <option value="Sí">Sí</option>
                    </Select>
                  </div>
                  {cur.expuesto === "Sí" && (
                    <Input
                      type="number"
                      min={0}
                      step="0.5"
                      className="h-8 text-xs"
                      placeholder="Años de exposición (ej. 3)"
                      value={cur.anios}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          exposiciones_riesgos_anios: {
                            ...(form.exposiciones_riesgos_anios ?? {}),
                            [exp.key]: {
                              expuesto: "Sí",
                              anios: e.target.value,
                            },
                          },
                        })
                      }
                    />
                  )}
                </div>
              );
            })}
          </div>
        </CollapsibleSection>

        {/* 3. Accidentes, Enfermedad Laboral e Incapacidades */}
        <CollapsibleSection
          title="3. Accidentes de trabajo, enfermedad laboral e incapacidades"
          subtitle="Premarcado en No — selecciona Sí únicamente si aplica"
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <Label className="text-sm">¿Has sufrido accidentes de trabajo?</Label>
              <Select
                className="w-28"
                value={form.accidentes_trabajo.tiene}
                onChange={(e) =>
                  setForm({
                    ...form,
                    accidentes_trabajo: {
                      ...form.accidentes_trabajo,
                      tiene: e.target.value as "No" | "Sí",
                    },
                  })
                }
              >
                <option value="No">No</option>
                <option value="Sí">Sí</option>
              </Select>
            </div>
            {form.accidentes_trabajo.tiene === "Sí" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 rounded-lg bg-amber-50/50 border border-amber-200 p-2.5">
                <Input
                  placeholder="Tipo de accidente (caída, golpe, corte...)"
                  value={form.accidentes_trabajo.tipo_accidente ?? ""}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      accidentes_trabajo: {
                        ...form.accidentes_trabajo,
                        tipo_accidente: e.target.value,
                      },
                    })
                  }
                />
                <Input
                  type="date"
                  value={form.accidentes_trabajo.fecha_diagnostico ?? ""}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      accidentes_trabajo: {
                        ...form.accidentes_trabajo,
                        fecha_diagnostico: e.target.value,
                      },
                    })
                  }
                />
                <Textarea
                  className="sm:col-span-2"
                  rows={2}
                  placeholder="Empresa, lesión, días de incapacidad y secuelas..."
                  value={form.accidentes_trabajo.detalle}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      accidentes_trabajo: {
                        ...form.accidentes_trabajo,
                        detalle: e.target.value,
                      },
                    })
                  }
                />
              </div>
            )}

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-border">
              <Label className="text-sm">
                ¿Te han diagnosticado enfermedad laboral?
              </Label>
              <Select
                className="w-28"
                value={form.enfermedad_laboral.tiene}
                onChange={(e) =>
                  setForm({
                    ...form,
                    enfermedad_laboral: {
                      ...form.enfermedad_laboral,
                      tiene: e.target.value as "No" | "Sí",
                    },
                  })
                }
              >
                <option value="No">No</option>
                <option value="Sí">Sí</option>
              </Select>
            </div>
            {form.enfermedad_laboral.tiene === "Sí" && (
              <Textarea
                placeholder="Diagnóstico, año, si fue calificada y % PCL..."
                value={form.enfermedad_laboral.detalle}
                onChange={(e) =>
                  setForm({
                    ...form,
                    enfermedad_laboral: {
                      ...form.enfermedad_laboral,
                      detalle: e.target.value,
                    },
                  })
                }
              />
            )}

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-border">
              <Label className="text-sm">
                ¿Incapacidades médicas en los últimos 12 meses?
              </Label>
              <Select
                className="w-28"
                value={form.incapacidades_ultimo_anio?.tiene ?? "No"}
                onChange={(e) =>
                  setForm({
                    ...form,
                    incapacidades_ultimo_anio: {
                      ...(form.incapacidades_ultimo_anio ?? { detalle: "" }),
                      tiene: e.target.value as "No" | "Sí",
                    },
                  })
                }
              >
                <option value="No">No</option>
                <option value="Sí">Sí</option>
              </Select>
            </div>
            {form.incapacidades_ultimo_anio?.tiene === "Sí" && (
              <Input
                placeholder="Causa y número de días de incapacidad..."
                value={form.incapacidades_ultimo_anio?.detalle ?? ""}
                onChange={(e) =>
                  setForm({
                    ...form,
                    incapacidades_ultimo_anio: {
                      tiene: "Sí",
                      detalle: e.target.value,
                    },
                  })
                }
              />
            )}
          </div>
        </CollapsibleSection>

        {/* 4. Antecedentes Personales y Familiares */}
        <CollapsibleSection
          title="4. Antecedentes personales y familiares"
          subtitle="Todos premarcados en No — modifica solo los que apliquen"
        >
          <div className="space-y-3">
            {ANTECEDENTES_KEYS.map(({ key, label }) => {
              const item = form.antecedentes_personales[key] ?? {
                tiene: "No" as const,
                detalle: "",
              };
              return (
                <div
                  key={key}
                  className="space-y-2 pb-2.5 border-b border-border last:border-b-0"
                >
                  <div className="flex items-center justify-between gap-3">
                    <Label className="text-xs sm:text-sm leading-snug">
                      {label}
                    </Label>
                    <Select
                      className="w-24 shrink-0"
                      value={item.tiene}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          antecedentes_personales: {
                            ...form.antecedentes_personales,
                            [key]: {
                              ...item,
                              tiene: e.target.value as "No" | "Sí",
                            },
                          },
                        })
                      }
                    >
                      <option value="No">Niega</option>
                      <option value="Sí">Sí</option>
                    </Select>
                  </div>
                  {item.tiene === "Sí" && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 rounded bg-amber-50/40 border border-amber-200 p-2">
                      <Input
                        type="date"
                        className="h-8 text-xs"
                        title="Fecha aproximada de diagnóstico"
                        value={item.fecha_diagnostico ?? ""}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            antecedentes_personales: {
                              ...form.antecedentes_personales,
                              [key]: {
                                ...item,
                                fecha_diagnostico: e.target.value,
                              },
                            },
                          })
                        }
                      />
                      <Select
                        className="h-8 text-xs"
                        value={item.secuelas ?? "No"}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            antecedentes_personales: {
                              ...form.antecedentes_personales,
                              [key]: {
                                ...item,
                                secuelas: e.target.value as "No" | "Sí",
                              },
                            },
                          })
                        }
                      >
                        <option value="No">¿Secuelas? No</option>
                        <option value="Sí">¿Secuelas? Sí</option>
                      </Select>
                      <Input
                        className="h-8 text-xs sm:col-span-2"
                        placeholder="Diagnóstico, tratamiento y observaciones de secuelas..."
                        value={item.detalle}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            antecedentes_personales: {
                              ...form.antecedentes_personales,
                              [key]: { ...item, detalle: e.target.value },
                            },
                          })
                        }
                      />
                    </div>
                  )}
                </div>
              );
            })}

            {/* 9 Antecedentes Familiares estructurados */}
            <div className="space-y-2 pt-3 border-t border-border">
              <Label className="text-xs sm:text-sm font-semibold">
                Antecedentes familiares (todos en &quot;Niega&quot; por defecto)
              </Label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {ANTECEDENTES_FAMILIARES_CATALOGO.map((fam) => {
                  const cur = form.antecedentes_familiares_detalle?.[fam.key] ?? {
                    tiene: "No" as const,
                    detalle: "",
                  };
                  return (
                    <div
                      key={fam.key}
                      className={`rounded-md border p-2 space-y-1.5 ${
                        cur.tiene === "Sí"
                          ? "border-amber-400 bg-amber-50/40"
                          : "border-border"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs">{fam.label}</span>
                        <Select
                          className="w-20 h-7 text-xs"
                          value={cur.tiene}
                          onChange={(e) => {
                            const nextMap = {
                              ...(form.antecedentes_familiares_detalle ?? {}),
                              [fam.key]: {
                                ...cur,
                                tiene: e.target.value as "No" | "Sí",
                              },
                            };
                            const anyPos = Object.values(nextMap).some(
                              (v) => v.tiene === "Sí"
                            );
                            setForm({
                              ...form,
                              antecedentes_familiares_detalle: nextMap,
                              antecedentes_familiares: {
                                ...form.antecedentes_familiares,
                                tiene: anyPos ? "Sí" : "No",
                              },
                            });
                          }}
                        >
                          <option value="No">Niega</option>
                          <option value="Sí">Sí</option>
                        </Select>
                      </div>
                      {cur.tiene === "Sí" && (
                        <Input
                          className="h-7 text-xs bg-white"
                          placeholder="Parentesco (madre, padre...)"
                          value={cur.detalle}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              antecedentes_familiares_detalle: {
                                ...(form.antecedentes_familiares_detalle ?? {}),
                                [fam.key]: { ...cur, detalle: e.target.value },
                              },
                            })
                          }
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </CollapsibleSection>

        {/* 5. Gineco-obstétricos (Solo mujeres) */}
        {esMujer && form.gineco_obstetricos && (
          <CollapsibleSection
            title="5. Antecedentes gineco-obstétricos"
            subtitle="Información confidencial exclusiva para trabajadoras"
          >
            <div className="rounded-lg bg-teal-50 border border-teal-200 p-2.5 text-xs text-teal-900">
              La información sobre gestación es VOLUNTARIA. La prueba de embarazo
              está prohibida como requisito de ingreso o permanencia (Res. 1843 de
              2025, arts. 21-22).
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label>Menarquia (edad)</Label>
                <Input
                  placeholder="Ej. 12"
                  value={form.gineco_obstetricos.menarquia}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      gineco_obstetricos: {
                        ...form.gineco_obstetricos!,
                        menarquia: e.target.value,
                      },
                    })
                  }
                />
              </div>
              <div className="space-y-1">
                <Label>Ciclos</Label>
                <Select
                  value={form.gineco_obstetricos.ciclos}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      gineco_obstetricos: {
                        ...form.gineco_obstetricos!,
                        ciclos: e.target.value,
                      },
                    })
                  }
                >
                  <option value="Regulares">Regulares</option>
                  <option value="Irregulares">Irregulares</option>
                  <option value="Amenorrea / Menopausia">
                    Amenorrea / Menopausia
                  </option>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>FUM</Label>
                <Input
                  type="date"
                  value={form.gineco_obstetricos.fum}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      gineco_obstetricos: {
                        ...form.gineco_obstetricos!,
                        fum: e.target.value,
                      },
                    })
                  }
                />
              </div>

              {/* Regla: Si Embarazos (G) = 0, bloquear y poner en 0 P, C, A, Legrados y Ectópicos */}
              <div className="space-y-1">
                <Label>Embarazos / Gest. (G)</Label>
                <Input
                  type="number"
                  min={0}
                  value={form.gineco_obstetricos.gestaciones}
                  onChange={(e) => {
                    const gVal = e.target.value;
                    const isZero = (parseInt(gVal || "0", 10) || 0) === 0;
                    setForm({
                      ...form,
                      gineco_obstetricos: {
                        ...form.gineco_obstetricos!,
                        gestaciones: gVal,
                        ...(isZero
                          ? {
                              partos: "0",
                              cesareas: "0",
                              abortos: "0",
                              legrados: "0",
                              ectopicos: "0",
                              vivos: "0",
                            }
                          : {}),
                      },
                    });
                  }}
                />
              </div>

              {(
                [
                  ["partos", "Partos (P)"],
                  ["cesareas", "Cesáreas (C)"],
                  ["abortos", "Abortos (A)"],
                  ["legrados", "Legrados"],
                  ["ectopicos", "Ectópicos"],
                  ["vivos", "Hijos vivos (V)"],
                ] as const
              ).map(([field, label]) => {
                const blocked =
                  (parseInt(form.gineco_obstetricos!.gestaciones || "0", 10) ||
                    0) === 0;
                return (
                  <div key={field} className="space-y-1">
                    <Label>{label}</Label>
                    <Input
                      type="number"
                      min={0}
                      disabled={blocked}
                      value={form.gineco_obstetricos![field] ?? "0"}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          gineco_obstetricos: {
                            ...form.gineco_obstetricos!,
                            [field]: e.target.value,
                          },
                        })
                      }
                    />
                  </div>
                );
              })}

              <div className="space-y-1">
                <Label>¿Planifica?</Label>
                <Select
                  value={form.gineco_obstetricos.planifica}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      gineco_obstetricos: {
                        ...form.gineco_obstetricos!,
                        planifica: e.target.value as "No" | "Sí",
                      },
                    })
                  }
                >
                  <option value="No">No</option>
                  <option value="Sí">Sí</option>
                </Select>
              </div>

              {form.gineco_obstetricos.planifica === "Sí" && (
                <div className="space-y-1 col-span-2">
                  <Label>Método de planificación</Label>
                  <Select
                    value={
                      form.gineco_obstetricos.metodo_planificacion || "Barrera"
                    }
                    onChange={(e) =>
                      setForm({
                        ...form,
                        gineco_obstetricos: {
                          ...form.gineco_obstetricos!,
                          metodo_planificacion: e.target.value,
                        },
                      })
                    }
                  >
                    {METODOS_PLANIFICACION.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </Select>
                </div>
              )}

              <div className="space-y-1">
                <Label>¿Última citología?</Label>
                <Select
                  value={form.gineco_obstetricos.citologia_realizada ?? "No"}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      gineco_obstetricos: {
                        ...form.gineco_obstetricos!,
                        citologia_realizada: e.target.value as "No" | "Sí",
                        resultado_citologia:
                          e.target.value === "Sí"
                            ? form.gineco_obstetricos!.resultado_citologia ||
                              "Normal"
                            : "",
                      },
                    })
                  }
                >
                  <option value="No">No</option>
                  <option value="Sí">Sí</option>
                </Select>
              </div>
              {form.gineco_obstetricos.citologia_realizada === "Sí" && (
                <>
                  <div className="space-y-1">
                    <Label>Fecha citología</Label>
                    <Input
                      type="date"
                      value={form.gineco_obstetricos.ultima_citologia}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          gineco_obstetricos: {
                            ...form.gineco_obstetricos!,
                            ultima_citologia: e.target.value,
                          },
                        })
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Resultado citología</Label>
                    <Select
                      value={
                        form.gineco_obstetricos.resultado_citologia || "Normal"
                      }
                      onChange={(e) =>
                        setForm({
                          ...form,
                          gineco_obstetricos: {
                            ...form.gineco_obstetricos!,
                            resultado_citologia: e.target.value,
                          },
                        })
                      }
                    >
                      <option value="Normal">Normal</option>
                      <option value="Anormal">Anormal</option>
                      <option value="No sabe">No sabe</option>
                    </Select>
                  </div>
                </>
              )}

              <div className="space-y-1">
                <Label>¿Mamografía?</Label>
                <Select
                  value={form.gineco_obstetricos.mamografia ?? "No"}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      gineco_obstetricos: {
                        ...form.gineco_obstetricos!,
                        mamografia: e.target.value as "No" | "Sí",
                      },
                    })
                  }
                >
                  <option value="No">No</option>
                  <option value="Sí">Sí</option>
                </Select>
              </div>
              <div className="space-y-1 col-span-2">
                <Label>Fecha / resultado mamografía</Label>
                <Input
                  placeholder="Opcional si aplica"
                  value={form.gineco_obstetricos.resultado_mamografia ?? ""}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      gineco_obstetricos: {
                        ...form.gineco_obstetricos!,
                        resultado_mamografia: e.target.value,
                      },
                    })
                  }
                />
              </div>

              <div className="space-y-1 col-span-2 sm:col-span-3">
                <Label>¿Gestación actual? (voluntario)</Label>
                <Select
                  value={form.gineco_obstetricos.gestacion_actual}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      gineco_obstetricos: {
                        ...form.gineco_obstetricos!,
                        gestacion_actual: e.target.value as
                          | "No"
                          | "Sí"
                          | "No responde",
                      },
                    })
                  }
                >
                  <option value="No">No</option>
                  <option value="Sí">Sí</option>
                  <option value="No responde">Prefiero no informar</option>
                </Select>
              </div>
            </div>
          </CollapsibleSection>
        )}

        {/* 6. Hábitos y Estilo de Vida */}
        <CollapsibleSection
          title={`${esMujer ? "6" : "5"}. Hábitos y estilo de vida`}
          subtitle="Tabaco (paquetes-año), alcohol, SPA, ejercicio y sueño"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label>Tabaco / Cigarrillo</Label>
              <Select
                value={form.habitos.tabaco}
                onChange={(e) =>
                  setForm({
                    ...form,
                    habitos: {
                      ...form.habitos,
                      tabaco: e.target.value as "No" | "Sí" | "Exfumador",
                    },
                  })
                }
              >
                <option value="No">No fuma</option>
                <option value="Sí">Fumador actual</option>
                <option value="Exfumador">Exfumador</option>
              </Select>
            </div>

            <div className="space-y-1">
              <Label>Alcohol</Label>
              <Select
                value={form.habitos.alcohol}
                onChange={(e) =>
                  setForm({
                    ...form,
                    habitos: {
                      ...form.habitos,
                      alcohol: e.target.value as FrecuenciaAlcohol,
                    },
                  })
                }
              >
                <option value="No consume">No consume</option>
                <option value="Ocasional (social)">Ocasional (social)</option>
                <option value="Semanal">Semanal</option>
                <option value="Diario">Diario</option>
              </Select>
            </div>

            {form.habitos.tabaco !== "No" && (
              <div className="sm:col-span-2 grid grid-cols-3 gap-2 rounded-lg border border-border bg-secondary/40 p-2.5">
                <div className="space-y-1">
                  <Label className="text-xs">Cigarrillos/día</Label>
                  <Input
                    type="number"
                    min={0}
                    placeholder="5"
                    value={form.habitos.cigarrillos_dia ?? ""}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        habitos: {
                          ...form.habitos,
                          cigarrillos_dia: e.target.value,
                        },
                      })
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Años fumando</Label>
                  <Input
                    type="number"
                    min={0}
                    placeholder="4"
                    value={form.habitos.anios_fumando ?? ""}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        habitos: {
                          ...form.habitos,
                          anios_fumando: e.target.value,
                        },
                      })
                    }
                  />
                </div>
                <div className="space-y-1 flex flex-col justify-end">
                  <span className="text-[11px] text-muted-foreground">
                    Paquetes-año
                  </span>
                  <span className="text-sm font-bold text-primary py-1.5">
                    {paquetesAno !== null ? `${paquetesAno} paq-año` : "—"}
                  </span>
                </div>
              </div>
            )}

            <div className="space-y-1">
              <Label>Sustancias psicoactivas (SPA)</Label>
              <Select
                value={form.habitos.spa}
                onChange={(e) =>
                  setForm({
                    ...form,
                    habitos: {
                      ...form.habitos,
                      spa: e.target.value as
                        | "No"
                        | "Sí"
                        | "Prefiere no responder",
                    },
                  })
                }
              >
                <option value="No">No</option>
                <option value="Sí">Sí</option>
                <option value="Prefiere no responder">
                  Prefiere no responder
                </option>
              </Select>
            </div>

            <div className="space-y-1">
              <Label>Actividad física regular</Label>
              <Select
                value={form.habitos.actividad_fisica}
                onChange={(e) =>
                  setForm({
                    ...form,
                    habitos: {
                      ...form.habitos,
                      actividad_fisica: e.target.value as "No" | "Sí",
                    },
                  })
                }
              >
                <option value="No">No</option>
                <option value="Sí">Sí</option>
              </Select>
            </div>

            {form.habitos.actividad_fisica === "Sí" && (
              <div className="space-y-1">
                <Label>Frecuencia (veces/semana)</Label>
                <Input
                  placeholder="Ej. 3 veces/semana"
                  value={form.habitos.actividad_frecuencia}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      habitos: {
                        ...form.habitos,
                        actividad_frecuencia: e.target.value,
                      },
                    })
                  }
                />
              </div>
            )}

            <div className="space-y-1">
              <Label>Vaper / Cigarrillo electrónico</Label>
              <Select
                value={form.habitos.vaper ?? "No"}
                onChange={(e) =>
                  setForm({
                    ...form,
                    habitos: {
                      ...form.habitos,
                      vaper: e.target.value as "No" | "Sí",
                    },
                  })
                }
              >
                <option value="No">No</option>
                <option value="Sí">Sí</option>
              </Select>
            </div>

            {form.habitos.vaper === "Sí" && (
              <div className="space-y-1">
                <Label>Observación Vaper</Label>
                <Input
                  placeholder="Frecuencia / tiempo..."
                  value={form.habitos.vaper_detalle ?? ""}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      habitos: { ...form.habitos, vaper_detalle: e.target.value },
                    })
                  }
                />
              </div>
            )}

            <div className="sm:col-span-2 space-y-2 border-t border-border pt-2">
              <Label className="text-xs font-semibold">
                Actividad física (Manual, deportes, choque y oficios — todo en
                &quot;Niega&quot;)
              </Label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {(
                  [
                    ["manual", "Actividad física manual"],
                    ["deportes", "Deportes"],
                    ["deportes_choque", "Deportes de choque / impacto"],
                    ["oficios_domesticos", "Oficios domésticos"],
                  ] as const
                ).map(([akey, alabel]) => {
                  const cur = form.actividad_fisica_detalle?.[akey] ?? {
                    tiene: "No" as const,
                    detalle: "",
                  };
                  return (
                    <div
                      key={akey}
                      className="rounded border border-border p-2 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs">{alabel}</span>
                        <Select
                          className="w-20 h-7 text-xs"
                          value={cur.tiene}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              actividad_fisica_detalle: {
                                ...form.actividad_fisica_detalle!,
                                [akey]: {
                                  ...cur,
                                  tiene: e.target.value as "No" | "Sí",
                                },
                              },
                            })
                          }
                        >
                          <option value="No">Niega</option>
                          <option value="Sí">Sí</option>
                        </Select>
                      </div>
                      {cur.tiene === "Sí" && (
                        <Input
                          className="h-7 text-xs"
                          placeholder="Frecuencia / observación..."
                          value={cur.detalle}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              actividad_fisica_detalle: {
                                ...form.actividad_fisica_detalle!,
                                [akey]: { ...cur, detalle: e.target.value },
                              },
                            })
                          }
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1">
              <Label>Horas promedio de sueño</Label>
              <Input
                type="number"
                min={1}
                max={16}
                value={form.habitos.horas_sueno ?? "7"}
                onChange={(e) =>
                  setForm({
                    ...form,
                    habitos: { ...form.habitos, horas_sueno: e.target.value },
                  })
                }
              />
            </div>

            <div className="space-y-1 sm:col-span-2">
              <Label>Deportes / pasatiempos</Label>
              <Input
                placeholder="Ciclismo, lectura, caminatas..."
                value={form.habitos.pasatiempos ?? ""}
                onChange={(e) =>
                  setForm({
                    ...form,
                    habitos: { ...form.habitos, pasatiempos: e.target.value },
                  })
                }
              />
            </div>
          </div>
        </CollapsibleSection>

        {/* 7. Vacunación */}
        <CollapsibleSection
          title={`${esMujer ? "7" : "6"}. Esquema de vacunación`}
          subtitle="Tétanos (3 dosis), Fiebre amarilla (dosis única + fecha), Hepatitis B/C y otras"
        >
          <div className="space-y-3">
            {/* Tétanos 3 dosis */}
            <div className="rounded-lg border border-border p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Label className="font-semibold">Tétanos (3 dosis)</Label>
                <Select
                  className="w-32 h-8 text-xs"
                  value={form.vacunas.tetanos}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      vacunas: {
                        ...form.vacunas,
                        tetanos: e.target.value as EstadoVacuna,
                      },
                    })
                  }
                >
                  <option value="Completo">Completo</option>
                  <option value="Incompleto">Incompleto</option>
                  <option value="No sabe">No sabe</option>
                </Select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-center text-xs">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-primary"
                    checked={!!form.vacunas.tetanos_dosis1}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        vacunas: {
                          ...form.vacunas,
                          tetanos_dosis1: e.target.checked,
                        },
                      })
                    }
                  />
                  <span>Dosis 1 aplicada</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-primary"
                    checked={!!form.vacunas.tetanos_dosis2}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        vacunas: {
                          ...form.vacunas,
                          tetanos_dosis2: e.target.checked,
                        },
                      })
                    }
                  />
                  <span>Dosis 2 aplicada</span>
                </label>
                <div className="space-y-0.5">
                  <Label className="text-[11px]">Fecha 3ra dosis / refuerzo</Label>
                  <Input
                    type="date"
                    className="h-8 text-xs"
                    value={form.vacunas.tetanos_fecha_dosis3 ?? ""}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        vacunas: {
                          ...form.vacunas,
                          tetanos_fecha_dosis3: e.target.value,
                        },
                      })
                    }
                  />
                </div>
              </div>
            </div>

            {/* Fiebre amarilla dosis única + fecha */}
            <div className="rounded-lg border border-border p-3 grid grid-cols-1 sm:grid-cols-2 gap-2 items-end">
              <div className="space-y-1">
                <Label>Fiebre amarilla (dosis única)</Label>
                <Select
                  value={form.vacunas.fiebre_amarilla}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      vacunas: {
                        ...form.vacunas,
                        fiebre_amarilla: e.target.value as EstadoVacuna,
                      },
                    })
                  }
                >
                  <option value="Completo">Aplicada (Dosis única)</option>
                  <option value="Incompleto">No aplicada</option>
                  <option value="No sabe">No sabe</option>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Fecha aplicación Fiebre amarilla</Label>
                <Input
                  type="date"
                  value={form.vacunas.fiebre_amarilla_fecha ?? ""}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      vacunas: {
                        ...form.vacunas,
                        fiebre_amarilla_fecha: e.target.value,
                      },
                    })
                  }
                />
              </div>
            </div>

            {/* Otras vacunas */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(
                [
                  ["hepatitis_b", "Hepatitis B"],
                  ["hepatitis_c", "Hepatitis C"],
                  ["influenza", "Influenza"],
                  ["covid19", "COVID-19"],
                  ["sarampion_rubeola", "Sarampión - Rubéola"],
                ] as const
              ).map(([key, label]) => (
                <div key={key} className="space-y-1">
                  <Label>{label}</Label>
                  <Select
                    value={form.vacunas[key] ?? "No sabe"}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        vacunas: {
                          ...form.vacunas,
                          [key]: e.target.value as EstadoVacuna,
                        },
                      })
                    }
                  >
                    <option value="Completo">Completo</option>
                    <option value="Incompleto">Incompleto</option>
                    <option value="No sabe">No sabe</option>
                  </Select>
                </div>
              ))}
            </div>
          </div>
        </CollapsibleSection>

        {/* 8. Síntomas Actuales */}
        <CollapsibleSection
          title={`${esMujer ? "8" : "7"}. ¿Presentas actualmente alguno de estos síntomas?`}
          subtitle="Todos premarcados en No — cambia a Sí solo si los presentas actualmente"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {SINTOMAS_AUTORREPORTE.map((s) => {
              const val = form.sintomas_actuales?.[s.key] ?? "No";
              return (
                <div
                  key={s.key}
                  className="flex items-center justify-between gap-2 rounded-md border border-border p-2"
                >
                  <span className="text-xs leading-tight">{s.label}</span>
                  <Select
                    className="w-20 h-8 text-xs shrink-0"
                    value={val}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        sintomas_actuales: {
                          ...(form.sintomas_actuales ?? {}),
                          [s.key]: e.target.value as "No" | "Sí",
                        },
                      })
                    }
                  >
                    <option value="No">No</option>
                    <option value="Sí">Sí</option>
                  </Select>
                </div>
              );
            })}
          </div>

          <div className="space-y-1 pt-2">
            <Label>Otro síntoma o comentario adicional</Label>
            <Textarea
              rows={2}
              placeholder="Opcional..."
              value={form.observaciones_trabajador ?? ""}
              onChange={(e) =>
                setForm({ ...form, observaciones_trabajador: e.target.value })
              }
            />
          </div>
        </CollapsibleSection>

        {/* Declaración, 3 Consentimientos y Firma Manuscrita Táctil */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm sm:text-base">
              Declaración, Consentimiento Informado y Firma del Trabajador
            </CardTitle>
            <CardDescription className="text-xs">
              Resolución 1843 de 2025 (arts. 7, 19, 29, 30 y 31) y Ley 1581 de 2012.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3.5">
            <div className="space-y-2 rounded-lg bg-secondary/40 p-3 text-xs">
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  className="mt-0.5 h-4 w-4 accent-primary"
                  checked={!!form.consentimiento_veracidad}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      consentimiento_veracidad: e.target.checked,
                    })
                  }
                />
                <span>
                  <strong>Información veraz:</strong> Declaro que toda la
                  información suministrada en este autorreporte es verdadera y
                  completa.
                </span>
              </label>

              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  className="mt-0.5 h-4 w-4 accent-primary"
                  checked={!!form.consentimiento_evaluacion}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      consentimiento_evaluacion: e.target.checked,
                    })
                  }
                />
                <span>
                  <strong>Consentimiento informado:</strong> Autorizo libremente la
                  realización de la evaluación médica ocupacional y pruebas
                  complementarias pertinentes al cargo.
                </span>
              </label>

              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  className="mt-0.5 h-4 w-4 accent-primary"
                  checked={!!form.consentimiento_datos}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      consentimiento_datos: e.target.checked,
                    })
                  }
                />
                <span>
                  <strong>Tratamiento de datos y reserva legal:</strong> Autorizo el
                  tratamiento confidencial de mis datos de salud (Ley 1581 de 2012),
                  entendiendo que al empleador solo se entrega el Certificado sin
                  diagnósticos.
                </span>
              </label>
            </div>

            <SignaturePad
              label={`Firma de ${atencion.paciente.nombres} ${atencion.paciente.apellidos}`}
              helperText="Firma con tu dedo en la pantalla táctil. Quedará registrada en tu Historia Clínica y constancia de evaluación."
              value={form.firma_trabajador}
              onChange={(dataUrl) =>
                setForm({ ...form, firma_trabajador: dataUrl })
              }
            />

            <Button
              type="submit"
              size="lg"
              className="w-full"
              disabled={submitting}
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              Firmar y enviar autorreporte
            </Button>

            <p className="flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground">
              <ShieldCheck className="h-3.5 w-3.5 text-primary" />
              Custodia reservada por mínimo 20 años (Res. 1843 de 2025, art. 30)
            </p>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}
