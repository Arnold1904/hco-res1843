"use client";

import { useState } from "react";
import { pdf } from "@react-pdf/renderer";
import { CertificadoAptitudPDF } from "@/components/pdf/CertificadoAptitudPDF";
import { HistoriaClinicaPDF } from "@/components/pdf/HistoriaClinicaPDF";
import { RemisionPDF } from "@/components/pdf/RemisionPDF";
import { registrarEventoAuditoria } from "@/lib/auditoria";
import type {
  AtencionHCO,
  DatosAutorreporte,
  DatosClinicos,
  NotaEvolucionHCO,
} from "@/types/hco";
import { Button } from "@/components/ui/button";
import {
  ClipboardList,
  Download,
  FileCheck2,
  FileOutput,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";

export function DownloadPdfButtons({
  atencion,
  autorreporte,
  clinicos,
  notasEvolucion = [],
}: {
  atencion: AtencionHCO;
  autorreporte: DatosAutorreporte;
  clinicos: DatosClinicos;
  notasEvolucion?: NotaEvolucionHCO[];
}) {
  const [downloading, setDownloading] = useState<
    "certificado" | "hco" | "remision" | "orden" | null
  >(null);

  const docNumber = atencion.paciente?.documento || String(atencion.codigo);

  const triggerDownload = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleDownloadCertificado = async () => {
    setDownloading("certificado");
    try {
      const blob = await pdf(
        <CertificadoAptitudPDF
          atencion={atencion}
          autorreporte={autorreporte}
          clinicos={clinicos}
        />
      ).toBlob();
      triggerDownload(
        blob,
        `Certificado_Aptitud_${docNumber}_HCO${atencion.codigo}.pdf`
      );
      await registrarEventoAuditoria({
        atencionId: atencion.id,
        accion: "descarga_pdf_certificado",
        detalle: { codigo: atencion.codigo },
      });
      toast.success("Certificado de Aptitud descargado (para empleador).");
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Error generando PDF del certificado";
      toast.error(msg);
    } finally {
      setDownloading(null);
    }
  };

  const handleDownloadHistoria = async () => {
    setDownloading("hco");
    try {
      const blob = await pdf(
        <HistoriaClinicaPDF
          atencion={atencion}
          autorreporte={autorreporte}
          clinicos={clinicos}
          notasEvolucion={notasEvolucion}
        />
      ).toBlob();
      triggerDownload(
        blob,
        `Historia_Clinica_Ocupacional_${docNumber}_HCO${atencion.codigo}.pdf`
      );
      await registrarEventoAuditoria({
        atencionId: atencion.id,
        accion: "descarga_pdf_hco",
        detalle: { codigo: atencion.codigo },
      });
      toast.success("Historia Clínica Ocupacional descargada.");
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Error generando PDF de la historia";
      toast.error(msg);
    } finally {
      setDownloading(null);
    }
  };

  const handleDownloadRemision = async () => {
    setDownloading("remision");
    try {
      const blob = await pdf(
        <RemisionPDF
          atencion={atencion}
          autorreporte={autorreporte}
          clinicos={clinicos}
          modo="remision"
          notasEvolucion={notasEvolucion}
        />
      ).toBlob();
      triggerDownload(
        blob,
        `Orden_Remision_${docNumber}_HCO${atencion.codigo}.pdf`
      );
      await registrarEventoAuditoria({
        atencionId: atencion.id,
        accion: "descarga_pdf_remision",
        detalle: { codigo: atencion.codigo },
      });
      toast.success("Orden de Remisión descargada (para el trabajador).");
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Error generando PDF de remisión";
      toast.error(msg);
    } finally {
      setDownloading(null);
    }
  };

  const handleDownloadOrdenMedica = async () => {
    setDownloading("orden");
    try {
      const blob = await pdf(
        <RemisionPDF
          atencion={atencion}
          autorreporte={autorreporte}
          clinicos={clinicos}
          modo="orden"
          notasEvolucion={notasEvolucion}
        />
      ).toBlob();
      triggerDownload(
        blob,
        `Orden_Medica_${docNumber}_HCO${atencion.codigo}.pdf`
      );
      await registrarEventoAuditoria({
        atencionId: atencion.id,
        accion: "descarga_pdf_orden_medica",
        detalle: { codigo: atencion.codigo },
      });
      toast.success("Orden Médica descargada.");
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Error generando PDF de orden médica";
      toast.error(msg);
    } finally {
      setDownloading(null);
    }
  };

  return (
    <div className="flex flex-wrap gap-2">
      <Button
        type="button"
        onClick={handleDownloadCertificado}
        disabled={downloading !== null}
      >
        {downloading === "certificado" ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <FileCheck2 className="h-4 w-4" />
        )}
        Certificado de Aptitud (Empleador)
      </Button>

      <Button
        type="button"
        variant="secondary"
        onClick={handleDownloadHistoria}
        disabled={downloading !== null}
      >
        {downloading === "hco" ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Download className="h-4 w-4" />
        )}
        Historia Clínica Ocupacional
      </Button>

      <Button
        type="button"
        variant="outline"
        onClick={handleDownloadRemision}
        disabled={downloading !== null}
      >
        {downloading === "remision" ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <FileOutput className="h-4 w-4" />
        )}
        Remisión (Trabajador)
      </Button>

      <Button
        type="button"
        variant="outline"
        onClick={handleDownloadOrdenMedica}
        disabled={downloading !== null}
      >
        {downloading === "orden" ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <ClipboardList className="h-4 w-4" />
        )}
        Orden Médica
      </Button>
    </div>
  );
}
