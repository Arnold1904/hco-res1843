import { createClient } from "@/lib/supabase/client";

export type AccionAuditoria =
  | "creacion_admision"
  | "envio_autorreporte_qr"
  | "apertura_historia"
  | "guardado_borrador"
  | "firma_cierre"
  | "descarga_pdf_certificado"
  | "descarga_pdf_hco"
  | "descarga_pdf_remision"
  | "descarga_pdf_orden_medica"
  | "nota_evolucion_agregada"
  | "carga_soporte"
  | "cierre_seguimiento";

/**
 * Registra un evento inalterable en public.auditoria_eventos (Res. 1995/1999 y Res. 1843 art. 30).
 * Falla silenciosamente si la migración 002 aún no se ha aplicado para no interrumpir la consulta.
 */
export async function registrarEventoAuditoria(params: {
  atencionId?: string | null;
  accion: AccionAuditoria;
  detalle?: Record<string, unknown>;
}): Promise<void> {
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    await supabase.from("auditoria_eventos").insert({
      atencion_id: params.atencionId ?? null,
      usuario_id: user?.id ?? null,
      usuario_email: user?.email ?? null,
      accion: params.accion,
      detalle: params.detalle ?? {},
    });
  } catch {
    // No bloquear flujo clínico si la tabla aún no fue migrada
  }
}
