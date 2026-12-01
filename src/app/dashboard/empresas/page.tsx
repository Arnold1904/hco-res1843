"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { getErrorMessage } from "@/lib/utils";
import { CLASES_RIESGO_ARL } from "@/lib/hco-mvp-config";
import type { ClaseRiesgoARL, Empresa } from "@/types/hco";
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
  Edit3,
  Loader2,
  Plus,
  Search,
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
    } catch (err) {
      toast.error(getErrorMessage(err, "Error cargando empresas"));
    } finally {
      setLoading(false);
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
