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
import {
  SINTOMAS_AUTORREPORTE,
  SISTEMAS_EXAMEN_FISICO_LABELS,
  SISTEMAS_REVISION,
  TIPO_EVALUACION_LABELS,
  calcularEdad,
  calcularIMC,
  clasificarTensionAHA,
  formatearExposicionesPrevias,
} from "@/lib/hco-mvp-config";
import { calcularPaquetesAno } from "@/lib/hco-alertas";

const styles = StyleSheet.create({
  page: {
    paddingTop: 24,
    paddingBottom: 36,
    paddingHorizontal: 26,
    fontSize: 7.8,
    fontFamily: "Helvetica",
    color: "#0f172a",
    lineHeight: 1.28,
  },
  headerBox: {
    borderWidth: 1,
    borderColor: "#0f766e",
    marginBottom: 7,
  },
  ipsBanner: {
    backgroundColor: "#f0fdfa",
    paddingVertical: 3,
    paddingHorizontal: 10,
    borderBottomWidth: 0.75,
    borderBottomColor: "#0f766e",
    fontSize: 7.5,
    fontFamily: "Helvetica-Bold",
    color: "#115e59",
    textAlign: "center",
  },
  headerTop: {
    backgroundColor: "#0f766e",
    paddingVertical: 6,
    paddingHorizontal: 10,
  },
  headerTitle: {
    fontSize: 11.5,
    fontFamily: "Helvetica-Bold",
    color: "#ffffff",
    textAlign: "center",
    letterSpacing: 0.4,
  },
  headerSub: {
    fontSize: 7,
    color: "#ccfbf1",
    textAlign: "center",
    marginTop: 2,
  },
  sectionBar: {
    backgroundColor: "#115e59",
    color: "#ffffff",
    fontFamily: "Helvetica-Bold",
    fontSize: 7.8,
    paddingVertical: 2.8,
    paddingHorizontal: 6,
    marginTop: 6.5,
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
    fontSize: 7,
    paddingVertical: 2.8,
    paddingHorizontal: 4,
    borderRightWidth: 0.5,
    borderRightColor: "#94a3b8",
    color: "#1e293b",
  },
  labelCell: {
    backgroundColor: "#f1f5f9",
    fontFamily: "Helvetica-Bold",
    fontSize: 7,
    paddingVertical: 2.8,
    paddingHorizontal: 4,
    borderRightWidth: 0.5,
    borderRightColor: "#cbd5e1",
    color: "#334155",
  },
  valCell: {
    backgroundColor: "#ffffff",
    fontSize: 7.5,
    paddingVertical: 2.8,
    paddingHorizontal: 4,
    borderRightWidth: 0.5,
    borderRightColor: "#cbd5e1",
    color: "#0f172a",
  },
  valCellNoRight: {
    backgroundColor: "#ffffff",
    fontSize: 7.5,
    paddingVertical: 2.8,
    paddingHorizontal: 4,
    color: "#0f172a",
  },
  normalBadge: {
    color: "#047857",
    fontFamily: "Helvetica-Bold",
  },
  anormalBadge: {
    color: "#b91c1c",
    fontFamily: "Helvetica-Bold",
  },
  conceptoHighlight: {
    backgroundColor: "#f0fdfa",
    padding: 5.5,
    fontSize: 9.5,
    fontFamily: "Helvetica-Bold",
    color: "#0f766e",
    textAlign: "center",
    borderBottomWidth: 0.5,
    borderBottomColor: "#cbd5e1",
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
    width: 125,
    height: 44,
    objectFit: "contain",
    marginBottom: 3,
  },
  sigLine: {
    width: "90%",
    borderTopWidth: 0.8,
    borderTopColor: "#334155",
    paddingTop: 3,
    textAlign: "center",
    fontSize: 7.3,
  },
  pageFooter: {
    position: "absolute",
    bottom: 13,
    left: 26,
    right: 26,
    flexDirection: "row",
    justifyContent: "space-between",
    fontSize: 6.8,
    color: "#64748b",
    borderTopWidth: 0.5,
    borderTopColor: "#cbd5e1",
    paddingTop: 3.5,
  },
});

const ANTECEDENTES_LABELS: Array<{
  key: keyof DatosAutorreporte["antecedentes_personales"];
  label: string;
}> = [
  { key: "patologicos", label: "Patológicos (HTA, diabetes, asma, tiroides, etc.)" },
  { key: "quirurgicos", label: "Quirúrgicos (cirugías y año)" },
  { key: "traumaticos", label: "Traumáticos (fracturas, luxaciones, golpes)" },
  { key: "farmacologicos", label: "Farmacológicos (medicamentos actuales)" },
  { key: "alergicos", label: "Alérgicos (medicamentos, alimentos, otros)" },
  { key: "hospitalizaciones", label: "Hospitalizaciones" },
  { key: "salud_mental", label: "Psiquiátricos / Salud mental" },
  { key: "transfusiones", label: "Transfusiones" },
  { key: "fobias", label: "Fobias" },
  { key: "otros", label: "Otros antecedentes personales" },
];

export function HistoriaClinicaPDF({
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
  const edad = calcularEdad(atencion.paciente?.fecha_nacimiento);
  const imc = calcularIMC(
    clinicos.signos_vitales.peso_kg,
    clinicos.signos_vitales.talla_cm
  );
  const ta = clasificarTensionAHA(
    clinicos.signos_vitales.ta_sistolica,
    clinicos.signos_vitales.ta_diastolica
  );
  const paquetesAno = calcularPaquetesAno(
    autorreporte.habitos?.cigarrillos_dia,
    autorreporte.habitos?.anios_fumando
  );

  const fechaCompacta = (atencion.fecha || "").replace(/-/g, "");
  const numeroHistoria = `${atencion.paciente?.tipo_doc || "CC"}-${atencion.paciente?.documento || atencion.codigo}-${fechaCompacta}`;
  const perim = parseFloat(clinicos.signos_vitales.perimetro_abdominal_cm || "");
  const riesgoCardio =
    !Number.isNaN(perim) && perim > 0
      ? (atencion.paciente?.sexo === "F" ? perim >= 80 : perim >= 90)
        ? "Aumentado (IDF)"
        : "Normal (IDF)"
      : "—";

  const empleosValidos = (autorreporte.historia_laboral || []).filter(
    (h) => h.empresa || h.cargo
  );

  const ipsNombre =
    atencion.ips_sede?.razon_social ||
    clinicos.prestador_snapshot?.razon_social;
  const ipsNit =
    atencion.ips_sede?.nit || clinicos.prestador_snapshot?.nit;

  const sintomasPositivos = SINTOMAS_AUTORREPORTE.filter(
    (s) => autorreporte.sintomas_actuales?.[s.key] === "Sí"
  ).map((s) => s.label);

  const riesgosFormateados = (clinicos.riesgos_cargo_actual || []).map((r) => {
    const det = clinicos.riesgos_cargo_detalle?.[r];
    if (!det) return r;
    return `${r} [${det.nivel}, ${det.horas_dia || "8"}h/d${det.medidas_control ? `: ${det.medidas_control}` : ""}]`;
  });

  const firmaTrabajador =
    clinicos.firma_trabajador || autorreporte.firma_trabajador;

  const telPaciente =
    autorreporte.datos_personales_reportados?.telefono ||
    atencion.paciente?.telefono ||
    "—";

  const dirPaciente =
    autorreporte.datos_personales_reportados?.direccion ||
    atencion.paciente?.direccion ||
    "—";

  const ciudadRes =
    autorreporte.datos_personales_reportados?.ciudad_residencia ||
    atencion.paciente?.ciudad_residencia ||
    "—";

  const emailPaciente =
    autorreporte.datos_personales_reportados?.email ||
    atencion.paciente?.email ||
    "—";

  const contactoEmerg = [
    autorreporte.datos_personales_reportados?.contacto_emergencia ||
      atencion.paciente?.contacto_emergencia,
    autorreporte.datos_personales_reportados?.parentesco_emergencia ||
      atencion.paciente?.parentesco_emergencia,
  ]
    .filter(Boolean)
    .join(" · ");

  const exposicionesPreviasStr = formatearExposicionesPrevias(
    autorreporte.exposiciones_riesgos_anios
  );

  return (
    <Document>
      <Page size="LETTER" style={styles.page}>
        {/* ENCABEZADO OFICIAL */}
        <View style={styles.headerBox}>
          {ipsNombre && (
            <Text style={styles.ipsBanner}>
              {ipsNombre} {ipsNit ? `· NIT ${ipsNit}` : ""}
            </Text>
          )}
          <View style={styles.headerTop}>
            <Text style={styles.headerTitle}>HISTORIA CLÍNICA OCUPACIONAL</Text>
            <Text style={styles.headerSub}>
              Resolución 1843 de 2025 — Ministerio del Trabajo (art. 29: contenido
              mínimo). Documento reservado — custodia del prestador de SST por
              mínimo 20 años (art. 30).
            </Text>
          </View>
        </View>

        {/* 1. DATOS DE LA EVALUACIÓN */}
        <Text style={styles.sectionBar}>1. DATOS DE LA EVALUACIÓN</Text>
        <View style={styles.table}>
          <View style={styles.tr}>
            <Text style={[styles.labelCell, { width: "16%" }]}>N° Historia</Text>
            <Text
              style={[
                styles.valCell,
                { width: "34%", fontFamily: "Helvetica-Bold" },
              ]}
            >
              {numeroHistoria} (HCO #{atencion.codigo})
            </Text>
            <Text style={[styles.labelCell, { width: "18%" }]}>
              Fecha y hora
            </Text>
            <Text style={[styles.valCellNoRight, { width: "32%" }]}>
              {atencion.fecha} {atencion.hora ? `· ${atencion.hora}` : ""}
            </Text>
          </View>
          <View style={styles.trLast}>
            <Text style={[styles.labelCell, { width: "16%" }]}>
              Tipo evaluación
            </Text>
            <Text
              style={[
                styles.valCell,
                { width: "34%", fontFamily: "Helvetica-Bold" },
              ]}
            >
              {TIPO_EVALUACION_LABELS[atencion.tipo_evaluacion] ??
                atencion.tipo_evaluacion}
            </Text>
            <Text style={[styles.labelCell, { width: "18%" }]}>
              Lugar / Énfasis
            </Text>
            <Text style={[styles.valCellNoRight, { width: "32%" }]}>
              {[atencion.departamento, atencion.ciudad]
                .filter(Boolean)
                .join(", ") || "—"}{" "}
              · {clinicos.enfasis?.length ? clinicos.enfasis.join(", ") : "General"}
            </Text>
          </View>
        </View>

        {/* 2. DATOS DEL EMPLEADOR Y PERFIL DEL CARGO (Art. 16) */}
        <Text style={styles.sectionBar}>
          2. EMPLEADOR E INFORMACIÓN DEL CARGO (ART. 16 RES. 1843)
        </Text>
        <View style={styles.table}>
          <View style={styles.tr}>
            <Text style={[styles.labelCell, { width: "16%" }]}>Empresa</Text>
            <Text
              style={[
                styles.valCell,
                { width: "44%", fontFamily: "Helvetica-Bold" },
              ]}
            >
              {atencion.empresa_usuaria?.razon_social || "—"}
            </Text>
            <Text style={[styles.labelCell, { width: "16%" }]}>
              NIT / Riesgo
            </Text>
            <Text style={[styles.valCellNoRight, { width: "24%" }]}>
              {atencion.empresa_usuaria?.nit || "—"}
              {atencion.empresa_usuaria?.clase_riesgo
                ? ` · Clase ${atencion.empresa_usuaria.clase_riesgo}`
                : ""}
            </Text>
          </View>
          <View style={styles.tr}>
            <Text style={[styles.labelCell, { width: "16%" }]}>
              Actividad econ.
            </Text>
            <Text style={[styles.valCell, { width: "44%" }]}>
              {atencion.empresa_usuaria?.actividad_economica || "No registrada"}
            </Text>
            <Text style={[styles.labelCell, { width: "16%" }]}>
              Empresa misión
            </Text>
            <Text style={[styles.valCellNoRight, { width: "24%" }]}>
              {atencion.empresa_mision
                ? `${atencion.empresa_mision.razon_social} (${atencion.empresa_mision.nit})`
                : "NO APLICA"}
            </Text>
          </View>
          <View style={styles.tr}>
            <Text style={[styles.labelCell, { width: "16%" }]}>
              Cargo / Área
            </Text>
            <Text
              style={[
                styles.valCell,
                { width: "44%", fontFamily: "Helvetica-Bold" },
              ]}
            >
              {atencion.cargo}{" "}
              {clinicos.info_cargo?.area ? `(${clinicos.info_cargo.area})` : ""}
            </Text>
            <Text style={[styles.labelCell, { width: "16%" }]}>
              Jornada / Antig.
            </Text>
            <Text style={[styles.valCellNoRight, { width: "24%" }]}>
              {clinicos.info_cargo?.jornada || "Diurna"} (
              {clinicos.info_cargo?.horas_dia || "8"}h/d) ·{" "}
              {clinicos.info_cargo?.antiguedad_anios || "—"}
            </Text>
          </View>
          <View style={styles.trLast}>
            <Text style={[styles.labelCell, { width: "22%" }]}>
              Insumos art. 16 recibidos
            </Text>
            <Text style={[styles.valCell, { width: "30%" }]}>
              Perfil: {clinicos.info_cargo?.perfil_cargo_recibido || "Sí"} ·
              Matriz: {clinicos.info_cargo?.matriz_peligros_recibida || "Sí"}
            </Text>
            <Text style={[styles.labelCell, { width: "12%" }]}>Tareas</Text>
            <Text style={[styles.valCellNoRight, { width: "36%" }]}>
              {clinicos.info_cargo?.funciones_tareas || "Según perfil del cargo"}
            </Text>
          </View>
        </View>

        {/* 3. DATOS DEL TRABAJADOR */}
        <Text style={styles.sectionBar}>3. DATOS SOCIODEMOGRÁFICOS DEL TRABAJADOR</Text>
        <View style={styles.table}>
          <View style={styles.tr}>
            <Text style={[styles.labelCell, { width: "18%" }]}>
              Nombres y apellidos
            </Text>
            <Text
              style={[
                styles.valCell,
                { width: "42%", fontFamily: "Helvetica-Bold" },
              ]}
            >
              {atencion.paciente?.nombres} {atencion.paciente?.apellidos}
            </Text>
            <Text style={[styles.labelCell, { width: "14%" }]}>Documento</Text>
            <Text
              style={[
                styles.valCellNoRight,
                { width: "26%", fontFamily: "Helvetica-Bold" },
              ]}
            >
              {atencion.paciente?.tipo_doc} {atencion.paciente?.documento}
            </Text>
          </View>
          <View style={styles.tr}>
            <Text style={[styles.labelCell, { width: "14%" }]}>Sexo</Text>
            <Text style={[styles.valCell, { width: "19%" }]}>
              {atencion.paciente?.sexo === "F" ? "Femenino" : "Masculino"}
            </Text>
            <Text style={[styles.labelCell, { width: "16%" }]}>
              F. Nac. / Edad
            </Text>
            <Text style={[styles.valCell, { width: "21%" }]}>
              {atencion.paciente?.fecha_nacimiento} ({edad ?? "—"} años)
            </Text>
            <Text style={[styles.labelCell, { width: "12%" }]}>GS / RH</Text>
            <Text style={[styles.valCellNoRight, { width: "18%" }]}>
              {atencion.paciente?.grupo_sanguineo || "—"}
            </Text>
          </View>
          <View style={styles.tr}>
            <Text style={[styles.labelCell, { width: "14%" }]}>
              Estado civil
            </Text>
            <Text style={[styles.valCell, { width: "19%" }]}>
              {atencion.paciente?.estado_civil || "—"}
            </Text>
            <Text style={[styles.labelCell, { width: "16%" }]}>Escolaridad</Text>
            <Text style={[styles.valCell, { width: "21%" }]}>
              {atencion.paciente?.escolaridad || "—"}
            </Text>
            <Text style={[styles.labelCell, { width: "14%" }]}>
              Estrato / Hijos
            </Text>
            <Text style={[styles.valCellNoRight, { width: "16%" }]}>
              Est.{" "}
              {autorreporte.datos_personales_reportados?.estrato ||
                atencion.paciente?.estrato ||
                "—"}{" "}
              · {atencion.paciente?.hijos ?? 0}
            </Text>
          </View>
          <View style={styles.tr}>
            <Text style={[styles.labelCell, { width: "14%" }]}>
              Tel. / Dirección
            </Text>
            <Text style={[styles.valCell, { width: "36%" }]}>
              {telPaciente} · {dirPaciente} ({ciudadRes})
            </Text>
            <Text style={[styles.labelCell, { width: "16%" }]}>
              EPS / AFP / ARL
            </Text>
            <Text style={[styles.valCellNoRight, { width: "34%" }]}>
              {atencion.eps || "—"} / {atencion.afp || "—"} /{" "}
              {atencion.arl || "—"}
            </Text>
          </View>
          <View style={styles.trLast}>
            <Text style={[styles.labelCell, { width: "16%" }]}>
              Etnia / Dominancia
            </Text>
            <Text style={[styles.valCell, { width: "26%" }]}>
              {autorreporte.datos_personales_reportados?.etnia ||
                atencion.paciente?.etnia ||
                "Ninguno"}{" "}
              ·{" "}
              {autorreporte.datos_personales_reportados?.dominancia ||
                atencion.paciente?.dominancia ||
                "Diestro"}
            </Text>
            <Text style={[styles.labelCell, { width: "18%" }]}>
              Emergencia / Correo
            </Text>
            <Text style={[styles.valCellNoRight, { width: "40%" }]}>
              {contactoEmerg || "—"} · {emailPaciente}
            </Text>
          </View>
        </View>

        {/* 4. HISTORIA LABORAL Y RIESGOS GTC 45 */}
        <Text style={styles.sectionBar}>
          4. HISTORIA LABORAL PREVIA Y RIESGOS GTC 45 DEL CARGO ACTUAL
        </Text>
        <View style={styles.table}>
          <View style={styles.tr}>
            <Text style={[styles.th, { width: "24%" }]}>Empresa anterior</Text>
            <Text style={[styles.th, { width: "20%" }]}>Cargo / Actividad</Text>
            <Text style={[styles.th, { width: "11%" }]}>Tiempo</Text>
            <Text style={[styles.th, { width: "30%" }]}>Riesgos expuestos</Text>
            <Text style={[styles.th, { width: "15%", borderRightWidth: 0 }]}>
              EPP
            </Text>
          </View>
          {autorreporte.primer_empleo ? (
            <View style={styles.tr}>
              <Text style={[styles.valCellNoRight, { width: "100%" }]}>
                Primer empleo — sin experiencia laboral previa reportada.
              </Text>
            </View>
          ) : empleosValidos.length > 0 ? (
            empleosValidos.map((h, i) => (
              <View style={styles.tr} key={i}>
                <Text style={[styles.valCell, { width: "24%" }]}>
                  {h.empresa || "—"}
                </Text>
                <Text style={[styles.valCell, { width: "20%" }]}>
                  {h.cargo || "—"}
                  {h.actividad_economica ? ` (${h.actividad_economica})` : ""}
                </Text>
                <Text style={[styles.valCell, { width: "11%" }]}>
                  {h.tiempo || "—"}
                </Text>
                <Text style={[styles.valCell, { width: "30%" }]}>
                  {h.riesgos?.length ? h.riesgos.join(", ") : "—"}
                </Text>
                <Text style={[styles.valCellNoRight, { width: "15%" }]}>
                  {h.epp?.length ? h.epp.join(", ") : "No"}
                </Text>
              </View>
            ))
          ) : (
            <View style={styles.tr}>
              <Text style={[styles.valCellNoRight, { width: "100%" }]}>
                Sin empleos anteriores registrados.
              </Text>
            </View>
          )}
          {exposicionesPreviasStr ? (
            <View style={styles.tr}>
              <Text style={[styles.labelCell, { width: "24%" }]}>
                Exposiciones previas (años)
              </Text>
              <Text style={[styles.valCellNoRight, { width: "76%" }]}>
                {exposicionesPreviasStr}
              </Text>
            </View>
          ) : null}
          <View style={styles.tr}>
            <Text style={[styles.labelCell, { width: "24%" }]}>
              Riesgos GTC 45 y niveles
            </Text>
            <Text style={[styles.valCellNoRight, { width: "76%" }]}>
              {riesgosFormateados.length
                ? riesgosFormateados.join(" · ")
                : "No especificados"}
            </Text>
          </View>
          <View style={styles.trLast}>
            <Text style={[styles.labelCell, { width: "24%" }]}>
              EPP requeridos (Cargo actual)
            </Text>
            <Text style={[styles.valCellNoRight, { width: "76%" }]}>
              {clinicos.epp_cargo_actual?.length
                ? clinicos.epp_cargo_actual.join(" · ")
                : "No especificados"}
            </Text>
          </View>
        </View>

        {/* 5. ACCIDENTES DE TRABAJO Y ANTECEDENTES */}
        <Text style={styles.sectionBar}>
          5. AT/EL, INCAPACIDADES, ANTECEDENTES, HÁBITOS Y VACUNACIÓN
        </Text>
        <View style={styles.table}>
          <View style={styles.tr}>
            <Text style={[styles.th, { width: "34%" }]}>Antecedente</Text>
            <Text style={[styles.th, { width: "8%" }]}>Sí/No</Text>
            <Text style={[styles.th, { width: "44%" }]}>Detalle clínico</Text>
            <Text style={[styles.th, { width: "14%", borderRightWidth: 0 }]}>
              Verificación
            </Text>
          </View>
          {(
            [
              ["Accidentes de trabajo", autorreporte.accidentes_trabajo],
              ["Enfermedad laboral", autorreporte.enfermedad_laboral],
              [
                "Incapacidades últimos 12 meses",
                autorreporte.incapacidades_ultimo_anio,
              ],
            ] as const
          ).map(([lbl, item]) => (
            <View style={styles.tr} key={lbl}>
              <Text style={[styles.valCell, { width: "34%" }]}>{lbl}</Text>
              <Text
                style={[
                  styles.valCell,
                  { width: "8%", fontFamily: "Helvetica-Bold" },
                ]}
              >
                {item?.tiene || "No"}
              </Text>
              <Text style={[styles.valCell, { width: "44%" }]}>
                {item?.tiene === "Sí" ? item.detalle || "Refiere sí" : "Niega"}
              </Text>
              <Text style={[styles.valCellNoRight, { width: "14%" }]}>
                {item?.verificacion || "Verificado"}
              </Text>
            </View>
          ))}
          {ANTECEDENTES_LABELS.map(({ key, label }) => {
            const item = autorreporte.antecedentes_personales?.[key];
            return (
              <View style={styles.tr} key={key}>
                <Text style={[styles.valCell, { width: "34%" }]}>{label}</Text>
                <Text
                  style={[
                    styles.valCell,
                    { width: "8%", fontFamily: "Helvetica-Bold" },
                  ]}
                >
                  {item?.tiene || "No"}
                </Text>
                <Text style={[styles.valCell, { width: "44%" }]}>
                  {item?.tiene === "Sí" ? item.detalle || "Refiere sí" : "Niega"}
                </Text>
                <Text style={[styles.valCellNoRight, { width: "14%" }]}>
                  {item?.verificacion || "Verificado"}
                </Text>
              </View>
            );
          })}
          <View style={styles.tr}>
            <Text style={[styles.valCell, { width: "34%" }]}>
              Familiares (HTA, diabetes, cáncer, cardiopatías)
            </Text>
            <Text
              style={[
                styles.valCell,
                { width: "8%", fontFamily: "Helvetica-Bold" },
              ]}
            >
              {autorreporte.antecedentes_familiares?.tiene || "No"}
            </Text>
            <Text style={[styles.valCell, { width: "44%" }]}>
              {autorreporte.antecedentes_familiares?.tiene === "Sí"
                ? autorreporte.antecedentes_familiares.detalle || "Refiere sí"
                : "Niega"}
            </Text>
            <Text style={[styles.valCellNoRight, { width: "14%" }]}>
              {autorreporte.antecedentes_familiares?.verificacion ||
                "Verificado"}
            </Text>
          </View>
          <View style={styles.tr}>
            <Text style={[styles.labelCell, { width: "16%" }]}>Hábitos</Text>
            <Text style={[styles.valCellNoRight, { width: "84%" }]}>
              Tabaco: {autorreporte.habitos?.tabaco || "No"}
              {paquetesAno !== null ? ` (${paquetesAno} paq-año)` : ""} ·
              Alcohol: {autorreporte.habitos?.alcohol || "No"} · SPA:{" "}
              {autorreporte.habitos?.spa || "No"} · Act. física:{" "}
              {autorreporte.habitos?.actividad_fisica || "No"} · Sueño:{" "}
              {autorreporte.habitos?.horas_sueno || "—"}h
            </Text>
          </View>
          <View style={styles.trLast}>
            <Text style={[styles.labelCell, { width: "16%" }]}>Vacunación</Text>
            <Text style={[styles.valCellNoRight, { width: "84%" }]}>
              Tétanos: {autorreporte.vacunas?.tetanos || "No sabe"} · Hep. B:{" "}
              {autorreporte.vacunas?.hepatitis_b || "No sabe"} · F. Amarilla:{" "}
              {autorreporte.vacunas?.fiebre_amarilla || "No sabe"} · Influenza:{" "}
              {autorreporte.vacunas?.influenza || "No sabe"} · COVID-19:{" "}
              {autorreporte.vacunas?.covid19 || "No sabe"} · Sarampión-Rub.:{" "}
              {autorreporte.vacunas?.sarampion_rubeola || "No sabe"}
            </Text>
          </View>
        </View>

        {/* 6. GINECO-OBSTÉTRICOS (SOLO MUJERES) */}
        {atencion.paciente?.sexo === "F" && autorreporte.gineco_obstetricos && (
          <View wrap={false}>
            <Text style={styles.sectionBar}>
              6. ANTECEDENTES GINECO-OBSTÉTRICOS
            </Text>
            <View style={styles.table}>
              <View style={styles.tr}>
                <Text style={[styles.labelCell, { width: "16%" }]}>
                  Menarquia / Ciclos
                </Text>
                <Text style={[styles.valCell, { width: "34%" }]}>
                  {autorreporte.gineco_obstetricos.menarquia || "—"} años ·{" "}
                  {autorreporte.gineco_obstetricos.ciclos || "—"}
                </Text>
                <Text style={[styles.labelCell, { width: "16%" }]}>
                  FUM / Fórmula
                </Text>
                <Text style={[styles.valCellNoRight, { width: "34%" }]}>
                  {autorreporte.gineco_obstetricos.fum || "—"} · G
                  {autorreporte.gineco_obstetricos.gestaciones} P
                  {autorreporte.gineco_obstetricos.partos} A
                  {autorreporte.gineco_obstetricos.abortos} C
                  {autorreporte.gineco_obstetricos.cesareas} V
                  {autorreporte.gineco_obstetricos.vivos}
                </Text>
              </View>
              <View style={styles.trLast}>
                <Text style={[styles.labelCell, { width: "16%" }]}>
                  Planif. / Citología
                </Text>
                <Text style={[styles.valCell, { width: "44%" }]}>
                  {autorreporte.gineco_obstetricos.planifica}{" "}
                  {autorreporte.gineco_obstetricos.metodo_planificacion
                    ? `(${autorreporte.gineco_obstetricos.metodo_planificacion})`
                    : ""}{" "}
                  · Citología:{" "}
                  {autorreporte.gineco_obstetricos.ultima_citologia || "—"}{" "}
                  ({autorreporte.gineco_obstetricos.resultado_citologia || "—"})
                </Text>
                <Text style={[styles.labelCell, { width: "20%" }]}>
                  Gestación (volunt.)
                </Text>
                <Text style={[styles.valCellNoRight, { width: "20%" }]}>
                  {autorreporte.gineco_obstetricos.gestacion_actual}
                </Text>
              </View>
            </View>
          </View>
        )}

        {/* 7. SIGNOS VITALES Y ANTROPOMETRÍA */}
        <View wrap={false}>
          <Text style={styles.sectionBar}>
            7. SIGNOS VITALES Y ANTROPOMETRÍA
          </Text>
          <View style={styles.table}>
            <View style={styles.tr}>
              <Text style={[styles.labelCell, { width: "16%" }]}>TA (mmHg)</Text>
              <Text
                style={[
                  styles.valCell,
                  { width: "18%", fontFamily: "Helvetica-Bold" },
                ]}
              >
                {clinicos.signos_vitales.ta_sistolica || "—"}/
                {clinicos.signos_vitales.ta_diastolica || "—"}
              </Text>
              <Text style={[styles.labelCell, { width: "18%" }]}>
                Clasif. TA (AHA)
              </Text>
              <Text
                style={[
                  styles.valCell,
                  { width: "22%", fontFamily: "Helvetica-Bold" },
                ]}
              >
                {ta ? ta.categoria : "—"}
              </Text>
              <Text style={[styles.labelCell, { width: "13%" }]}>
                Lateralidad
              </Text>
              <Text style={[styles.valCellNoRight, { width: "13%" }]}>
                {clinicos.signos_vitales.lateralidad}
              </Text>
            </View>
            <View style={styles.tr}>
              <Text style={[styles.labelCell, { width: "20%" }]}>
                FC / FR / SatO2 / T°
              </Text>
              <Text style={[styles.valCell, { width: "36%" }]}>
                {clinicos.signos_vitales.fc_lpm || "—"} lpm ·{" "}
                {clinicos.signos_vitales.fr_rpm || "—"} rpm ·{" "}
                {clinicos.signos_vitales.sato2_pct || "98"}% ·{" "}
                {clinicos.signos_vitales.temperatura_c || "—"} °C
              </Text>
              <Text style={[styles.labelCell, { width: "16%" }]}>
                Peso / Talla
              </Text>
              <Text style={[styles.valCellNoRight, { width: "28%" }]}>
                {clinicos.signos_vitales.peso_kg || "—"} kg /{" "}
                {clinicos.signos_vitales.talla_cm || "—"} cm
              </Text>
            </View>
            <View style={styles.trLast}>
              <Text style={[styles.labelCell, { width: "18%" }]}>
                IMC y Clasificación
              </Text>
              <Text
                style={[
                  styles.valCell,
                  { width: "32%", fontFamily: "Helvetica-Bold" },
                ]}
              >
                {imc ? `${imc.imc} kg/m² (${imc.clasificacion})` : "—"}
              </Text>
              <Text style={[styles.labelCell, { width: "22%" }]}>
                Perímetro abdominal
              </Text>
              <Text style={[styles.valCellNoRight, { width: "28%" }]}>
                {clinicos.signos_vitales.perimetro_abdominal_cm || "—"} cm ·{" "}
                {riesgoCardio}
              </Text>
            </View>
          </View>
        </View>

        {/* 8. REVISIÓN POR SISTEMAS */}
        <View wrap={false}>
          <Text style={styles.sectionBar}>
            8. ANAMNESIS Y REVISIÓN POR SISTEMAS
          </Text>
          <View style={styles.table}>
            <View style={styles.tr}>
              <Text style={[styles.labelCell, { width: "24%" }]}>
                Motivo / Síntomas QR
              </Text>
              <Text style={[styles.valCellNoRight, { width: "76%" }]}>
                {clinicos.motivo_consulta || "Evaluación ocupacional."} ·
                Síntomas positivos:{" "}
                {sintomasPositivos.length > 0
                  ? sintomasPositivos.join(", ")
                  : "Niega"}
              </Text>
            </View>
            {SISTEMAS_REVISION.map((s, idx) => (
              <View
                style={
                  idx === SISTEMAS_REVISION.length - 1
                    ? styles.trLast
                    : styles.tr
                }
                key={s.key}
              >
                <Text style={[styles.labelCell, { width: "42%" }]}>
                  {s.label}
                </Text>
                <Text style={[styles.valCellNoRight, { width: "58%" }]}>
                  {clinicos.revision_sistemas?.[s.key] || "Niega"}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* 9. EXAMEN FÍSICO POR SISTEMAS, MANIOBRAS Y ANEXOS */}
        <Text style={styles.sectionBar}>
          9. EXAMEN FÍSICO POR SISTEMAS, MANIOBRAS Y ANEXOS OCUPACIONALES
        </Text>
        <View style={styles.table}>
          <View style={styles.tr}>
            <Text style={[styles.th, { width: "26%" }]}>Sistema</Text>
            <Text style={[styles.th, { width: "14%" }]}>Resultado</Text>
            <Text style={[styles.th, { width: "60%", borderRightWidth: 0 }]}>
              Hallazgos
            </Text>
          </View>
          {Object.entries(clinicos.examen_fisico || {}).map(([k, v]) => (
            <View style={styles.tr} key={k}>
              <Text style={[styles.valCell, { width: "26%" }]}>
                {SISTEMAS_EXAMEN_FISICO_LABELS[k] ?? k.replace(/_/g, " ")}
              </Text>
              <Text
                style={[
                  styles.valCell,
                  { width: "14%" },
                  v.estado === "Anormal"
                    ? styles.anormalBadge
                    : styles.normalBadge,
                ]}
              >
                {v.estado}
              </Text>
              <Text style={[styles.valCellNoRight, { width: "60%" }]}>
                {v.hallazgo || "Sin alteraciones"}
              </Text>
            </View>
          ))}
          {clinicos.maniobras && (
            <View style={styles.tr}>
              <Text style={[styles.labelCell, { width: "26%" }]}>
                Maniobras específicas
              </Text>
              <Text style={[styles.valCellNoRight, { width: "74%" }]}>
                Phalen: {clinicos.maniobras.phalen} · Tinel:{" "}
                {clinicos.maniobras.tinel} · Finkelstein:{" "}
                {clinicos.maniobras.finkelstein} · Lasègue:{" "}
                {clinicos.maniobras.lasegue} · Romberg:{" "}
                {clinicos.maniobras.romberg} · Adams: {clinicos.maniobras.adams}{" "}
                · Jobe/Neer: {clinicos.maniobras.jobe_neer} · Cozen:{" "}
                {clinicos.maniobras.cozen}
              </Text>
            </View>
          )}
          <View style={styles.tr}>
            <Text style={[styles.labelCell, { width: "26%" }]}>
              Anexo Alturas
            </Text>
            <Text
              style={[
                styles.valCell,
                { width: "14%", fontFamily: "Helvetica-Bold" },
              ]}
            >
              {clinicos.anexos.alturas.estado}
            </Text>
            <Text style={[styles.valCellNoRight, { width: "60%" }]}>
              Equilibrio: {clinicos.anexos.alturas.vertigo_equilibrio} ·
              Romberg: {clinicos.anexos.alturas.romberg} ·{" "}
              {clinicos.anexos.alturas.observaciones}
            </Text>
          </View>
          <View style={styles.trLast}>
            <Text style={[styles.labelCell, { width: "26%" }]}>
              Anexo Osteomuscular
            </Text>
            <Text
              style={[
                styles.valCell,
                { width: "14%", fontFamily: "Helvetica-Bold" },
              ]}
            >
              {clinicos.anexos.osteomuscular.estado}
            </Text>
            <Text style={[styles.valCellNoRight, { width: "60%" }]}>
              Columna: {clinicos.anexos.osteomuscular.columna} · Phalen/Tinel:{" "}
              {clinicos.anexos.osteomuscular.phalen_tinel} ·{" "}
              {clinicos.anexos.osteomuscular.observaciones}
            </Text>
          </View>
        </View>

        {/* 10. PRUEBAS COMPLEMENTARIAS / PARACLÍNICOS */}
        <View wrap={false}>
          <Text style={styles.sectionBar}>
            10. PRUEBAS COMPLEMENTARIAS Y DETALLE DE OPTOMETRÍA
          </Text>
          <View style={styles.table}>
            {clinicos.optometria_detalle && (
              <View style={styles.tr}>
                <Text style={[styles.labelCell, { width: "24%" }]}>
                  Agudeza Visual
                </Text>
                <Text style={[styles.valCellNoRight, { width: "76%" }]}>
                  Lejos OD {clinicos.optometria_detalle.lejos_od} / OI{" "}
                  {clinicos.optometria_detalle.lejos_oi} · Cerca OD{" "}
                  {clinicos.optometria_detalle.cerca_od} / OI{" "}
                  {clinicos.optometria_detalle.cerca_oi} · Corrección:{" "}
                  {clinicos.optometria_detalle.usa_correccion} · Cromática:{" "}
                  {clinicos.optometria_detalle.vision_cromatica} · Estereopsis:{" "}
                  {clinicos.optometria_detalle.estereopsis}
                </Text>
              </View>
            )}
            <View style={styles.tr}>
              <Text style={[styles.th, { width: "30%" }]}>Prueba</Text>
              <Text style={[styles.th, { width: "18%" }]}>Resultado</Text>
              <Text style={[styles.th, { width: "52%", borderRightWidth: 0 }]}>
                Valor / Hallazgo / Interpretación
              </Text>
            </View>
            {(clinicos.paraclinicos || []).map((p, idx) => (
              <View
                style={
                  idx === clinicos.paraclinicos.length - 1
                    ? styles.trLast
                    : styles.tr
                }
                key={`${p.nombre}-${idx}`}
              >
                <Text style={[styles.valCell, { width: "30%" }]}>
                  {p.nombre}
                </Text>
                <Text
                  style={[
                    styles.valCell,
                    { width: "18%" },
                    p.resultado === "Anormal"
                      ? styles.anormalBadge
                      : p.resultado === "Normal"
                        ? styles.normalBadge
                        : {},
                  ]}
                >
                  {p.resultado}
                </Text>
                <Text style={[styles.valCellNoRight, { width: "52%" }]}>
                  {p.consentimiento === "Negativa"
                    ? `NEGATIVA TRABAJADOR (Art. 18): ${p.consecuencias_negativa || "Consecuencias explicadas"}`
                    : `${p.hallazgos || "—"}${
                        p.consentimiento === "Sí" ? " [Cons. Art. 18: Sí]" : ""
                      }`}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* 11. IMPRESIÓN DIAGNÓSTICA (CIE-10) */}
        <View wrap={false}>
          <Text style={styles.sectionBar}>
            11. IMPRESIÓN DIAGNÓSTICA (CIE-10)
          </Text>
          <View style={styles.table}>
            <View style={styles.tr}>
              <Text style={[styles.th, { width: "12%" }]}>Código</Text>
              <Text style={[styles.th, { width: "52%" }]}>Diagnóstico</Text>
              <Text style={[styles.th, { width: "22%" }]}>Tipo</Text>
              <Text style={[styles.th, { width: "14%", borderRightWidth: 0 }]}>
                Origen
              </Text>
            </View>
            {(clinicos.diagnosticos || []).length > 0 ? (
              clinicos.diagnosticos.map((d, idx) => (
                <View
                  style={
                    idx === clinicos.diagnosticos.length - 1 &&
                    !clinicos.otros_diagnosticos_texto
                      ? styles.trLast
                      : styles.tr
                  }
                  key={`${d.codigo}-${idx}`}
                >
                  <Text
                    style={[
                      styles.valCell,
                      { width: "12%", fontFamily: "Helvetica-Bold" },
                    ]}
                  >
                    {d.codigo}
                  </Text>
                  <Text style={[styles.valCell, { width: "52%" }]}>
                    {d.descripcion}
                  </Text>
                  <Text style={[styles.valCell, { width: "22%" }]}>
                    {d.impresion_tipo || d.tipo}
                  </Text>
                  <Text style={[styles.valCellNoRight, { width: "14%" }]}>
                    {d.origen || "Común"}
                  </Text>
                </View>
              ))
            ) : (
              <View style={styles.trLast}>
                <Text style={[styles.valCellNoRight, { width: "100%" }]}>
                  Sin diagnósticos registrados.
                </Text>
              </View>
            )}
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
        </View>

        {/* 12. CONCEPTO, RECOMENDACIONES, RESTRICCIONES, SVE Y REMISIONES */}
        <View wrap={false}>
          <Text style={styles.sectionBar}>
            12. CONCEPTO OCUPACIONAL, RECOMENDACIONES, RESTRICCIONES, SVE Y REMISIONES
          </Text>
          <View style={styles.table}>
            <Text style={styles.conceptoHighlight}>
              CONCEPTO FINAL: {clinicos.concepto_aptitud || "No especificado"}
            </Text>
            <View style={styles.tr}>
              <Text style={[styles.labelCell, { width: "24%" }]}>
                Rec. Ocupacionales
              </Text>
              <Text style={[styles.valCellNoRight, { width: "76%" }]}>
                {clinicos.recomendaciones || "Ninguna."}
              </Text>
            </View>
            <View style={styles.tr}>
              <Text style={[styles.labelCell, { width: "24%" }]}>
                Rec. Médicas
              </Text>
              <Text style={[styles.valCellNoRight, { width: "76%" }]}>
                {clinicos.recomendaciones_medicas || "Controles periódicos EPS."}
              </Text>
            </View>
            <View style={styles.tr}>
              <Text style={[styles.labelCell, { width: "24%" }]}>
                Restricciones y temp.
              </Text>
              <Text style={[styles.valCellNoRight, { width: "76%" }]}>
                {clinicos.restricciones || "Sin restricciones."} · Temporalidad:{" "}
                {clinicos.temporalidad_restricciones || "NO APLICA"}
                {clinicos.fecha_revaloracion
                  ? ` · Revaloración: ${clinicos.fecha_revaloracion}`
                  : ""}
              </Text>
            </View>
            <View
              style={
                clinicos.analisis_tratamiento ? styles.tr : styles.trLast
              }
            >
              <Text style={[styles.labelCell, { width: "24%" }]}>
                SVE / Remisiones
              </Text>
              <Text style={[styles.valCellNoRight, { width: "76%" }]}>
                SVE: {clinicos.sve?.length ? clinicos.sve.join(", ") : "Ninguno"}{" "}
                · Remisiones:{" "}
                {clinicos.remisiones?.length
                  ? clinicos.remisiones.join(", ")
                  : "Ninguna"}
              </Text>
            </View>
            {clinicos.analisis_tratamiento ? (
              <View style={styles.trLast}>
                <Text style={[styles.labelCell, { width: "24%" }]}>
                  Análisis / Reintegro
                </Text>
                <Text style={[styles.valCellNoRight, { width: "76%" }]}>
                  {clinicos.analisis_tratamiento}
                </Text>
              </View>
            ) : null}
          </View>
        </View>

        {/* 13. PROFESIONAL QUE REALIZA LA EVALUACIÓN Y FIRMAS */}
        <View wrap={false}>
          <Text style={styles.sectionBar}>
            13. PROFESIONAL QUE REALIZA LA EVALUACIÓN Y FIRMAS
          </Text>
          <View style={styles.signatureArea}>
            <View style={styles.sigCol}>
              {atencion.medico?.firma_url ? (
                <Image
                  src={atencion.medico.firma_url}
                  style={styles.signatureImg}
                />
              ) : (
                <View style={{ height: 44 }} />
              )}
              <View style={styles.sigLine}>
                <Text style={{ fontFamily: "Helvetica-Bold" }}>
                  {atencion.medico?.nombre_completo || "Médico Evaluador SST"}
                </Text>
                <Text>
                  CC: {atencion.medico?.documento || "—"} · RM:{" "}
                  {atencion.medico?.registro_medico || "—"}
                </Text>
                <Text>
                  Licencia SST: {atencion.medico?.licencia_sst || "—"}
                </Text>
              </View>
            </View>

            <View style={styles.sigCol}>
              {firmaTrabajador ? (
                <Image src={firmaTrabajador} style={styles.signatureImg} />
              ) : (
                <View style={{ height: 44 }} />
              )}
              <View style={styles.sigLine}>
                <Text style={{ fontFamily: "Helvetica-Bold" }}>
                  Firma del trabajador (Consentimiento informado)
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
        </View>

        {/* 14. NOTAS ACLARATORIAS / EVOLUCIONES / ÓRDENES MÉDICAS */}
        {notasEvolucion.length > 0 && (
          <View wrap={false}>
            <Text style={styles.sectionBar}>
              14. NOTAS ACLARATORIAS, EVOLUCIONES Y ÓRDENES MÉDICAS
            </Text>
            <View style={styles.table}>
              {notasEvolucion.map((n, idx) => (
                <View
                  key={n.id}
                  style={
                    idx === notasEvolucion.length - 1
                      ? styles.trLast
                      : styles.tr
                  }
                >
                  <Text style={[styles.labelCell, { width: "26%" }]}>
                    {n.tipo} · {new Date(n.created_at).toLocaleDateString("es-CO")}
                  </Text>
                  <Text style={[styles.valCellNoRight, { width: "74%" }]}>
                    {n.contenido}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* PIE DE PÁGINA NUMERADO CON SELLO DE TIEMPO */}
        <View style={styles.pageFooter} fixed>
          <Text>
            Historia Clínica Ocupacional Reservada · {numeroHistoria} · Emisión:{" "}
            {atencion.firmada_at
              ? new Date(atencion.firmada_at).toLocaleString("es-CO")
              : atencion.fecha}
          </Text>
          <Text
            render={({ pageNumber, totalPages }) =>
              `Página ${pageNumber} de ${totalPages}`
            }
          />
        </View>
      </Page>
    </Document>
  );
}
