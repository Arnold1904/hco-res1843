"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { getErrorMessage } from "@/lib/utils";
import {
  AREAS_CRITERIOS_EMPRESA,
  CLASES_RIESGO_ARL,
  ENFASIS_OCUPACIONALES,
  EPP_COMUNES,
  JORNADAS_LABORALES,
  RIESGOS_GTC45,
} from "@/lib/hco-mvp-config";
import type {
  ClaseRiesgoARL,
  CriteriosEspecificosEmpresa,
  Empresa,
  PerfilCargo,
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
import {
  Briefcase,
  Building2,
  Edit3,
  Loader2,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";

export default function EmpresasPage() {
  const [loading, setLoading] = useState(true);
  const [empresas, setEmpresas] = useState<Empresa[]>([]);
  const [busqueda, setBusqueda] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Empresa | null>(null);
  const [saving, setSaving] = useState(false);

  const [nit, setNit] = useState("");
  const [razonSocial, setRazonSocial] = useState("");
  const [actividadEconomica, setActividadEconomica] = useState("");
  const [claseRiesgo, setClaseRiesgo] = useState<ClaseRiesgoARL>("I");
  const [ciudad, setCiudad] = useState("");
  const [direccion, setDireccion] = useState("");
  const [telefono, setTelefono] = useState("");
  const [emailContacto, setEmailContacto] = useState("");
  const [esTemporal, setEsTemporal] = useState(false);
  const [criteriosEmpresa, setCriteriosEmpresa] =
    useState<CriteriosEspecificosEmpresa>({});

  // Perfiles de cargo versionados (Hoja PERFIL_CARGO)
  const [perfiles, setPerfiles] = useState<PerfilCargo[]>([]);
  const [perfilesTableMissing, setPerfilesTableMissing] = useState(false);
  const [showPerfilModal, setShowPerfilModal] = useState(false);
  const [savingPerfil, setSavingPerfil] = useState(false);
  const [pEmpresaId, setPEmpresaId] = useState("");
  const [pCargo, setPCargo] = useState("");
  const [pArea, setPArea] = useState("");
  const [pVersion, setPVersion] = useState("1.0");
  const [pJornada, setPJornada] = useState("Diurna");
  const [pHoras, setPHoras] = useState("8");
  const [pTareas, setPTareas] = useState("");
  const [pOrganos, setPOrganos] = useState("");
  const [pRiesgos, setPRiesgos] = useState<string[]>([]);
  const [pEpp, setPEpp] = useState<string[]>([]);
  const [pEnfasis, setPEnfasis] = useState<string[]>([]);

  const loadEmpresas = async () => {
    setLoading(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("empresas")
        .select("*")
        .order("razon_social", { ascending: true });
      if (error) throw error;
      setEmpresas((data as Empresa[]) ?? []);

      const { data: perfData, error: perfErr } = await supabase
        .from("perfiles_cargo")
        .select("*, empresa:empresas(razon_social, nit)")
        .order("cargo", { ascending: true });
      if (perfErr) {
        setPerfilesTableMissing(true);
      } else {
        setPerfilesTableMissing(false);
        setPerfiles((perfData as PerfilCargo[]) ?? []);
      }
    } catch (err) {
      toast.error(getErrorMessage(err, "Error cargando empresas"));
    } finally {
      setLoading(false);
    }
  };

  const toggleArr = (arr: string[], item: string, setter: (v: string[]) => void) =>
    setter(arr.includes(item) ? arr.filter((x) => x !== item) : [...arr, item]);

  const handleSavePerfil = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pEmpresaId || !pCargo.trim()) {
      toast.error("Selecciona empresa y nombre del cargo.");
      return;
    }
    setSavingPerfil(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("perfiles_cargo")
        .insert({
          empresa_id: pEmpresaId,
          cargo: pCargo.trim(),
          area: pArea.trim() || null,
          version: pVersion.trim() || "1.0",
          jornada: pJornada,
          horas_dia: pHoras || "8",
          funciones_tareas: pTareas.trim() || null,
          riesgos_gtc45: pRiesgos,
          epp_requeridos: pEpp,
          enfasis_sugeridos: pEnfasis,
          organos_blanco: pOrganos.trim() || null,
        })
        .select("*, empresa:empresas(razon_social, nit)")
        .single();
      if (error) throw error;
      setPerfiles((prev) => [...prev, data as PerfilCargo]);
      setShowPerfilModal(false);
      setPCargo("");
      setPArea("");
      setPTareas("");
      setPOrganos("");
      setPRiesgos([]);
      setPEpp([]);
      setPEnfasis([]);
      toast.success("Perfil de cargo guardado. Ya se precarga en Admisiones.");
    } catch (err) {
      toast.error(getErrorMessage(err, "Error guardando perfil de cargo"));
    } finally {
      setSavingPerfil(false);
    }
  };

  const handleDeletePerfil = async (id: string) => {
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("perfiles_cargo")
        .delete()
        .eq("id", id);
      if (error) throw error;
      setPerfiles((prev) => prev.filter((p) => p.id !== id));
      toast.success("Perfil eliminado.");
    } catch (err) {
      toast.error(getErrorMessage(err, "Error eliminando perfil"));
    }
  };

  useEffect(() => {
    loadEmpresas();
  }, []);

  const filtradas = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return empresas;
    return empresas.filter(
      (e) =>
        e.razon_social.toLowerCase().includes(q) ||
        e.nit.toLowerCase().includes(q) ||
        (e.actividad_economica ?? "").toLowerCase().includes(q)
    );
  }, [empresas, busqueda]);

  const openNew = () => {
    setEditing(null);
    setNit("");
    setRazonSocial("");
    setActividadEconomica("");
    setClaseRiesgo("I");
    setCiudad("Bogotá D.C.");
    setDireccion("");
    setTelefono("");
    setEmailContacto("");
    setEsTemporal(false);
    setCriteriosEmpresa({});
    setShowModal(true);
  };

  const openEdit = (emp: Empresa) => {
    setEditing(emp);
    setNit(emp.nit);
    setRazonSocial(emp.razon_social);
    setActividadEconomica(emp.actividad_economica ?? "");
    setClaseRiesgo((emp.clase_riesgo as ClaseRiesgoARL) || "I");
    setCiudad(emp.ciudad ?? "");
    setDireccion(emp.direccion ?? "");
    setTelefono(emp.telefono ?? "");
    setEmailContacto(emp.email_contacto ?? "");
    setEsTemporal(emp.es_temporal);
    setCriteriosEmpresa(emp.criterios_empresa ?? {});
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const supabase = createClient();
      const basePayload = {
        nit: nit.trim(),
        razon_social: razonSocial.trim(),
        actividad_economica: actividadEconomica.trim() || null,
        es_temporal: esTemporal,
      };
      const extendedPayload = {
        ...basePayload,
        clase_riesgo: claseRiesgo,
        ciudad: ciudad.trim() || null,
        direccion: direccion.trim() || null,
        telefono: telefono.trim() || null,
        email_contacto: emailContacto.trim() || null,
        criterios_empresa: criteriosEmpresa,
      };

      if (editing) {
        const { data, error } = await supabase
          .from("empresas")
          .update(extendedPayload)
          .eq("id", editing.id)
          .select()
          .single();

        if (error) {
          const { data: fb, error: fbErr } = await supabase
            .from("empresas")
            .update(basePayload)
            .eq("id", editing.id)
            .select()
            .single();
          if (fbErr) throw fbErr;
          setEmpresas((prev) =>
            prev.map((x) => (x.id === editing.id ? (fb as Empresa) : x))
          );
        } else {
          setEmpresas((prev) =>
            prev.map((x) => (x.id === editing.id ? (data as Empresa) : x))
          );
        }
        toast.success("Empresa actualizada correctamente.");
      } else {
        const { data, error } = await supabase
          .from("empresas")
          .insert(extendedPayload)
          .select()
          .single();

        if (error) {
          const { data: fb, error: fbErr } = await supabase
            .from("empresas")
            .insert(basePayload)
            .select()
            .single();
          if (fbErr) throw fbErr;
          setEmpresas((prev) =>
            [...prev, fb as Empresa].sort((a, b) =>
              a.razon_social.localeCompare(b.razon_social)
            )
          );
        } else {
          setEmpresas((prev) =>
            [...prev, data as Empresa].sort((a, b) =>
              a.razon_social.localeCompare(b.razon_social)
            )
          );
        }
        toast.success("Empresa registrada correctamente.");
      }

      setShowModal(false);
    } catch (err) {
      toast.error(getErrorMessage(err, "Error guardando empresa"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Directorio de Empresas y EST
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Gestiona empleadores contratantes, empresas usuarias, clase de
            riesgo ARL y empresas de servicios temporales (EST).
          </p>
        </div>
        <Button onClick={openNew}>
          <Plus className="h-4 w-4" />
          Nueva empresa
        </Button>
      </div>

      <Card>
        <CardContent className="pt-5">
          <div className="relative max-w-md">
            <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-3" />
            <Input
              className="pl-9"
              placeholder="Buscar por NIT, razón social o actividad..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">
            Empresas registradas ({filtradas.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-14 text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin mr-2" />
              Cargando empresas...
            </div>
          ) : filtradas.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground space-y-2">
              <Building2 className="h-10 w-10 mx-auto opacity-30" />
              <p className="text-sm">No hay empresas que coincidan con la búsqueda.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs text-muted-foreground">
                    <th className="py-3 pr-3 font-medium">Razón Social</th>
                    <th className="py-3 pr-3 font-medium">NIT</th>
                    <th className="py-3 pr-3 font-medium">Actividad Económica</th>
                    <th className="py-3 pr-3 font-medium">Riesgo ARL</th>
                    <th className="py-3 pr-3 font-medium">Tipo</th>
                    <th className="py-3 text-right font-medium">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filtradas.map((emp) => (
                    <tr
                      key={emp.id}
                      className="hover:bg-secondary/30 transition-colors"
                    >
                      <td className="py-3 pr-3 font-medium">
                        <div>{emp.razon_social}</div>
                        {(emp.ciudad || emp.telefono) && (
                          <div className="text-xs text-muted-foreground">
                            {[emp.ciudad, emp.telefono]
                              .filter(Boolean)
                              .join(" · ")}
                          </div>
                        )}
                      </td>
                      <td className="py-3 pr-3 font-mono text-xs">{emp.nit}</td>
                      <td className="py-3 pr-3 text-xs">
                        {emp.actividad_economica || "—"}
                      </td>
                      <td className="py-3 pr-3 text-xs">
                        {emp.clase_riesgo ? (
                          <Badge variant="outline">
                            Clase {emp.clase_riesgo}
                          </Badge>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="py-3 pr-3">
                        {emp.es_temporal ? (
                          <Badge variant="warning">EST / Temporal</Badge>
                        ) : (
                          <Badge variant="info">Directa / Usuaria</Badge>
                        )}
                      </td>
                      <td className="py-3 text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openEdit(emp)}
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          Editar
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Sección Perfiles de Cargo Versionados por Empresa (Hoja PERFIL_CARGO) */}
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              <Briefcase className="h-4 w-4 text-primary" />
              Perfiles de Cargo Versionados por Empresa ({perfiles.length})
            </CardTitle>
            <CardDescription>
              Define plantillas con tareas, riesgos GTC 45, EPP y énfasis para
              precargar automáticamente al crear admisiones.
            </CardDescription>
          </div>
          {!perfilesTableMissing && empresas.length > 0 && (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                if (!pEmpresaId && empresas[0]) setPEmpresaId(empresas[0].id);
                setShowPerfilModal(true);
              }}
            >
              <Plus className="h-4 w-4" />
              Nuevo perfil de cargo
            </Button>
          )}
        </CardHeader>
        <CardContent>
          {perfilesTableMissing ? (
            <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg p-3">
              Ejecuta{" "}
              <code className="font-mono font-semibold">
                supabase/migrations/002_res1843_gobernanza.sql
              </code>{" "}
              en Supabase para habilitar plantillas de{" "}
              <code className="font-mono">perfiles_cargo</code>.
            </p>
          ) : perfiles.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">
              Aún no hay perfiles de cargo creados.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {perfiles.map((p) => (
                <div
                  key={p.id}
                  className="rounded-lg border border-border p-3 flex items-start justify-between gap-2 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm">{p.cargo}</span>
                      <Badge variant="outline">v{p.version}</Badge>
                    </div>
                    <p className="text-muted-foreground">
                      {p.empresa?.razon_social} {p.area ? `· ${p.area}` : ""} ·{" "}
                      {p.jornada} ({p.horas_dia}h/d)
                    </p>
                    <p className="text-muted-foreground">
                      Riesgos: {p.riesgos_gtc45?.length ?? 0} · EPP:{" "}
                      {p.epp_requeridos?.length ?? 0} · Énfasis:{" "}
                      {p.enfasis_sugeridos?.join(", ") || "General"}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => handleDeletePerfil(p.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-destructive" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {showPerfilModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto">
          <Card className="w-full max-w-2xl shadow-xl my-8">
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <div>
                <CardTitle>Nuevo Perfil de Cargo Versionado</CardTitle>
                <CardDescription>
                  Matriz de riesgos GTC 45, EPP y énfasis reutilizable en
                  admisiones.
                </CardDescription>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setShowPerfilModal(false)}
              >
                <X className="h-4 w-4" />
              </Button>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSavePerfil} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div className="sm:col-span-2 space-y-1">
                    <Label>Empresa</Label>
                    <Select
                      required
                      value={pEmpresaId}
                      onChange={(e) => setPEmpresaId(e.target.value)}
                    >
                      <option value="">Seleccionar empresa...</option>
                      {empresas.map((emp) => (
                        <option key={emp.id} value={emp.id}>
                          {emp.razon_social}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label>Versión</Label>
                    <Input
                      value={pVersion}
                      onChange={(e) => setPVersion(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Cargo</Label>
                    <Input
                      required
                      placeholder="Auxiliar de bodega"
                      value={pCargo}
                      onChange={(e) => setPCargo(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Área</Label>
                    <Input
                      placeholder="Logística"
                      value={pArea}
                      onChange={(e) => setPArea(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Jornada / Horas</Label>
                    <div className="grid grid-cols-2 gap-1">
                      <Select
                        value={pJornada}
                        onChange={(e) => setPJornada(e.target.value)}
                      >
                        {JORNADAS_LABORALES.map((j) => (
                          <option key={j} value={j}>
                            {j}
                          </option>
                        ))}
                      </Select>
                      <Input
                        type="number"
                        value={pHoras}
                        onChange={(e) => setPHoras(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="sm:col-span-3 space-y-1">
                    <Label>Funciones / tareas críticas</Label>
                    <Textarea
                      rows={2}
                      value={pTareas}
                      onChange={(e) => setPTareas(e.target.value)}
                    />
                  </div>
                  <div className="sm:col-span-3 space-y-1">
                    <Label>Órganos blanco (opcional)</Label>
                    <Input
                      placeholder="Columna lumbar, sistema auditivo, visual..."
                      value={pOrganos}
                      onChange={(e) => setPOrganos(e.target.value)}
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <Label>Riesgos GTC 45 del cargo</Label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 max-h-32 overflow-y-auto border border-border rounded p-2">
                    {RIESGOS_GTC45.map((r) => (
                      <label
                        key={r}
                        className="flex items-center gap-1.5 text-xs cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          className="accent-primary"
                          checked={pRiesgos.includes(r)}
                          onChange={() => toggleArr(pRiesgos, r, setPRiesgos)}
                        />
                        <span>{r}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="space-y-1">
                  <Label>EPP requeridos</Label>
                  <div className="flex flex-wrap gap-1">
                    {EPP_COMUNES.map((epp) => (
                      <button
                        key={epp}
                        type="button"
                        onClick={() => toggleArr(pEpp, epp, setPEpp)}
                        className={`text-[11px] px-2 py-0.5 rounded-full border cursor-pointer ${
                          pEpp.includes(epp)
                            ? "bg-primary text-primary-foreground border-primary"
                            : "bg-white border-border"
                        }`}
                      >
                        {epp}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1">
                  <Label>Énfasis sugeridos</Label>
                  <div className="flex flex-wrap gap-1">
                    {ENFASIS_OCUPACIONALES.map((enf) => (
                      <button
                        key={enf}
                        type="button"
                        onClick={() => toggleArr(pEnfasis, enf, setPEnfasis)}
                        className={`text-[11px] px-2 py-0.5 rounded-full border cursor-pointer ${
                          pEnfasis.includes(enf)
                            ? "bg-primary text-primary-foreground border-primary"
                            : "bg-white border-border"
                        }`}
                      >
                        {enf}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowPerfilModal(false)}
                  >
                    Cancelar
                  </Button>
                  <Button type="submit" disabled={savingPerfil}>
                    {savingPerfil && (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    )}
                    Guardar perfil
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <Card className="w-full max-w-lg shadow-xl">
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <div>
                <CardTitle>
                  {editing ? "Editar Empresa" : "Nueva Empresa"}
                </CardTitle>
                <CardDescription>
                  Datos del empleador o empresa de servicios temporales (EST).
                </CardDescription>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setShowModal(false)}
              >
                <X className="h-4 w-4" />
              </Button>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSave} className="space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label>NIT</Label>
                    <Input
                      required
                      placeholder="900123456-7"
                      value={nit}
                      onChange={(e) => setNit(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Clase de riesgo ARL</Label>
                    <Select
                      value={claseRiesgo}
                      onChange={(e) =>
                        setClaseRiesgo(e.target.value as ClaseRiesgoARL)
                      }
                    >
                      {CLASES_RIESGO_ARL.map((cr) => (
                        <option key={cr} value={cr}>
                          Clase {cr}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <div className="space-y-1 sm:col-span-2">
                    <Label>Razón social</Label>
                    <Input
                      required
                      placeholder="Constructora Ejemplo S.A.S."
                      value={razonSocial}
                      onChange={(e) => setRazonSocial(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1 sm:col-span-2">
                    <Label>Actividad económica</Label>
                    <Input
                      placeholder="Construcción de obras de ingeniería civil"
                      value={actividadEconomica}
                      onChange={(e) => setActividadEconomica(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Ciudad</Label>
                    <Input
                      placeholder="Bogotá D.C."
                      value={ciudad}
                      onChange={(e) => setCiudad(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Teléfono</Label>
                    <Input
                      placeholder="601 300 0000"
                      value={telefono}
                      onChange={(e) => setTelefono(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Dirección</Label>
                    <Input
                      placeholder="Calle 80 # 10-20"
                      value={direccion}
                      onChange={(e) => setDireccion(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Correo contacto SST / RRHH</Label>
                    <Input
                      type="email"
                      placeholder="sst@empresa.com"
                      value={emailContacto}
                      onChange={(e) => setEmailContacto(e.target.value)}
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2 text-sm cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded border-input accent-primary"
                    checked={esTemporal}
                    onChange={(e) => setEsTemporal(e.target.checked)}
                  />
                  <span>Es empresa de servicios temporales (EST)</span>
                </label>

                <div className="space-y-2 border-t border-border pt-2.5">
                  <Label className="text-xs font-semibold">
                    Criterios Específicos de Empresa (Profesiograma por área)
                  </Label>
                  <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                    {AREAS_CRITERIOS_EMPRESA.map((area) => {
                      const cur = (
                        criteriosEmpresa as Record<
                          string,
                          { aplica: boolean; criterio: string } | undefined
                        >
                      )[area.key] ?? { aplica: false, criterio: "" };
                      return (
                        <div
                          key={area.key}
                          className="grid grid-cols-12 gap-1.5 items-center text-xs"
                        >
                          <label className="col-span-5 flex items-center gap-1.5 cursor-pointer">
                            <input
                              type="checkbox"
                              className="accent-primary"
                              checked={cur.aplica}
                              onChange={(e) =>
                                setCriteriosEmpresa({
                                  ...criteriosEmpresa,
                                  [area.key]: {
                                    aplica: e.target.checked,
                                    criterio: cur.criterio,
                                  },
                                })
                              }
                            />
                            <span className="truncate">{area.label}</span>
                          </label>
                          <Input
                            className="col-span-7 h-7 text-xs"
                            disabled={!cur.aplica}
                            placeholder="Criterio / exigencia específica..."
                            value={cur.criterio}
                            onChange={(e) =>
                              setCriteriosEmpresa({
                                ...criteriosEmpresa,
                                [area.key]: {
                                  aplica: true,
                                  criterio: e.target.value,
                                },
                              })
                            }
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowModal(false)}
                  >
                    Cancelar
                  </Button>
                  <Button type="submit" disabled={saving}>
                    {saving && <Loader2 className="h-4 w-4 animate-spin" />}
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
