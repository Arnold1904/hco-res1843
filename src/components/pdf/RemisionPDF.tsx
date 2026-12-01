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
  NotaEvolucionHCO,
} from "@/types/hco";
import { calcularEdad } from "@/lib/hco-mvp-config";

const styles = StyleSheet.create({
  page: {
    paddingTop: 30,
    paddingBottom: 38,
    paddingHorizontal: 32,
    fontSize: 9,
    fontFamily: "Helvetica",
    color: "#0f172a",
    lineHeight: 1.38,
  },
  headerBox: {
    borderWidth: 1,
    borderColor: "#0f766e",
    marginBottom: 10,
  },
  ipsBanner: {
    backgroundColor: "#f0fdfa",
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderBottomWidth: 0.75,
    borderBottomColor: "#0f766e",
    fontSize: 8,
    fontFamily: "Helvetica-Bold",
    color: "#115e59",
    textAlign: "center",
  },
  headerTop: {
    backgroundColor: "#0f766e",
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  headerTitle: {
    fontSize: 13,
    fontFamily: "Helvetica-Bold",
    color: "#ffffff",
    textAlign: "center",
    letterSpacing: 0.4,
  },
  headerSub: {
    fontSize: 7.8,
    color: "#ccfbf1",
    textAlign: "center",
    marginTop: 3,
  },
  sectionBar: {
    backgroundColor: "#115e59",
    color: "#ffffff",
    fontFamily: "Helvetica-Bold",
    fontSize: 8.5,
    paddingVertical: 3.5,
    paddingHorizontal: 7,
    marginTop: 10,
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
  th: {
    backgroundColor: "#e2e8f0",
    fontFamily: "Helvetica-Bold",
    fontSize: 7.8,
    paddingVertical: 4,
    paddingHorizontal: 5,
    borderRightWidth: 0.5,
    borderRightColor: "#94a3b8",
    color: "#1e293b",
  },
  labelCell: {
    backgroundColor: "#f1f5f9",
    fontFamily: "Helvetica-Bold",
    fontSize: 7.8,
    paddingVertical: 4,
    paddingHorizontal: 5,
    borderRightWidth: 0.5,
    borderRightColor: "#cbd5e1",
    color: "#334155",
  },
  valCell: {
    backgroundColor: "#ffffff",
    fontSize: 8.5,
    paddingVertical: 4,
    paddingHorizontal: 5,
    borderRightWidth: 0.5,
    borderRightColor: "#cbd5e1",
    color: "#0f172a",
  },
  valCellNoRight: {
    backgroundColor: "#ffffff",
    fontSize: 8.5,
    paddingVertical: 4,
    paddingHorizontal: 5,
    color: "#0f172a",
  },
  highlightBox: {
    backgroundColor: "#f0fdfa",
    borderWidth: 0.85,
    borderColor: "#0f766e",
    borderTopWidth: 0,
    padding: 8,
    fontSize: 9.5,
    fontFamily: "Helvetica-Bold",
    color: "#0f766e",
  },
  blockContent: {
    borderWidth: 0.75,
    borderColor: "#94a3b8",
    borderTopWidth: 0,
    padding: 8,
    fontSize: 8.6,
  },
  legalBanner: {
    marginTop: 12,
    backgroundColor: "#f8fafc",
    borderWidth: 0.75,
    borderColor: "#cbd5e1",
    padding: 7,
    fontSize: 7.5,
    color: "#334155",
    textAlign: "justify",
  },
  signatureArea: {
    flexDirection: "row",
    borderWidth: 0.75,
    borderColor: "#94a3b8",
    borderTopWidth: 0,
    padding: 12,
    justifyContent: "space-between",
    alignItems: "flex-end",
  },
  sigCol: {
    width: "48%",
    alignItems: "center",
  },
  signatureImg: {
    width: 140,
    height: 50,
    objectFit: "contain",
    marginBottom: 4,
  },
  sigLine: {
    width: "90%",
    borderTopWidth: 0.8,
    borderTopColor: "#334155",
    paddingTop: 4,
    textAlign: "center",
    fontSize: 8,
  },
});

/**
 * Orden de Remisión / Valoración Médica para el Trabajador
 * Alineada con la hoja REMISION de HCO_Res1843_Plantilla.xlsx.
 * Documento confidencial exclusivo para entregar al trabajador (NO al empleador).
 */
export function RemisionPDF({
  atencion,
  autorreporte,
  clinicos,
  modo = "remision",
  notasEvolucion = [],
}: {
  atencion: AtencionHCO;
  autorreporte: DatosAutorreporte;
  clinicos: DatosClinicos;
  modo?: "remision" | "orden";
  notasEvolucion?: NotaEvolucionHCO[];
}) {
  const esOrdenMedica = modo === "orden";
  const ordenesNotas = notasEvolucion.filter((n) => n.tipo === "Orden médica");
  const edad = calcularEdad(atencion.paciente?.fecha_nacimiento);
  const ipsNombre =
    atencion.ips_sede?.razon_social ||
    clinicos.prestador_snapshot?.razon_social;
  const ipsNit =
    atencion.ips_sede?.nit || clinicos.prestador_snapshot?.nit;

  const especialidades =
    clinicos.remisiones && clinicos.remisiones.length > 0
      ? clinicos.remisiones.join(" · ")
      : "Medicina general EPS (valoración y seguimiento preventivo)";

  const firmaTrabajador =
    clinicos.firma_trabajador || autorreporte.firma_trabajador;

  const telPaciente =
    autorreporte.datos_personales_reportados?.telefono ||
    atencion.paciente?.telefono ||
    "—";

  return (
    <Document>
      <Page size="LETTER" style={styles.page}>
        {/* ENCABEZADO */}
        <View style={styles.headerBox}>
          {ipsNombre && (
            <Text style={styles.ipsBanner}>
              {ipsNombre} {ipsNit ? `· NIT ${ipsNit}` : ""}
            </Text>
          )}
          <View style={styles.headerTop}>
            <Text style={styles.headerTitle}>
              {esOrdenMedica
                ? "ORDEN MÉDICA / SOLICITUD DE PARACLÍNICOS"
                : "REMISIÓN / ORDEN DE VALORACIÓN MÉDICA"}
            </Text>
            <Text style={styles.headerSub}>
              Documento confidencial exclusivo para el trabajador — Contiene
              información clínica reservada (Resolución 1843 de 2025, arts. 30 y
              31). NO entregar al empleador.
            </Text>
          </View>
        </View>

        {/* DATOS DEL PACIENTE */}
        <Text style={styles.sectionBar}>DATOS DEL TRABAJADOR / PACIENTE</Text>
        <View style={styles.table}>
          <View style={styles.tr}>
            <Text style={[styles.labelCell, { width: "16%" }]}>Paciente</Text>
            <Text
              style={[
                styles.valCell,
                { width: "46%", fontFamily: "Helvetica-Bold" },
              ]}
            >
              {atencion.paciente?.nombres} {atencion.paciente?.apellidos}
            </Text>
            <Text style={[styles.labelCell, { width: "14%" }]}>Fecha</Text>
            <Text style={[styles.valCellNoRight, { width: "24%" }]}>
              {atencion.fecha}
            </Text>
          </View>
          <View style={styles.tr}>
            <Text style={[styles.labelCell, { width: "16%" }]}>Documento</Text>
            <Text
              style={[
                styles.valCell,
                { width: "26%", fontFamily: "Helvetica-Bold" },
              ]}
            >
              {atencion.paciente?.tipo_doc} {atencion.paciente?.documento}
            </Text>
            <Text style={[styles.labelCell, { width: "16%" }]}>Edad / Sexo</Text>
            <Text style={[styles.valCell, { width: "20%" }]}>
              {edad !== null ? `${edad} años` : "—"} /{" "}
              {atencion.paciente?.sexo === "F" ? "Femenino" : "Masculino"}
            </Text>
            <Text style={[styles.labelCell, { width: "10%" }]}>Tel.</Text>
            <Text style={[styles.valCellNoRight, { width: "12%" }]}>
              {telPaciente}
            </Text>
          </View>
          <View style={styles.trLast}>
            <Text style={[styles.labelCell, { width: "16%" }]}>EPS</Text>
            <Text
              style={[
                styles.valCell,
                { width: "34%", fontFamily: "Helvetica-Bold" },
              ]}
            >
              {atencion.eps || "Por verificar"}
            </Text>
            <Text style={[styles.labelCell, { width: "16%" }]}>ARL</Text>
            <Text style={[styles.valCellNoRight, { width: "34%" }]}>
              {atencion.arl || "—"}
            </Text>
          </View>
        </View>

        {/* SE REMITE A */}
        <Text style={styles.sectionBar}>SE REMITE A ESPECIALIDAD / SERVICIO</Text>
        <View style={styles.highlightBox}>
          <Text>{especialidades}</Text>
        </View>

        {/* DIAGNÓSTICOS */}
        <Text style={styles.sectionBar}>IMPRESIÓN DIAGNÓSTICA (CIE-10)</Text>
        <View style={styles.table}>
          <View style={styles.tr}>
            <Text style={[styles.th, { width: "14%" }]}>Código</Text>
            <Text style={[styles.th, { width: "54%" }]}>Diagnóstico</Text>
            <Text style={[styles.th, { width: "18%" }]}>Tipo</Text>
            <Text style={[styles.th, { width: "14%", borderRightWidth: 0 }]}>
              Origen
            </Text>
          </View>
          {(clinicos.diagnosticos || []).map((dx, idx) => (
            <View
              style={
                idx === clinicos.diagnosticos.length - 1 &&
                !clinicos.otros_diagnosticos_texto
                  ? styles.trLast
                  : styles.tr
              }
              key={`${dx.codigo}-${idx}`}
            >
              <Text
                style={[
                  styles.valCell,
                  { width: "14%", fontFamily: "Helvetica-Bold" },
                ]}
              >
                {dx.codigo}
              </Text>
              <Text style={[styles.valCell, { width: "54%" }]}>
                {dx.descripcion}
              </Text>
              <Text style={[styles.valCell, { width: "18%" }]}>
                {dx.impresion_tipo || dx.tipo}
              </Text>
              <Text style={[styles.valCellNoRight, { width: "14%" }]}>
                {dx.origen || "Común"}
              </Text>
            </View>
          ))}
          {clinicos.otros_diagnosticos_texto ? (
            <View style={styles.trLast}>
              <Text style={[styles.labelCell, { width: "20%" }]}>
                Otros diagnósticos
              </Text>
              <Text style={[styles.valCellNoRight, { width: "80%" }]}>
                {clinicos.otros_diagnosticos_texto}
              </Text>
            </View>
          ) : null}
        </View>

        {/* MOTIVO / RECOMENDACIONES MÉDICAS */}
        <Text style={styles.sectionBar}>
          {esOrdenMedica
            ? "ÓRDENES MÉDICAS / EXÁMENES COMPLEMENTARIOS SOLICITADOS"
            : "MOTIVO DE REMISIÓN Y RECOMENDACIONES MÉDICAS PARA EL TRABAJADOR"}
        </Text>
        <View style={styles.blockContent}>
          {esOrdenMedica && ordenesNotas.length > 0 ? (
            ordenesNotas.map((ord) => (
              <Text key={ord.id} style={{ marginBottom: 4 }}>
                • [{new Date(ord.created_at).toLocaleDateString("es-CO")}]{" "}
                {ord.contenido}
              </Text>
            ))
          ) : (
            <Text>
              {clinicos.recomendaciones_medicas ||
                clinicos.recomendaciones ||
                "Solicitar cita de valoración y control en su EPS."}
            </Text>
          )}
        </View>

        {/* OBSERVACIONES */}
        {clinicos.observaciones_remision ? (
          <>
            <Text style={styles.sectionBar}>OBSERVACIONES CLÍNICAS</Text>
            <View style={styles.blockContent}>
              <Text>{clinicos.observaciones_remision}</Text>
            </View>
          </>
        ) : null}

        <View style={styles.legalBanner}>
          <Text>
            Señor(a) trabajador(a): presente esta orden ante su EPS (o ARL según
            corresponda) para continuar el estudio, tratamiento y seguimiento de
            sus condiciones de salud identificadas durante la evaluación médica
            ocupacional.
          </Text>
        </View>

        {/* FIRMAS */}
        <Text style={styles.sectionBar}>PROFESIONAL QUE REMITE Y CONSTANCIA</Text>
        <View style={styles.signatureArea} wrap={false}>
          <View style={styles.sigCol}>
            {atencion.medico?.firma_url ? (
              <Image
                src={atencion.medico.firma_url}
                style={styles.signatureImg}
              />
            ) : (
              <View style={{ height: 50 }} />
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
              <View style={{ height: 50 }} />
            )}
            <View style={styles.sigLine}>
              <Text style={{ fontFamily: "Helvetica-Bold" }}>
                Recibí orden de remisión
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
      </Page>
    </Document>
  );
}
