import React from "react";
import {
  Document,
  Image,
  Page,
  StyleSheet,
  Text,
  View,
} from "@react-pdf/renderer";
import type {
  AtencionHCO,
  DatosAutorreporte,
  DatosClinicos,
} from "@/types/hco";
import {
  TIPO_EVALUACION_LABELS,
  calcularEdad,
} from "@/lib/hco-mvp-config";

const styles = StyleSheet.create({
  page: {
    paddingTop: 26,
    paddingBottom: 32,
    paddingHorizontal: 28,
    fontSize: 8.4,
    fontFamily: "Helvetica",
    color: "#0f172a",
    lineHeight: 1.32,
  },
  headerBox: {
    borderWidth: 1,
    borderColor: "#0f766e",
    marginBottom: 7,
  },
  ipsBanner: {
    backgroundColor: "#f0fdfa",
    paddingVertical: 3.5,
    paddingHorizontal: 10,
    borderBottomWidth: 0.75,
    borderBottomColor: "#0f766e",
    fontSize: 7.8,
    fontFamily: "Helvetica-Bold",
    color: "#115e59",
    textAlign: "center",
  },
  headerTop: {
    backgroundColor: "#0f766e",
    paddingVertical: 7,
    paddingHorizontal: 10,
  },
  headerTitle: {
    fontSize: 12.5,
    fontFamily: "Helvetica-Bold",
    color: "#ffffff",
    textAlign: "center",
    letterSpacing: 0.4,
  },
  headerSub: {
    fontSize: 7.5,
    color: "#ccfbf1",
    textAlign: "center",
    marginTop: 2.5,
  },
  sectionBar: {
    backgroundColor: "#115e59",
    color: "#ffffff",
    fontFamily: "Helvetica-Bold",
    fontSize: 8.2,
    paddingVertical: 3,
    paddingHorizontal: 6,
    marginTop: 7,
  },
  table: {
    borderWidth: 0.75,
    borderColor: "#94a3b8",
    borderTopWidth: 0,
  },
  tr: {
    flexDirection: "row",
    borderBottomWidth: 0.5,
    borderBottomColor: "#cbd5e1",
  },
  trLast: {
    flexDirection: "row",
  },
  labelCell: {
    backgroundColor: "#f1f5f9",
    fontFamily: "Helvetica-Bold",
    fontSize: 7.5,
    paddingVertical: 3.5,
    paddingHorizontal: 5,
    borderRightWidth: 0.5,
    borderRightColor: "#cbd5e1",
    color: "#334155",
  },
  valCell: {
    backgroundColor: "#ffffff",
    fontSize: 8.2,
    paddingVertical: 3.5,
    paddingHorizontal: 5,
    borderRightWidth: 0.5,
    borderRightColor: "#cbd5e1",
    color: "#0f172a",
  },
  valCellNoRight: {
    backgroundColor: "#ffffff",
    fontSize: 8.2,
    paddingVertical: 3.5,
    paddingHorizontal: 5,
    color: "#0f172a",
  },
  conceptoBox: {
    backgroundColor: "#f0fdfa",
    borderWidth: 1,
    borderColor: "#0f766e",
    borderTopWidth: 0,
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  conceptoMain: {
    fontSize: 11.5,
    fontFamily: "Helvetica-Bold",
    color: "#0f766e",
    textAlign: "center",
  },
  conceptoEnfasis: {
    fontSize: 8,
    color: "#115e59",
    textAlign: "center",
    marginTop: 3,
  },
  blockContent: {
    borderWidth: 0.75,
    borderColor: "#94a3b8",
    borderTopWidth: 0,
    padding: 6,
    fontSize: 8.2,
  },
  legalBanner: {
    marginTop: 8,
    backgroundColor: "#f8fafc",
    borderWidth: 0.75,
    borderColor: "#cbd5e1",
    padding: 6,
    fontSize: 7.3,
    color: "#334155",
    textAlign: "justify",
  },
  signatureArea: {
    flexDirection: "row",
    borderWidth: 0.75,
    borderColor: "#94a3b8",
    borderTopWidth: 0,
    padding: 8,
    justifyContent: "space-between",
    alignItems: "flex-end",
  },
  sigCol: {
    width: "48%",
    alignItems: "center",
  },
  signatureImg: {
    width: 135,
    height: 46,
    objectFit: "contain",
    marginBottom: 3,
  },
  sigLine: {
    width: "90%",
    borderTopWidth: 0.8,
    borderTopColor: "#334155",
    paddingTop: 3,
    textAlign: "center",
    fontSize: 7.6,
  },
});

/**
 * Certificado de Evaluación Médica Ocupacional (Resolución 1843 de 2025, art. 19).
 * Alineado 1:1 con la hoja CERTIFICADO de HCO_Res1843_Plantilla.xlsx.
 * NO incluye diagnósticos CIE-10 ni datos clínicos reservados (arts. 30-31).
 */
export function CertificadoAptitudPDF({
  atencion,
  autorreporte,
  clinicos,
}: {
  atencion: AtencionHCO;
  autorreporte?: Partial<DatosAutorreporte>;
  clinicos: DatosClinicos;
}) {
  const edad = calcularEdad(atencion.paciente?.fecha_nacimiento);
  const fechaCompacta = (atencion.fecha || "").replace(/-/g, "");
  const numeroHC = `${atencion.paciente?.tipo_doc || "CC"}-${atencion.paciente?.documento || atencion.codigo}-${fechaCompacta}`;

  const ipsNombre =
    atencion.ips_sede?.razon_social ||
    clinicos.prestador_snapshot?.razon_social;
  const ipsNit =
    atencion.ips_sede?.nit || clinicos.prestador_snapshot?.nit;
  const ipsLicencia =
    atencion.ips_sede?.licencia_sst_ips ||
    clinicos.prestador_snapshot?.licencia_sst_ips;

  const departamento =
    atencion.departamento ||
    atencion.ips_sede?.departamento ||
    clinicos.prestador_snapshot?.departamento ||
    "—";

  const telTrabajador =
    autorreporte?.datos_personales_reportados?.telefono ||
    atencion.paciente?.telefono ||
    "—";

  const firmaTrabajador =
    clinicos.firma_trabajador || autorreporte?.firma_trabajador;

  const enfasisConConcepto = (clinicos.enfasis ?? []).map((enf) => {
    const c = clinicos.concepto_por_enfasis?.[enf];
    return c ? `${enf}: ${c}` : enf;
  });

  return (
    <Document>
      <Page size="LETTER" style={styles.page}>
        {/* ENCABEZADO CON PRESTADOR SST */}
        <View style={styles.headerBox}>
          {ipsNombre && (
            <Text style={styles.ipsBanner}>
              {ipsNombre} {ipsNit ? `· NIT ${ipsNit}` : ""}
              {ipsLicencia ? ` · Lic. SST ${ipsLicencia}` : ""}
            </Text>
          )}
          <View style={styles.headerTop}>
            <Text style={styles.headerTitle}>
              CERTIFICADO DE EVALUACIÓN MÉDICA OCUPACIONAL
            </Text>
            <Text style={styles.headerSub}>
              Concepto médico ocupacional — Resolución 1843 de 2025, art. 19. Este
              documento NO contiene diagnósticos (reserva de la historia clínica,
              arts. 30-31).
            </Text>
          </View>
        </View>

        {/* DATOS DE LA EVALUACIÓN */}
        <Text style={styles.sectionBar}>DATOS DE LA EVALUACIÓN</Text>
        <View style={styles.table}>
          <View style={styles.tr}>
            <Text style={[styles.labelCell, { width: "20%" }]}>
              Tipo de evaluación
            </Text>
            <Text
              style={[
                styles.valCell,
                { width: "33%", fontFamily: "Helvetica-Bold" },
              ]}
            >
              {TIPO_EVALUACION_LABELS[atencion.tipo_evaluacion] ??
                atencion.tipo_evaluacion}
            </Text>
            <Text style={[styles.labelCell, { width: "10%" }]}>Fecha</Text>
            <Text style={[styles.valCell, { width: "14%" }]}>
              {atencion.fecha}
            </Text>
            <Text style={[styles.labelCell, { width: "9%" }]}>N° HC</Text>
            <Text
              style={[styles.valCellNoRight, { width: "14%", fontSize: 7.2 }]}
            >
              {numeroHC}
            </Text>
          </View>
          <View style={styles.trLast}>
            <Text style={[styles.labelCell, { width: "20%" }]}>
              Depto / Ciudad / Modalidad
            </Text>
            <Text style={[styles.valCell, { width: "33%" }]}>
              {departamento} / {atencion.ciudad || "No registrada"} (
              {atencion.modalidad ?? "Presencial"})
            </Text>
            <Text style={[styles.labelCell, { width: "10%" }]}>Énfasis</Text>
            <Text style={[styles.valCellNoRight, { width: "37%" }]}>
              {clinicos.enfasis?.length
                ? clinicos.enfasis.join(", ")
                : "Evaluación ocupacional general"}
            </Text>
          </View>
        </View>

        {/* DATOS DEL EMPLEADOR */}
        <Text style={styles.sectionBar}>DATOS DEL EMPLEADOR</Text>
        <View style={styles.table}>
          <View style={styles.tr}>
            <Text style={[styles.labelCell, { width: "20%" }]}>Empresa</Text>
            <Text
              style={[
                styles.valCell,
                { width: "45%", fontFamily: "Helvetica-Bold" },
              ]}
            >
              {atencion.empresa_usuaria?.razon_social || "—"}
            </Text>
            <Text style={[styles.labelCell, { width: "12%" }]}>NIT</Text>
            <Text style={[styles.valCellNoRight, { width: "23%" }]}>
              {atencion.empresa_usuaria?.nit || "—"}
            </Text>
          </View>
          <View style={styles.tr}>
            <Text style={[styles.labelCell, { width: "20%" }]}>
              Actividad económica
            </Text>
            <Text style={[styles.valCell, { width: "45%" }]}>
              {atencion.empresa_usuaria?.actividad_economica || "No registrada"}
            </Text>
            <Text style={[styles.labelCell, { width: "18%" }]}>
              Clase de riesgo
            </Text>
            <Text style={[styles.valCellNoRight, { width: "17%" }]}>
              {atencion.empresa_usuaria?.clase_riesgo
                ? `Clase ${atencion.empresa_usuaria.clase_riesgo}`
                : "—"}
            </Text>
          </View>
          <View style={styles.trLast}>
            <Text style={[styles.labelCell, { width: "20%" }]}>
              Empresa usuaria (EST)
            </Text>
            <Text style={[styles.valCell, { width: "45%" }]}>
              {atencion.empresa_mision?.razon_social || "NO APLICA"}
            </Text>
            <Text style={[styles.labelCell, { width: "12%" }]}>NIT usuaria</Text>
            <Text style={[styles.valCellNoRight, { width: "23%" }]}>
              {atencion.empresa_mision?.nit || "NO APLICA"}
            </Text>
          </View>
        </View>

        {/* DATOS DEL TRABAJADOR */}
        <Text style={styles.sectionBar}>DATOS DEL TRABAJADOR</Text>
        <View style={styles.table}>
          <View style={styles.tr}>
            <Text style={[styles.labelCell, { width: "16%" }]}>Nombre</Text>
            <Text
              style={[
                styles.valCell,
                { width: "44%", fontFamily: "Helvetica-Bold" },
              ]}
            >
              {atencion.paciente?.nombres} {atencion.paciente?.apellidos}
            </Text>
            <Text style={[styles.labelCell, { width: "16%" }]}>Documento</Text>
            <Text
              style={[
                styles.valCellNoRight,
                { width: "24%", fontFamily: "Helvetica-Bold" },
              ]}
            >
              {atencion.paciente?.tipo_doc} {atencion.paciente?.documento}
            </Text>
          </View>
          <View style={styles.tr}>
            <Text style={[styles.labelCell, { width: "16%" }]}>Sexo / Edad</Text>
            <Text style={[styles.valCell, { width: "24%" }]}>
              {atencion.paciente?.sexo === "F" ? "Femenino" : "Masculino"} ·{" "}
              {edad !== null ? `${edad} años` : "—"}
            </Text>
            <Text style={[styles.labelCell, { width: "14%" }]}>Cargo</Text>
            <Text
              style={[
                styles.valCellNoRight,
                { width: "46%", fontFamily: "Helvetica-Bold" },
              ]}
            >
              {atencion.cargo}
            </Text>
          </View>
          <View style={styles.tr}>
            <Text style={[styles.labelCell, { width: "16%" }]}>Escolaridad</Text>
            <Text style={[styles.valCell, { width: "24%" }]}>
              {atencion.paciente?.escolaridad || "—"}
            </Text>
            <Text style={[styles.labelCell, { width: "16%" }]}>Estado civil</Text>
            <Text style={[styles.valCell, { width: "20%" }]}>
              {atencion.paciente?.estado_civil || "—"}
            </Text>
            <Text style={[styles.labelCell, { width: "10%" }]}>Teléfono</Text>
            <Text style={[styles.valCellNoRight, { width: "14%" }]}>
              {telTrabajador}
            </Text>
          </View>
          <View style={styles.trLast}>
            <Text style={[styles.labelCell, { width: "12%" }]}>EPS</Text>
            <Text style={[styles.valCell, { width: "22%" }]}>
              {atencion.eps || "—"}
            </Text>
            <Text style={[styles.labelCell, { width: "12%" }]}>AFP</Text>
            <Text style={[styles.valCell, { width: "21%" }]}>
              {atencion.afp || "—"}
            </Text>
            <Text style={[styles.labelCell, { width: "12%" }]}>ARL</Text>
            <Text style={[styles.valCellNoRight, { width: "21%" }]}>
              {atencion.arl || "—"}
            </Text>
          </View>
        </View>

        {/* CONCEPTO */}
        <Text style={styles.sectionBar}>CONCEPTO MÉDICO OCUPACIONAL</Text>
        <View style={styles.conceptoBox}>
          <Text style={styles.conceptoMain}>
            {clinicos.concepto_aptitud || "No especificado"}
          </Text>
          {enfasisConConcepto.length > 0 && (
            <Text style={styles.conceptoEnfasis}>
              Concepto por énfasis: {enfasisConConcepto.join(" · ")}
            </Text>
          )}
        </View>

        {/* RECOMENDACIONES PARA LA LABOR */}
        <Text style={styles.sectionBar}>RECOMENDACIONES PARA LA LABOR</Text>
        <View style={styles.blockContent}>
          <Text>{clinicos.recomendaciones || "Ninguna."}</Text>
        </View>

        {/* RESTRICCIONES, TEMPORALIDAD Y SEGUIMIENTO */}
        <Text style={styles.sectionBar}>
          RESTRICCIONES, TEMPORALIDAD Y VIGILANCIA EPIDEMIOLÓGICA
        </Text>
        <View style={styles.table}>
          <View style={styles.tr}>
            <Text style={[styles.valCellNoRight, { width: "100%" }]}>
              {clinicos.restricciones || "Sin restricciones."}
            </Text>
          </View>
          <View style={styles.tr}>
            <Text style={[styles.labelCell, { width: "18%" }]}>
              Temporalidad
            </Text>
            <Text style={[styles.valCell, { width: "32%" }]}>
              {clinicos.temporalidad_restricciones || "NO APLICA"}
            </Text>
            <Text style={[styles.labelCell, { width: "22%" }]}>
              Fecha de revaloración
            </Text>
            <Text style={[styles.valCellNoRight, { width: "28%" }]}>
              {clinicos.fecha_revaloracion || "NO APLICA"}
            </Text>
          </View>
          <View style={styles.tr}>
            <Text style={[styles.labelCell, { width: "22%" }]}>
              ¿Requiere seguimiento?
            </Text>
            <Text style={[styles.valCell, { width: "14%" }]}>
              {clinicos.requiere_seguimiento || "No"}
            </Text>
            <Text style={[styles.labelCell, { width: "14%" }]}>Detalle</Text>
            <Text style={[styles.valCellNoRight, { width: "50%" }]}>
              {clinicos.requiere_seguimiento === "Sí"
                ? clinicos.detalle_seguimiento || "Seguimiento ocupacional"
                : "NO APLICA"}
            </Text>
          </View>
          <View style={styles.trLast}>
            <Text style={[styles.labelCell, { width: "26%" }]}>
              Vigilancia epidemiológica (SVE)
            </Text>
            <Text style={[styles.valCellNoRight, { width: "74%" }]}>
              {clinicos.sve?.length ? clinicos.sve.join(" · ") : "NO APLICA"}
            </Text>
          </View>
        </View>

        {/* NOTA LEGAL EXACTA DEL EXCEL */}
        <View style={styles.legalBanner}>
          <Text>
            El empleador debe comunicar por escrito este concepto al trabajador y
            adaptar las condiciones de trabajo según las recomendaciones dentro de
            los 20 días hábiles siguientes (Resolución 1843 de 2025, art. 5). No
            se practicó prueba de embarazo como requisito laboral (arts. 21-22).
          </Text>
        </View>

        {/* FIRMAS */}
        <Text style={styles.sectionBar}>FIRMAS</Text>
        <View style={styles.signatureArea} wrap={false}>
          <View style={styles.sigCol}>
            {atencion.medico?.firma_url ? (
              <Image
                src={atencion.medico.firma_url}
                style={styles.signatureImg}
              />
            ) : (
              <View style={{ height: 46 }} />
            )}
            <View style={styles.sigLine}>
              <Text style={{ fontFamily: "Helvetica-Bold" }}>
                {atencion.medico?.nombre_completo || "Médico Evaluador SST"}
              </Text>
              <Text>
                CC: {atencion.medico?.documento || "—"} · RM:{" "}
                {atencion.medico?.registro_medico || "—"}
              </Text>
              <Text>Licencia SST: {atencion.medico?.licencia_sst || "—"}</Text>
            </View>
          </View>

          <View style={styles.sigCol}>
            {firmaTrabajador ? (
              <Image src={firmaTrabajador} style={styles.signatureImg} />
            ) : (
              <View style={{ height: 46 }} />
            )}
            <View style={styles.sigLine}>
              <Text style={{ fontFamily: "Helvetica-Bold" }}>
                Firma del trabajador (recibí copia)
              </Text>
              <Text>
                {atencion.paciente?.nombres} {atencion.paciente?.apellidos}
              </Text>
              <Text>
                {atencion.paciente?.tipo_doc} {atencion.paciente?.documento}
              </Text>
            </View>
          </View>
        </View>
        {/* SELLO DE TIEMPO Y TRAZABILIDAD (CONCEPTO_EMPRESA fila 14) */}
        <View
          style={{
            marginTop: 8,
            flexDirection: "row",
            justifyContent: "space-between",
            fontSize: 6.8,
            color: "#64748b",
            borderTopWidth: 0.5,
            borderTopColor: "#cbd5e1",
            paddingTop: 4,
          }}
        >
          <Text>
            Trazabilidad: Episodio #{atencion.codigo} · N° HC {numeroHC} ·
            Versión 1.0
          </Text>
          <Text>
            Emisión:{" "}
            {atencion.firmada_at
              ? new Date(atencion.firmada_at).toLocaleString("es-CO")
              : atencion.fecha}
          </Text>
        </View>
      </Page>
    </Document>
  );
}
