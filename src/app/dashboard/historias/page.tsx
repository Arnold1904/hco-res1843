"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import { createClient } from "@/lib/supabase/client";
import { getErrorMessage } from "@/lib/utils";
import { TIPO_EVALUACION_LABELS } from "@/lib/hco-mvp-config";
import type { AtencionHCO, EstadoAtencion } from "@/types/hco";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  FileText,
  Loader2,
  Plus,
  QrCode,
  Search,
  X,
} from "lucide-react";
import { toast } from "sonner";

const ESTADO_CONFIG: Record<
  EstadoAtencion,
  { label: string; variant: "warning" | "info" | "success" }
> = {
  pendiente_qr: { label: "Pendiente QR", variant: "warning" },
  en_consulta: { label: "En consulta", variant: "info" },
  firmada: { label: "Firmada", variant: "success" },
};

export default function BandejaHistoriasPage() {
  const [loading, setLoading] = useState(true);
  const [atenciones, setAtenciones] = useState<AtencionHCO[]>([]);
  const [busqueda, setBusqueda] = useState("");
  const [filtroEstado, setFiltroEstado] = useState<"todos" | EstadoAtencion>(
    "todos"
  );
  const [qrModal, setQrModal] = useState<AtencionHCO | null>(null);

  useEffect(() => {
    const loadHistorias = async () => {
      try {
        const supabase = createClient();
        const { data, error } = await supabase
          .from("atenciones_hco")
          .select(
            `
            *,
            paciente:pacientes(*),
            empresa_usuaria:empresas!atenciones_hco_empresa_usuaria_id_fkey(*)
          `
          )
          .order("created_at", { ascending: false });

        if (error) throw error;
        setAtenciones((data as AtencionHCO[]) ?? []);
      } catch (err) {
        toast.error(getErrorMessage(err, "Error cargando historias"));
      } finally {
        setLoading(false);
      }
    };

    loadHistorias();
  }, []);

  const filtradas = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return atenciones.filter((a) => {
      if (filtroEstado !== "todos" && a.estado !== filtroEstado) return false;
      if (!q) return true;
      const nombre = `${a.paciente?.nombres ?? ""} ${a.paciente?.apellidos ?? ""}`.toLowerCase();
      const doc = (a.paciente?.documento ?? "").toLowerCase();
      const empresa = (a.empresa_usuaria?.razon_social ?? "").toLowerCase();
      return nombre.includes(q) || doc.includes(q) || empresa.includes(q);
    });
  }, [atenciones, busqueda, filtroEstado]);

  const qrUrl =
    qrModal && typeof window !== "undefined"
      ? `${window.location.origin}/qr/${qrModal.token_qr}`
      : "";

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Bandeja de Historias Clínicas
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Busca por cédula o nombre, filtra por estado y abre la atención
            médica ocupacional.
          </p>
        </div>
        <Link href="/dashboard/admisiones">
          <Button>
            <Plus className="h-4 w-4" />
            Nueva admisión
          </Button>
        </Link>
      </div>

      {/* Filtros */}
      <Card>
        <CardContent className="pt-5 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-3" />
            <Input
              className="pl-9"
              placeholder="Buscar por cédula, nombre o empresa..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ["todos", "Todas"],
                ["pendiente_qr", "Pendiente QR"],
                ["en_consulta", "En consulta"],
                ["firmada", "Firmadas"],
              ] as const
            ).map(([val, label]) => (
              <Button
                key={val}
                type="button"
                size="sm"
                variant={filtroEstado === val ? "default" : "outline"}
                onClick={() => setFiltroEstado(val)}
              >
                {label}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Tabla */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">
            Atenciones ({filtradas.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-14 text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin mr-2" />
              Cargando atenciones...
            </div>
          ) : filtradas.length === 0 ? (
            <div className="text-center py-14 text-muted-foreground space-y-3">
              <FileText className="h-10 w-10 mx-auto opacity-30" />
              <p className="text-sm">No hay historias que coincidan con el filtro.</p>
              <Link href="/dashboard/admisiones">
                <Button variant="outline" size="sm">
                  Crear primera admisión
                </Button>
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs text-muted-foreground">
                    <th className="py-3 pr-3 font-medium">HCO #</th>
                    <th className="py-3 pr-3 font-medium">Fecha</th>
                    <th className="py-3 pr-3 font-medium">Trabajador</th>
                    <th className="py-3 pr-3 font-medium">Empresa / Cargo</th>
                    <th className="py-3 pr-3 font-medium">Evaluación</th>
                    <th className="py-3 pr-3 font-medium">Estado</th>
                    <th className="py-3 text-right font-medium">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filtradas.map((a) => {
                    const est = ESTADO_CONFIG[a.estado];
                    return (
                      <tr
                        key={a.id}
                        className="hover:bg-secondary/30 transition-colors"
                      >
                        <td className="py-3 pr-3 font-mono text-xs font-semibold">
                          #{a.codigo}
                        </td>
                        <td className="py-3 pr-3 whitespace-nowrap text-xs text-muted-foreground">
                          {a.fecha}
                        </td>
                        <td className="py-3 pr-3">
                          <div className="font-medium">
                            {a.paciente?.nombres} {a.paciente?.apellidos}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {a.paciente?.tipo_doc} {a.paciente?.documento}
                          </div>
                        </td>
                        <td className="py-3 pr-3">
                          <div className="font-medium text-xs">
                            {a.empresa_usuaria?.razon_social}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {a.cargo}
                          </div>
                        </td>
                        <td className="py-3 pr-3 text-xs">
                          {TIPO_EVALUACION_LABELS[a.tipo_evaluacion] ??
                            a.tipo_evaluacion}
                        </td>
                        <td className="py-3 pr-3">
                          <Badge variant={est.variant}>{est.label}</Badge>
                        </td>
                        <td className="py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            {a.estado === "pendiente_qr" && (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => setQrModal(a)}
                              >
                                <QrCode className="h-3.5 w-3.5" />
                                QR
                              </Button>
                            )}
                            <Link href={`/dashboard/historias/${a.id}`}>
                              <Button size="sm">
                                {a.estado === "firmada" ? "Ver / PDF" : "Abrir"}
                              </Button>
                            </Link>
                          </div>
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

      {/* Modal rápido de QR */}
      {qrModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <Card className="w-full max-w-sm shadow-xl">
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <CardTitle className="text-base">
                QR Autorreporte · HCO #{qrModal.codigo}
              </CardTitle>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setQrModal(null)}
              >
                <X className="h-4 w-4" />
              </Button>
            </CardHeader>
            <CardContent className="flex flex-col items-center space-y-3">
              <p className="text-sm text-center font-medium">
                {qrModal.paciente?.nombres} {qrModal.paciente?.apellidos}
              </p>
              <div className="rounded-lg border border-border bg-white p-4">
                <QRCodeSVG value={qrUrl} size={200} level="M" includeMargin />
              </div>
              <p className="text-[11px] font-mono text-muted-foreground break-all text-center">
                {qrUrl}
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  navigator.clipboard.writeText(qrUrl);
                  toast.success("Enlace QR copiado");
                }}
              >
                Copiar enlace
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
