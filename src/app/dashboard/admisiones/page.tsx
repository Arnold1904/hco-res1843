"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import { createClient } from "@/lib/supabase/client";
import { getErrorMessage } from "@/lib/utils";
import { registrarEventoAuditoria } from "@/lib/auditoria";
import { esCargoAdministrativo } from "@/lib/hco-lab-ranges";
import {
  CLASES_RIESGO_ARL,
  DOMINANCIAS,
  ESCOLARIDADES,
  ESTADOS_CIVILES,
  ESTRATOS,
  ETNIAS,
  GRUPOS_SANGUINEOS,
  TIPOS_DOCUMENTO,
  TIPOS_EVALUACION,
  TIPO_EVALUACION_LABELS,
  calcularEdad,
} from "@/lib/hco-mvp-config";
import type {
  ClaseRiesgoARL,
  Empresa,
  IpsSede,
  ModalidadEvaluacion,
  PerfilCargo,
  Sexo,
  TipoEvaluacion,
} from "@/types/hco";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input, Label, Select } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Building2,
  Copy,
  ExternalLink,
  Loader2,
  Plus,
  QrCode,
  Search,
  UserPlus,
  X,
} from "lucide-react";
import { toast } from "sonner";

export default function AdmisionesPage() {
  const [empresas, setEmpresas] = useState<Empresa[]>([]);
  const [sedes, setSedes] = useState<IpsSede[]>([]);
  const [loadingEmpresas, setLoadingEmpresas] = useState(true);
  const [searchingPaciente, setSearchingPaciente] = useState(false);
  const [saving, setSaving] = useState(false);

  // Paciente
  const [pacienteId, setPacienteId] = useState<string | null>(null);
  const [tipoDoc, setTipoDoc] = useState("CC");
  const [documento, setDocumento] = useState("");
  const [nombres, setNombres] = useState("");
  const [apellidos, setApellidos] = useState("");
  const [fechaNacimiento, setFechaNacimiento] = useState("");
  const [lugarNacimiento, setLugarNacimiento] = useState("");
  const [sexo, setSexo] = useState<Sexo>("M");
  const [grupoSanguineo, setGrupoSanguineo] = useState("O+");
  const [escolaridad, setEscolaridad] = useState("Bachiller");
  const [estadoCivil, setEstadoCivil] = useState("Soltero(a)");
  const [estrato, setEstrato] = useState("3");
  const [etnia, setEtnia] = useState("Ninguno");
  const [dominancia, setDominancia] = useState("Diestro");
  const [hijos, setHijos] = useState(0);
  const [telefono, setTelefono] = useState("");
  const [email, setEmail] = useState("");
  const [direccion, setDireccion] = useState("");
  const [ciudadResidencia, setCiudadResidencia] = useState("");
  const [contactoEmergencia, setContactoEmergencia] = useState("");
  const [parentescoEmergencia, setParentescoEmergencia] = useState("");

  // Perfiles de cargo por empresa
  const [perfilesCargo, setPerfilesCargo] = useState<PerfilCargo[]>([]);
  const [perfilCargoId, setPerfilCargoId] = useState("");

  // Atención
  const [ipsSedeId, setIpsSedeId] = useState("");
  const [empresaUsuariaId, setEmpresaUsuariaId] = useState("");
  const [empresaMisionId, setEmpresaMisionId] = useState("");
  const [tipoEvaluacion, setTipoEvaluacion] =
    useState<TipoEvaluacion>("Ingreso");
  const [modalidad, setModalidad] = useState<ModalidadEvaluacion>("Presencial");
  const [cargo, setCargo] = useState("");
  const [departamento, setDepartamento] = useState("Cundinamarca");
  const [ciudad, setCiudad] = useState("Bogotá D.C.");
  const [eps, setEps] = useState("");
  const [arl, setArl] = useState("");
  const [afp, setAfp] = useState("");

  // Modal crear empresa rápida
  const [showNewEmpresa, setShowNewEmpresa] = useState(false);
  const [newNit, setNewNit] = useState("");
  const [newRazon, setNewRazon] = useState("");
  const [newActividad, setNewActividad] = useState("");
  const [newClaseRiesgo, setNewClaseRiesgo] = useState<ClaseRiesgoARL>("I");
  const [newEsTemporal, setNewEsTemporal] = useState(false);
  const [savingEmpresa, setSavingEmpresa] = useState(false);

  // Resultado QR
  const [createdAtencion, setCreatedAtencion] = useState<{
    id: string;
    codigo: number;
    token_qr: string;
    pacienteNombre: string;
  } | null>(null);

  const selectedEmpresa = empresas.find((e) => e.id === empresaUsuariaId);
  const selectedSede = sedes.find((s) => s.id === ipsSedeId);
  const edadCalculada = calcularEdad(fechaNacimiento);

  const loadCatalogs = async () => {
    setLoadingEmpresas(true);
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      const { data: empData, error: empErr } = await supabase
        .from("empresas")
        .select("*")
        .order("razon_social", { ascending: true });

      if (empErr) throw empErr;
      setEmpresas((empData as Empresa[]) ?? []);

      const { data: sedesData, error: sedesErr } = await supabase
        .from("ips_sedes")
        .select("*")
        .eq("activa", true)
        .order("razon_social", { ascending: true });

      if (!sedesErr && sedesData) {
        setSedes(sedesData as IpsSede[]);
        if (user?.id) {
          const { data: prof } = await supabase
            .from("profesionales")
            .select("ips_predeterminada_id")
            .eq("id", user.id)
            .maybeSingle();
          if (prof?.ips_predeterminada_id) {
            setIpsSedeId(prof.ips_predeterminada_id);
          } else if (sedesData.length === 1) {
            setIpsSedeId(sedesData[0].id);
          }
        }
      }
    } catch (err) {
      toast.error(getErrorMessage(err, "Error cargando catálogos"));
    } finally {
      setLoadingEmpresas(false);
    }
  };

  useEffect(() => {
    loadCatalogs();
  }, []);

  useEffect(() => {
    if (!empresaUsuariaId) {
      setPerfilesCargo([]);
      setPerfilCargoId("");
      return;
    }
    const loadPerfiles = async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("perfiles_cargo")
        .select("*")
        .eq("empresa_id", empresaUsuariaId)
        .order("cargo", { ascending: true });
      if (!error && data) {
        setPerfilesCargo(data as PerfilCargo[]);
      } else {
        setPerfilesCargo([]);
      }
      setPerfilCargoId("");
    };
    loadPerfiles();
  }, [empresaUsuariaId]);

  const handleBuscarPaciente = async () => {
    if (!documento.trim()) {
      toast.info("Ingresa un número de documento para buscar.");
      return;
    }
    setSearchingPaciente(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("pacientes")
        .select("*")
        .eq("documento", documento.trim())
        .maybeSingle();

      if (error) throw error;

      if (data) {
        setPacienteId(data.id);
        setTipoDoc(data.tipo_doc);
        setNombres(data.nombres);
        setApellidos(data.apellidos);
        setFechaNacimiento(data.fecha_nacimiento);
        setLugarNacimiento(data.lugar_nacimiento ?? "");
        setSexo(data.sexo as Sexo);
        setGrupoSanguineo(data.grupo_sanguineo ?? "O+");
        setEscolaridad(data.escolaridad ?? "Bachiller");
        setEstadoCivil(data.estado_civil ?? "Soltero(a)");
        setEstrato(data.estrato ?? "3");
        setEtnia(data.etnia ?? "Ninguno");
        setDominancia(data.dominancia ?? "Diestro");
        setHijos(data.hijos ?? 0);
        setTelefono(data.telefono ?? "");
        setEmail(data.email ?? "");
        setDireccion(data.direccion ?? "");
        setCiudadResidencia(data.ciudad_residencia ?? "");
        setContactoEmergencia(data.contacto_emergencia ?? "");
        setParentescoEmergencia(data.parentesco_emergencia ?? "");
        toast.success("Paciente encontrado y precargado.");
      } else {
        setPacienteId(null);
        toast.info("Paciente nuevo. Completa sus datos para registrarlo.");
      }
    } catch (err) {
      toast.error(getErrorMessage(err, "Error buscando paciente"));
    } finally {
      setSearchingPaciente(false);
    }
  };

  const handleCrearEmpresa = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingEmpresa(true);
    try {
      const supabase = createClient();
      let inserted: Empresa | null = null;

      const fullPayload = {
        nit: newNit.trim(),
        razon_social: newRazon.trim(),
        actividad_economica: newActividad.trim() || null,
        clase_riesgo: newClaseRiesgo,
        es_temporal: newEsTemporal,
      };

      const { data, error } = await supabase
        .from("empresas")
        .insert(fullPayload)
        .select()
        .single();

      if (error) {
        // Fallback si la migración de clase_riesgo aún no se ha corrido
        const { data: fallbackData, error: fallbackErr } = await supabase
          .from("empresas")
          .insert({
            nit: newNit.trim(),
            razon_social: newRazon.trim(),
            actividad_economica: newActividad.trim() || null,
            es_temporal: newEsTemporal,
          })
          .select()
          .single();
        if (fallbackErr) throw fallbackErr;
        inserted = fallbackData as Empresa;
      } else {
        inserted = data as Empresa;
      }

      setEmpresas((prev) =>
        [...prev, inserted!].sort((a, b) =>
          a.razon_social.localeCompare(b.razon_social)
        )
      );
      if (!empresaUsuariaId) setEmpresaUsuariaId(inserted.id);
      setNewNit("");
      setNewRazon("");
      setNewActividad("");
      setNewClaseRiesgo("I");
      setNewEsTemporal(false);
      setShowNewEmpresa(false);
      toast.success("Empresa creada correctamente.");
    } catch (err) {
      toast.error(getErrorMessage(err, "Error creando empresa"));
    } finally {
      setSavingEmpresa(false);
    }
  };

  const handleSubmitAdmision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!empresaUsuariaId) {
      toast.error("Selecciona o crea una empresa contratante.");
      return;
    }

    // Regla de negocio: si es EST, exigir Empresa Usuaria y su actividad económica
    if (selectedEmpresa?.es_temporal) {
      if (!empresaMisionId) {
        toast.error(
          "Al ser Empresa de Servicios Temporales (EST), debes seleccionar obligatoriamente la Empresa Usuaria."
        );
        return;
      }
      const empMision = empresas.find((x) => x.id === empresaMisionId);
      if (!empMision?.actividad_economica?.trim()) {
        toast.warning(
          "Recuerda registrar la actividad económica de la Empresa Usuaria en el módulo Empresas."
        );
      }
    }

    setSaving(true);
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      const basePacientePayload = {
        tipo_doc: tipoDoc,
        documento: documento.trim(),
        nombres: nombres.trim(),
        apellidos: apellidos.trim(),
        fecha_nacimiento: fechaNacimiento,
        sexo,
        grupo_sanguineo: grupoSanguineo,
        escolaridad,
        estado_civil: estadoCivil,
        hijos: Number(hijos) || 0,
      };

      const extendedPacientePayload = {
        ...basePacientePayload,
        lugar_nacimiento: lugarNacimiento.trim() || null,
        estrato,
        etnia,
        dominancia,
        telefono: telefono.trim() || null,
        email: email.trim() || null,
        direccion: direccion.trim() || null,
        ciudad_residencia: ciudadResidencia.trim() || null,
        contacto_emergencia: contactoEmergencia.trim() || null,
        parentesco_emergencia: parentescoEmergencia.trim() || null,
      };

      let finalPacienteId = pacienteId;
      if (finalPacienteId) {
        const { error: updErr } = await supabase
          .from("pacientes")
          .update(extendedPacientePayload)
          .eq("id", finalPacienteId);
        if (updErr) {
          const { error: fbErr } = await supabase
            .from("pacientes")
            .update(basePacientePayload)
            .eq("id", finalPacienteId);
          if (fbErr) throw fbErr;
        }
      } else {
        const { data: pacData, error: insErr } = await supabase
          .from("pacientes")
          .upsert(extendedPacientePayload, { onConflict: "documento" })
          .select("id")
          .single();
        if (insErr) {
          const { data: fbPac, error: fbErr } = await supabase
            .from("pacientes")
            .upsert(basePacientePayload, { onConflict: "documento" })
            .select("id")
            .single();
          if (fbErr) throw fbErr;
          finalPacienteId = fbPac.id;
        } else {
          finalPacienteId = pacData.id;
        }
      }

      if (user?.id) {
        await supabase
          .from("profesionales")
          .upsert({ id: user.id }, { onConflict: "id", ignoreDuplicates: true });
      }

      const selectedPerfil = perfilesCargo.find((p) => p.id === perfilCargoId);
      const nowTime = new Date().toTimeString().slice(0, 5);
      const eppInicial =
        selectedPerfil?.epp_requeridos?.length
          ? selectedPerfil.epp_requeridos
          : esCargoAdministrativo(cargo)
            ? ["Ninguno"]
            : [];

      const initialClinicos: Record<string, unknown> = {
        ...(eppInicial.length > 0 ? { epp_cargo_actual: eppInicial } : {}),
        ...(selectedSede
          ? {
              prestador_snapshot: {
                razon_social: selectedSede.razon_social,
                nit: selectedSede.nit,
                licencia_sst_ips: selectedSede.licencia_sst_ips ?? undefined,
                departamento: selectedSede.departamento ?? departamento,
                ciudad: selectedSede.ciudad ?? ciudad,
              },
            }
          : {}),
        ...(selectedPerfil
          ? {
              info_cargo: {
                area: selectedPerfil.area || "",
                jornada: selectedPerfil.jornada || "Diurna",
                horas_dia: selectedPerfil.horas_dia || "8",
                fecha_ingreso: "",
                antiguedad_anios: "",
                perfil_cargo_recibido: "Sí",
                matriz_peligros_recibida: "Sí",
                funciones_tareas: selectedPerfil.funciones_tareas || "",
              },
              riesgos_cargo_actual: selectedPerfil.riesgos_gtc45 ?? [],
              riesgos_cargo_detalle: selectedPerfil.riesgos_detalle ?? {},
              epp_cargo_actual: eppInicial,
              enfasis: selectedPerfil.enfasis_sugeridos ?? [],
            }
          : {}),
      };

      const initialAutorreporte = {
        datos_personales_reportados: {
          telefono: telefono.trim(),
          email: email.trim(),
          direccion: direccion.trim(),
          ciudad_residencia: ciudadResidencia.trim(),
          estrato,
          etnia,
          dominancia,
          contacto_emergencia: contactoEmergencia.trim(),
          parentesco_emergencia: parentescoEmergencia.trim(),
        },
      };

      const baseAtencionPayload = {
        paciente_id: finalPacienteId,
        medico_id: user?.id ?? null,
        empresa_usuaria_id: empresaUsuariaId,
        empresa_mision_id:
          selectedEmpresa?.es_temporal && empresaMisionId
            ? empresaMisionId
            : null,
        ciudad: ciudad.trim() || null,
        tipo_evaluacion: tipoEvaluacion,
        cargo: cargo.trim(),
        eps: eps.trim() || null,
        arl: arl.trim() || null,
        afp: afp.trim() || null,
        estado: "pendiente_qr",
        datos_autorreporte: initialAutorreporte,
        datos_clinicos: initialClinicos,
      };

      const extendedAtencionPayload = {
        ...baseAtencionPayload,
        ips_sede_id: ipsSedeId || null,
        departamento: departamento.trim() || null,
        hora: nowTime,
        modalidad,
      };

      let atencionRes: { id: string; codigo: number; token_qr: string } | null =
        null;

      const { data: atData, error: atErr } = await supabase
        .from("atenciones_hco")
        .insert(extendedAtencionPayload)
        .select("id, codigo, token_qr")
        .single();

      if (atErr) {
        const fallbackTipo =
          tipoEvaluacion === "Periodica cambio ocupacion"
            ? "Periodica"
            : tipoEvaluacion;
        const { data: fbAt, error: fbAtErr } = await supabase
          .from("atenciones_hco")
          .insert({ ...baseAtencionPayload, tipo_evaluacion: fallbackTipo })
          .select("id, codigo, token_qr")
          .single();
        if (fbAtErr) throw fbAtErr;
        atencionRes = fbAt;
      } else {
        atencionRes = atData;
      }

      setCreatedAtencion({
        id: atencionRes!.id,
        codigo: atencionRes!.codigo,
        token_qr: atencionRes!.token_qr,
        pacienteNombre: `${nombres.trim()} ${apellidos.trim()}`,
      });
      await registrarEventoAuditoria({
        atencionId: atencionRes!.id,
        accion: "creacion_admision",
        detalle: {
          codigo: atencionRes!.codigo,
          tipo_evaluacion: tipoEvaluacion,
          cargo: cargo.trim(),
        },
      });
      toast.success("Admisión creada. Comparte el código QR con el trabajador.");
    } catch (err) {
      toast.error(getErrorMessage(err, "Error registrando admisión"));
    } finally {
      setSaving(false);
    }
  };

  const qrUrl =
    createdAtencion && typeof window !== "undefined"
      ? `${window.location.origin}/qr/${createdAtencion.token_qr}`
      : createdAtencion
        ? `/qr/${createdAtencion.token_qr}`
        : "";

  const handleCopyLink = () => {
    if (!qrUrl) return;
    navigator.clipboard.writeText(qrUrl);
    toast.success("Enlace QR copiado al portapapeles");
  };

  const resetForm = () => {
    setCreatedAtencion(null);
    setPacienteId(null);
    setDocumento("");
    setNombres("");
    setApellidos("");
    setFechaNacimiento("");
    setLugarNacimiento("");
    setTelefono("");
    setEmail("");
    setDireccion("");
    setContactoEmergencia("");
    setParentescoEmergencia("");
    setCargo("");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Admisiones y Generación de QR
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Registra o busca al trabajador, asigna la sede IPS y genera el
            enlace QR de autorreporte y firma móvil (Res. 1843 de 2025).
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={() => setShowNewEmpresa(true)}
        >
          <Building2 className="h-4 w-4" />
          + Nueva empresa
        </Button>
      </div>

      {createdAtencion ? (
        <Card className="max-w-lg mx-auto border-primary/30 shadow-md">
          <CardHeader className="text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-accent text-accent-foreground mb-2">
              <QrCode className="h-6 w-6" />
            </div>
            <CardTitle>QR listo para {createdAtencion.pacienteNombre}</CardTitle>
            <CardDescription>
              Atención #{createdAtencion.codigo} · Pide al trabajador escanear
              este código desde su celular o tablet para diligenciar y firmar su
              autorreporte.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-center space-y-5">
            <div className="rounded-xl border border-border bg-white p-5 shadow-xs">
              <QRCodeSVG value={qrUrl} size={220} level="M" includeMargin />
            </div>

            <div className="w-full rounded-lg bg-muted p-2.5 text-xs font-mono break-all text-center text-muted-foreground">
              {qrUrl}
            </div>

            <div className="flex flex-wrap justify-center gap-2 w-full">
              <Button variant="outline" onClick={handleCopyLink}>
                <Copy className="h-4 w-4" />
                Copiar enlace
              </Button>
              <a href={qrUrl} target="_blank" rel="noreferrer">
                <Button variant="secondary">
                  <ExternalLink className="h-4 w-4" />
                  Abrir portal móvil
                </Button>
              </a>
              <Link href={`/dashboard/historias/${createdAtencion.id}`}>
                <Button>Ir a consulta</Button>
              </Link>
            </div>

            <Button variant="ghost" size="sm" onClick={resetForm}>
              Registrar otra admisión
            </Button>
          </CardContent>
        </Card>
      ) : (
        <form onSubmit={handleSubmitAdmision} className="space-y-6">
          {/* 1. Datos Sociodemográficos y de Contacto del Trabajador */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <UserPlus className="h-4 w-4 text-primary" />
                1. Datos Sociodemográficos y Contacto del Trabajador (Art. 29)
                {pacienteId && (
                  <Badge variant="success">Registrado previamente</Badge>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="space-y-1.5">
                <Label>Tipo doc.</Label>
                <Select
                  value={tipoDoc}
                  onChange={(e) => setTipoDoc(e.target.value)}
                >
                  {TIPOS_DOCUMENTO.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="space-y-1.5 md:col-span-2">
                <Label>Número de documento</Label>
                <div className="flex gap-2">
                  <Input
                    required
                    placeholder="Ej. 1020304050"
                    value={documento}
                    onChange={(e) => {
                      setDocumento(e.target.value);
                      setPacienteId(null);
                    }}
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={handleBuscarPaciente}
                    disabled={searchingPaciente}
                  >
                    {searchingPaciente ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Search className="h-4 w-4" />
                    )}
                    Buscar
                  </Button>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>Sexo</Label>
                <Select
                  value={sexo}
                  onChange={(e) => setSexo(e.target.value as Sexo)}
                >
                  <option value="M">Masculino (M)</option>
                  <option value="F">Femenino (F)</option>
                </Select>
              </div>

              <div className="space-y-1.5 md:col-span-2">
                <Label>Nombres</Label>
                <Input
                  required
                  placeholder="Carlos Andrés"
                  value={nombres}
                  onChange={(e) => setNombres(e.target.value)}
                />
              </div>

              <div className="space-y-1.5 md:col-span-2">
                <Label>Apellidos</Label>
                <Input
                  required
                  placeholder="Rodríguez Pérez"
                  value={apellidos}
                  onChange={(e) => setApellidos(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label>
                  Fecha nacimiento{" "}
                  {edadCalculada !== null && (
                    <span className="text-primary font-semibold">
                      ({edadCalculada} años)
                    </span>
                  )}
                </Label>
                <Input
                  type="date"
                  required
                  value={fechaNacimiento}
                  onChange={(e) => setFechaNacimiento(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label>Lugar de nacimiento</Label>
                <Input
                  placeholder="Bogotá D.C."
                  value={lugarNacimiento}
                  onChange={(e) => setLugarNacimiento(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label>Grupo sanguíneo</Label>
                <Select
                  value={grupoSanguineo}
                  onChange={(e) => setGrupoSanguineo(e.target.value)}
                >
                  {GRUPOS_SANGUINEOS.map((gs) => (
                    <option key={gs} value={gs}>
                      {gs}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Dominancia</Label>
                <Select
                  value={dominancia}
                  onChange={(e) => setDominancia(e.target.value)}
                >
                  {DOMINANCIAS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Escolaridad</Label>
                <Select
                  value={escolaridad}
                  onChange={(e) => setEscolaridad(e.target.value)}
                >
                  {ESCOLARIDADES.map((esc) => (
                    <option key={esc} value={esc}>
                      {esc}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Estado civil</Label>
                <Select
                  value={estadoCivil}
                  onChange={(e) => setEstadoCivil(e.target.value)}
                >
                  {ESTADOS_CIVILES.map((ec) => (
                    <option key={ec} value={ec}>
                      {ec}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Estrato / Etnia</Label>
                <div className="grid grid-cols-2 gap-2">
                  <Select
                    value={estrato}
                    onChange={(e) => setEstrato(e.target.value)}
                  >
                    {ESTRATOS.map((st) => (
                      <option key={st} value={st}>
                        Est. {st}
                      </option>
                    ))}
                  </Select>
                  <Select
                    value={etnia}
                    onChange={(e) => setEtnia(e.target.value)}
                  >
                    {ETNIAS.map((et) => (
                      <option key={et} value={et}>
                        {et}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>Personas a cargo / Hijos</Label>
                <Input
                  type="number"
                  min={0}
                  max={20}
                  value={hijos}
                  onChange={(e) => setHijos(Number(e.target.value))}
                />
              </div>

              <div className="space-y-1.5">
                <Label>Teléfono / Celular</Label>
                <Input
                  placeholder="300 123 4567"
                  value={telefono}
                  onChange={(e) => setTelefono(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label>Correo electrónico</Label>
                <Input
                  type="email"
                  placeholder="trabajador@correo.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label>Dirección de residencia</Label>
                <Input
                  placeholder="Carrera 15 # 45-10"
                  value={direccion}
                  onChange={(e) => setDireccion(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label>Ciudad / municipio residencia</Label>
                <Input
                  placeholder="Bogotá D.C."
                  value={ciudadResidencia}
                  onChange={(e) => setCiudadResidencia(e.target.value)}
                />
              </div>

              <div className="space-y-1.5 md:col-span-2">
                <Label>Contacto de emergencia</Label>
                <Input
                  placeholder="Nombre del acudiente"
                  value={contactoEmergencia}
                  onChange={(e) => setContactoEmergencia(e.target.value)}
                />
              </div>

              <div className="space-y-1.5 md:col-span-2">
                <Label>Parentesco y teléfono de emergencia</Label>
                <Input
                  placeholder="Esposa · 310 987 6543"
                  value={parentescoEmergencia}
                  onChange={(e) => setParentescoEmergencia(e.target.value)}
                />
              </div>
            </CardContent>
          </Card>

          {/* 2. Sede IPS, Empresa y Datos de la Evaluación */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Building2 className="h-4 w-4 text-primary" />
                2. Prestador IPS SST, Empleador y Evaluación Ocupacional
              </CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {sedes.length > 0 && (
                <div className="space-y-1.5 md:col-span-3">
                  <Label>Prestador / Sede IPS SST que realiza la atención</Label>
                  <Select
                    value={ipsSedeId}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setIpsSedeId(nextId);
                      const found = sedes.find((s) => s.id === nextId);
                      if (found?.ciudad) setCiudad(found.ciudad);
                      if (found?.departamento) setDepartamento(found.departamento);
                    }}
                  >
                    <option value="">Seleccionar sede IPS SST...</option>
                    {sedes.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.razon_social} (NIT {s.nit}) — {s.ciudad || "Colombia"}
                      </option>
                    ))}
                  </Select>
                </div>
              )}

              <div className="space-y-1.5 md:col-span-2">
                <Label>Empresa contratante / empleador</Label>
                <Select
                  required
                  value={empresaUsuariaId}
                  onChange={(e) => setEmpresaUsuariaId(e.target.value)}
                  disabled={loadingEmpresas}
                >
                  <option value="">
                    {loadingEmpresas
                      ? "Cargando empresas..."
                      : "Selecciona una empresa..."}
                  </option>
                  {empresas.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.razon_social} (NIT {emp.nit})
                      {emp.clase_riesgo ? ` · Riesgo ${emp.clase_riesgo}` : ""}
                      {emp.es_temporal ? " — Temporal / EST" : ""}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Tipo de evaluación (Res. 1843)</Label>
                <Select
                  value={tipoEvaluacion}
                  onChange={(e) =>
                    setTipoEvaluacion(e.target.value as TipoEvaluacion)
                  }
                >
                  {TIPOS_EVALUACION.map((t) => (
                    <option key={t} value={t}>
                      {TIPO_EVALUACION_LABELS[t]}
                    </option>
                  ))}
                </Select>
              </div>

              {selectedEmpresa?.es_temporal && (
                <div className="space-y-1.5 md:col-span-3">
                  <Label className="text-amber-900 font-semibold">
                    Empresa usuaria / en misión * (Obligatoria por ser EST)
                  </Label>
                  <Select
                    required
                    value={empresaMisionId}
                    onChange={(e) => setEmpresaMisionId(e.target.value)}
                  >
                    <option value="">
                      Selecciona obligatoriamente la empresa usuaria...
                    </option>
                    {empresas
                      .filter((e) => e.id !== empresaUsuariaId)
                      .map((emp) => (
                        <option key={emp.id} value={emp.id}>
                          {emp.razon_social} (NIT {emp.nit})
                          {emp.actividad_economica
                            ? ` · ${emp.actividad_economica}`
                            : " · Sin actividad económica"}
                        </option>
                      ))}
                  </Select>
                </div>
              )}

              {perfilesCargo.length > 0 && (
                <div className="space-y-1.5 md:col-span-3">
                  <Label>
                    Plantilla de Perfil de Cargo (precarga tareas, riesgos GTC
                    45 y EPP)
                  </Label>
                  <Select
                    value={perfilCargoId}
                    onChange={(e) => {
                      const pid = e.target.value;
                      setPerfilCargoId(pid);
                      const found = perfilesCargo.find((p) => p.id === pid);
                      if (found) setCargo(found.cargo);
                    }}
                  >
                    <option value="">
                      Sin plantilla (diligenciar cargo manualmente)...
                    </option>
                    {perfilesCargo.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.cargo} {p.area ? `(${p.area})` : ""} · v{p.version} (
                        {p.riesgos_gtc45?.length ?? 0} riesgos)
                      </option>
                    ))}
                  </Select>
                </div>
              )}

              <div className="space-y-1.5">
                <Label>Cargo a desempeñar / actual</Label>
                <Input
                  required
                  placeholder="Ej. Técnico electricista..."
                  value={cargo}
                  onChange={(e) => setCargo(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label>Modalidad de atención</Label>
                <Select
                  value={modalidad}
                  onChange={(e) =>
                    setModalidad(e.target.value as ModalidadEvaluacion)
                  }
                >
                  <option value="Presencial">Presencial</option>
                  <option value="Virtual">Virtual / Telemedicina</option>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Departamento</Label>
                <Input
                  placeholder="Cundinamarca"
                  value={departamento}
                  onChange={(e) => setDepartamento(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label>Ciudad / Municipio</Label>
                <Input
                  placeholder="Bogotá D.C."
                  value={ciudad}
                  onChange={(e) => setCiudad(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label>EPS</Label>
                <Input
                  placeholder="Sura, Sanitas, Nueva EPS..."
                  value={eps}
                  onChange={(e) => setEps(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label>ARL</Label>
                <Input
                  placeholder="Positiva, Sura, Bolívar..."
                  value={arl}
                  onChange={(e) => setArl(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label>AFP (Fondo de pensiones)</Label>
                <Input
                  placeholder="Porvenir, Protección, Colpensiones..."
                  value={afp}
                  onChange={(e) => setAfp(e.target.value)}
                />
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-end">
            <Button type="submit" size="lg" disabled={saving}>
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <QrCode className="h-4 w-4" />
              )}
              Guardar admisión y generar QR
            </Button>
          </div>
        </form>
      )}

      {/* Modal rápido para crear nueva empresa */}
      {showNewEmpresa && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <Card className="w-full max-w-md shadow-xl">
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <div>
                <CardTitle>Nueva Empresa</CardTitle>
                <CardDescription>
                  Registra una empresa contratante, usuaria o temporal (EST).
                </CardDescription>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setShowNewEmpresa(false)}
              >
                <X className="h-4 w-4" />
              </Button>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCrearEmpresa} className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>NIT</Label>
                    <Input
                      required
                      placeholder="900123456-7"
                      value={newNit}
                      onChange={(e) => setNewNit(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Clase de riesgo ARL</Label>
                    <Select
                      value={newClaseRiesgo}
                      onChange={(e) =>
                        setNewClaseRiesgo(e.target.value as ClaseRiesgoARL)
                      }
                    >
                      {CLASES_RIESGO_ARL.map((cr) => (
                        <option key={cr} value={cr}>
                          Clase {cr}
                        </option>
                      ))}
                    </Select>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label>Razón social</Label>
                  <Input
                    required
                    placeholder="Constructora Ejemplo S.A.S."
                    value={newRazon}
                    onChange={(e) => setNewRazon(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Actividad económica</Label>
                  <Input
                    placeholder="Construcción de obras civiles"
                    value={newActividad}
                    onChange={(e) => setNewActividad(e.target.value)}
                  />
                </div>
                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded border-input accent-primary"
                    checked={newEsTemporal}
                    onChange={(e) => setNewEsTemporal(e.target.checked)}
                  />
                  <span>Es empresa de servicios temporales (EST)</span>
                </label>
                <div className="flex justify-end gap-2 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowNewEmpresa(false)}
                  >
                    Cancelar
                  </Button>
                  <Button type="submit" disabled={savingEmpresa}>
                    {savingEmpresa ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Plus className="h-4 w-4" />
                    )}
                    Guardar empresa
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
