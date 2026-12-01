"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { getErrorMessage } from "@/lib/utils";
import { registrarEventoAuditoria } from "@/lib/auditoria";
import type { SeguimientoHCO } from "@/types/hco";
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
  CalendarClock,
  CheckCircle2,
  Loader2,
  Search,
  X,
} from "lucide-react";
import { toast } from "sonner";

export default function SeguimientosPage() {
  const [loading, setLoading] = useState(true);
  const [tableMissing, setTableMissing] = useState(false);
  const [items, setItems] = useState<SeguimientoHCO[]>([]);
  const [busqueda, setBusqueda] = useState("");
  const [filtroEstado, setFiltroEstado] = useState<
    "todos" | "Pendiente" | "En curso" | "Cerrado" | "vencidos"
  >("todos");

  const [selected, setSelected] = useState<SeguimientoHCO | null>(null);
  const [nuevoEstado, setNuevoEstado] = useState<
    "Pendiente" | "En curso" | "Cerrado"
  >("En curso");
  const [evidencia, setEvidencia] = useState("");
  const [saving, setSaving] = useState(false);

  const loadSeguimientos = async () => {
    setLoading(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("seguimientos_hco")
        .select(
          `
          *,
          paciente:pacientes(nombres, apellidos, tipo_doc, documento),
          empresa:empresas(razon_social),
          atencion:atenciones_hco(codigo, cargo, fecha)
        `
        )
        .order("created_at", { ascending: false });

      if (error) {
        setTableMissing(true);
        return;
      }
      setTableMissing(false);
      setItems((data as SeguimientoHCO[]) ?? []);
    } catch (err) {
      toast.error(getErrorMessage(err, "Error cargando seguimientos"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSeguimientos();
  }, []);

  const todayIso = new Date().toISOString().slice(0, 10);

  const filtrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return items.filter((s) => {
      const isVencido =
        s.estado !== "Cerrado" &&
        Boolean(s.fecha_objetivo && s.fecha_objetivo < todayIso);

      if (filtroEstado === "vencidos" && !isVencido) return false;
      if (
        filtroEstado !== "todos" &&
        filtroEstado !== "vencidos" &&
        s.estado !== filtroEstado
      ) {
        return false;
      }
      if (!q) return true;
      const pac = `${s.paciente?.nombres ?? ""} ${s.paciente?.apellidos ?? ""}`.toLowerCase();
      const doc = (s.paciente?.documento ?? "").toLowerCase();
      const emp = (s.empresa?.razon_social ?? "").toLowerCase();
      return (
        pac.includes(q) ||
        doc.includes(q) ||
        emp.includes(q) ||
        s.descripcion.toLowerCase().includes(q)
      );
    });
  }, [items, busqueda, filtroEstado, todayIso]);

  const openManage = (item: SeguimientoHCO) => {
    setSelected(item);
    setNuevoEstado(item.estado);
    setEvidencia(item.evidencia_cierre ?? "");
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("seguimientos_hco")
        .update({
          estado: nuevoEstado,
          evidencia_cierre: evidencia.trim() || null,
          cerrado_at:
            nuevoEstado === "Cerrado" ? new Date().toISOString() : null,
        })
        .eq("id", selected.id)
        .select(
          `
          *,
          paciente:pacientes(nombres, apellidos, tipo_doc, documento),
          empresa:empresas(razon_social),
          atencion:atenciones_hco(codigo, cargo, fecha)
        `
        )
        .single();

      if (error) throw error;
      setItems((prev) =>
        prev.map((x) => (x.id === selected.id ? (data as SeguimientoHCO) : x))
      );
      await registrarEventoAuditoria({
        atencionId: selected.atencion_id,
        accion: "cierre_seguimiento",
        detalle: {
          seguimiento_id: selected.id,
          tipo: selected.tipo,
          estado: nuevoEstado,
        },
      });
      toast.success("Seguimiento actualizado correctamente.");
      setSelected(null);
    } catch (err) {
      toast.error(getErrorMessage(err, "Error actualizando seguimiento"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Seguimiento de Restricciones, Remisiones y Controles
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Control operativo de recomendaciones, restricciones temporales y
          remisiones generadas al firmar historias clínicas (Hoja SEGUIMIENTO).
        </p>
      </div>

      {tableMissing ? (
        <Card className="border-amber-200 bg-amber-50/60">
          <CardContent className="p-4 text-xs text-amber-900">
            Ejecuta{" "}
            <code className="font-mono font-semibold">
              supabase/migrations/002_res1843_gobernanza.sql
            </code>{" "}
            en el SQL Editor de Supabase para habilitar la tabla{" "}
            <code className="font-mono">seguimientos_hco</code>.
          </CardContent>
        </Card>
      ) : (
        <>
          <Card>
            <CardContent className="pt-5 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
              <div className="relative flex-1 max-w-md">
                <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-3" />
                <Input
                  className="pl-9"
                  placeholder="Buscar por trabajador, cédula, empresa o descripción..."
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ["todos", "Todos"],
                    ["Pendiente", "Pendientes"],
                    ["En curso", "En curso"],
                    ["vencidos", "Vencidos"],
                    ["Cerrado", "Cerrados"],
                  ] as const
                ).map(([val, lbl]) => (
                  <Button
                    key={val}
                    size="sm"
                    variant={filtroEstado === val ? "default" : "outline"}
                    onClick={() => setFiltroEstado(val)}
                  >
                    {lbl}
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">
                Casos en seguimiento ({filtrados.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex items-center justify-center py-12 text-muted-foreground">
                  <Loader2 className="h-5 w-5 animate-spin mr-2" />
                  Cargando seguimientos...
                </div>
              ) : filtrados.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground space-y-2">
                  <CalendarClock className="h-10 w-10 mx-auto opacity-30" />
                  <p className="text-sm">
                    No hay seguimientos pendientes en este filtro.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border text-left text-xs text-muted-foreground">
                        <th className="py-2.5 pr-3">Episodio</th>
                        <th className="py-2.5 pr-3">Trabajador / Empresa</th>
                        <th className="py-2.5 pr-3">Tipo y Detalle</th>
                        <th className="py-2.5 pr-3">Responsable</th>
                        <th className="py-2.5 pr-3">Fecha objetivo</th>
                        <th className="py-2.5 pr-3">Estado</th>
                        <th className="py-2.5 text-right">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border text-xs">
                      {filtrados.map((s) => {
                        const vencido =
                          s.estado !== "Cerrado" &&
                          Boolean(
                            s.fecha_objetivo && s.fecha_objetivo < todayIso
                          );
                        return (
                          <tr key={s.id} className="hover:bg-secondary/30">
                            <td className="py-2.5 pr-3 font-mono font-semibold">
                              <Link
                                href={`/dashboard/historias/${s.atencion_id}`}
                                className="text-primary hover:underline"
                              >
                                #{s.atencion?.codigo ?? "—"}
                              </Link>
                            </td>
                            <td className="py-2.5 pr-3">
                              <div className="font-medium">
                                {s.paciente?.nombres} {s.paciente?.apellidos}
                              </div>
                              <div className="text-muted-foreground">
                                {s.empresa?.razon_social}
                              </div>
                            </td>
                            <td className="py-2.5 pr-3 max-w-xs">
                              <Badge variant="outline" className="mb-1 text-[10px]">
                                {s.tipo}
                              </Badge>
                              <p className="line-clamp-2">{s.descripcion}</p>
                            </td>
                            <td className="py-2.5 pr-3">{s.responsable}</td>
                            <td className="py-2.5 pr-3 whitespace-nowrap">
                              {s.fecha_objetivo || "Sin fecha"}
                              {vencido && (
                                <Badge
                                  variant="warning"
                                  className="ml-1.5 text-[10px]"
                                >
                                  Vencido
                                </Badge>
                              )}
                            </td>
                            <td className="py-2.5 pr-3">
                              <Badge
                                variant={
                                  s.estado === "Cerrado"
                                    ? "success"
                                    : s.estado === "En curso"
                                      ? "info"
                                      : "warning"
                                }
                              >
                                {s.estado}
                              </Badge>
                            </td>
                            <td className="py-2.5 text-right">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => openManage(s)}
                              >
                                Gestionar
                              </Button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <Card className="w-full max-w-md shadow-xl">
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <div>
                <CardTitle className="text-base">
                  Gestionar Seguimiento ({selected.tipo})
                </CardTitle>
                <CardDescription>
                  {selected.paciente?.nombres} {selected.paciente?.apellidos}
                </CardDescription>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setSelected(null)}
              >
                <X className="h-4 w-4" />
              </Button>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleUpdate} className="space-y-3.5">
                <div className="rounded bg-secondary/40 p-2.5 text-xs">
                  {selected.descripcion}
                </div>
                <div className="space-y-1">
                  <Label>Estado del seguimiento</Label>
                  <Select
                    value={nuevoEstado}
                    onChange={(e) =>
                      setNuevoEstado(
                        e.target.value as "Pendiente" | "En curso" | "Cerrado"
                      )
                    }
                  >
                    <option value="Pendiente">Pendiente</option>
                    <option value="En curso">En curso</option>
                    <option value="Cerrado">Cerrado</option>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label>Evidencia / notas de cierre</Label>
                  <Textarea
                    rows={3}
                    placeholder="Ej. Trabajador entregó fórmula óptica / control por especialista satisfactorio..."
                    value={evidencia}
                    onChange={(e) => setEvidencia(e.target.value)}
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setSelected(null)}
                  >
                    Cancelar
                  </Button>
                  <Button type="submit" disabled={saving}>
                    {saving ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="h-4 w-4" />
                    )}
                    Guardar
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
