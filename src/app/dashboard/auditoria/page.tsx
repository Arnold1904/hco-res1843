"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { getErrorMessage } from "@/lib/utils";
import type { AuditoriaEvento } from "@/types/hco";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Loader2, Search, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

const ACCION_LABELS: Record<string, string> = {
  creacion_admision: "Creación de admisión",
  envio_autorreporte_qr: "Envío autorreporte QR",
  apertura_historia: "Apertura de historia",
  guardado_borrador: "Guardado de borrador",
  firma_cierre: "Firma y cierre de HC",
  descarga_pdf_certificado: "Descarga PDF Certificado",
  descarga_pdf_hco: "Descarga PDF Historia Clínica",
  descarga_pdf_remision: "Descarga PDF Remisión",
  carga_soporte: "Adjunto de soporte clínico",
  cierre_seguimiento: "Gestión de seguimiento",
};

export default function AuditoriaPage() {
  const [loading, setLoading] = useState(true);
  const [tableMissing, setTableMissing] = useState(false);
  const [eventos, setEventos] = useState<AuditoriaEvento[]>([]);
  const [busqueda, setBusqueda] = useState("");
  const [filtroAccion, setFiltroAccion] = useState("todas");

  useEffect(() => {
    const load = async () => {
      try {
        const supabase = createClient();
        const { data, error } = await supabase
          .from("auditoria_eventos")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(200);

        if (error) {
          setTableMissing(true);
          return;
        }
        setTableMissing(false);
        setEventos((data as AuditoriaEvento[]) ?? []);
      } catch (err) {
        toast.error(getErrorMessage(err, "Error cargando bitácora"));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const filtrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return eventos.filter((ev) => {
      if (filtroAccion !== "todas" && ev.accion !== filtroAccion) return false;
      if (!q) return true;
      return (
        (ev.usuario_email ?? "").toLowerCase().includes(q) ||
        ev.accion.toLowerCase().includes(q) ||
        JSON.stringify(ev.detalle ?? {})
          .toLowerCase()
          .includes(q)
      );
    });
  }, [eventos, busqueda, filtroAccion]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
          <ShieldCheck className="h-6 w-6 text-primary" />
          Bitácora de Auditoría Clínica Inalterable
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Trazabilidad de accesos, firmas, descargas de PDF y cambios conforme a
          la Resolución 1995 de 1999 y Resolución 1843 de 2025 (arts. 30 y 31).
        </p>
      </div>

      {tableMissing ? (
        <Card className="border-amber-200 bg-amber-50/60">
          <CardContent className="p-4 text-xs text-amber-900">
            Ejecuta{" "}
            <code className="font-mono font-semibold">
              supabase/migrations/002_res1843_gobernanza.sql
            </code>{" "}
            en el SQL Editor de Supabase para habilitar la tabla inalterable{" "}
            <code className="font-mono">auditoria_eventos</code>.
          </CardContent>
        </Card>
      ) : (
        <>
          <Card>
            <CardContent className="pt-5 flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-3" />
                <Input
                  className="pl-9"
                  placeholder="Buscar por usuario, código HCO o detalle..."
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                />
              </div>
              <Select
                className="sm:w-64"
                value={filtroAccion}
                onChange={(e) => setFiltroAccion(e.target.value)}
              >
                <option value="todas">Todas las acciones</option>
                {Object.entries(ACCION_LABELS).map(([k, lbl]) => (
                  <option key={k} value={k}>
                    {lbl}
                  </option>
                ))}
              </Select>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">
                Eventos registrados ({filtrados.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex items-center justify-center py-12 text-muted-foreground">
                  <Loader2 className="h-5 w-5 animate-spin mr-2" />
                  Cargando bitácora...
                </div>
              ) : filtrados.length === 0 ? (
                <p className="text-sm text-center text-muted-foreground py-10">
                  No hay eventos de auditoría registrados todavía.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-border text-left text-muted-foreground">
                        <th className="py-2.5 pr-3">Fecha y Hora</th>
                        <th className="py-2.5 pr-3">Acción</th>
                        <th className="py-2.5 pr-3">Usuario</th>
                        <th className="py-2.5 pr-3">Episodio</th>
                        <th className="py-2.5">Detalle</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {filtrados.map((ev) => (
                        <tr key={ev.id} className="hover:bg-secondary/30">
                          <td className="py-2 pr-3 whitespace-nowrap font-mono">
                            {new Date(ev.created_at).toLocaleString("es-CO")}
                          </td>
                          <td className="py-2 pr-3">
                            <Badge variant="outline">
                              {ACCION_LABELS[ev.accion] ?? ev.accion}
                            </Badge>
                          </td>
                          <td className="py-2 pr-3">
                            {ev.usuario_email || "Portal Móvil QR (Trabajador)"}
                          </td>
                          <td className="py-2 pr-3">
                            {ev.atencion_id ? (
                              <Link
                                href={`/dashboard/historias/${ev.atencion_id}`}
                                className="text-primary hover:underline font-mono"
                              >
                                Ver episodio
                              </Link>
                            ) : (
                              "—"
                            )}
                          </td>
                          <td className="py-2 font-mono text-[11px] text-muted-foreground max-w-md truncate">
                            {JSON.stringify(ev.detalle)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
