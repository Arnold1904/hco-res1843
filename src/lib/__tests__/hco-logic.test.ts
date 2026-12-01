import test from "node:test";
import assert from "node:assert/strict";
import {
  calcularAntiguedadAnios,
  calcularEdad,
  calcularIMC,
  clasificarTensionAHA,
  DEFAULT_AUTORREPORTE,
  ENFASIS_OCUPACIONALES,
  formatearExposicionesPrevias,
  getDefaultClinicalData,
  SISTEMAS_REVISION,
} from "../hco-mvp-config";
import {
  esCargoAdministrativo,
  evaluarValorLaboratorio,
  validarDesgloseGineco,
} from "../hco-lab-ranges";
import {
  CATALOGO_CIE10_RES1843,
  consolidarConductaPorDiagnosticos,
} from "../hco-cie10-catalog";
import {
  calcularPaquetesAno,
  clasificarPerimetroAbdominalIDF,
  generarAlertasClinicas,
  sugerirConceptoOcupacional,
  validarCamposObligatoriosConsulta,
} from "../hco-alertas";

test("Catálogo CIE-10 contiene todos los diagnósticos de la plantilla Res. 1843 y deduplica recomendaciones", () => {
  assert.ok(
    CATALOGO_CIE10_RES1843.length >= 56,
    `Se esperaban al menos 56 diagnósticos y hay ${CATALOGO_CIE10_RES1843.length}`
  );

  // H521 y H522 comparten remisión Optometría, SVE visual y recMedica "Control anual por optometría."
  const consolidado = consolidarConductaPorDiagnosticos(["H521", "H522", "G560"]);
  assert.deepEqual(consolidado.remisiones, ["Optometría", "Fisiatría"]);
  assert.deepEqual(consolidado.sve, ["SVE visual", "SVE osteomuscular"]);
  assert.equal(
    consolidado.recomendacionesMedicas.filter((r) =>
      r.includes("Control anual por optometría")
    ).length,
    1
  );
  assert.equal(consolidado.restricciones.length, 1);
  assert.ok(consolidado.restricciones[0].includes("flexo-extensión de muñeca"));
});

test("Cálculos antropométricos, AHA, paquetes-año y perímetro abdominal IDF funcionan con exactitud", () => {
  assert.equal(
    calcularEdad("1990-06-15", new Date(2026, 11, 1)),
    36
  );

  const imcObesidad = calcularIMC("92", "170");
  assert.ok(imcObesidad);
  assert.equal(imcObesidad.imc, 31.8);
  assert.equal(imcObesidad.clasificacion, "Obesidad grado I");

  const taCrisis = clasificarTensionAHA("185", "122");
  assert.equal(taCrisis?.categoria, "Crisis hipertensiva");

  const taEst1 = clasificarTensionAHA("134", "82");
  assert.equal(taEst1?.categoria, "HTA Estadio 1");

  assert.equal(calcularPaquetesAno("20", "12"), 12);

  assert.equal(
    clasificarPerimetroAbdominalIDF("82", "F")?.categoria,
    "Aumentado"
  );
  assert.equal(
    clasificarPerimetroAbdominalIDF("85", "M")?.categoria,
    "Normal"
  );
});

test("Motor de alertas clínicas detecta hallazgos críticos y preventivos según Res. 1843", () => {
  const auto = structuredClone(DEFAULT_AUTORREPORTE);
  auto.habitos.cigarrillos_dia = "20";
  auto.habitos.anios_fumando = "15"; // 15 paq-año
  auto.gineco_obstetricos!.gestacion_actual = "Sí";

  const clin = getDefaultClinicalData("F");
  clin.signos_vitales.peso_kg = "88";
  clin.signos_vitales.talla_cm = "160"; // IMC 34.4
  clin.signos_vitales.ta_sistolica = "148";
  clin.signos_vitales.ta_diastolica = "94"; // HTA Estadio 2
  clin.enfasis = ["Trabajo en Alturas"];
  clin.paraclinicos[1].resultado = "Anormal"; // Audiometría

  const alertas = generarAlertasClinicas(auto, clin, "F");
  const ids = alertas.map((a) => a.id);

  assert.ok(ids.includes("ta-hta"));
  assert.ok(ids.includes("imc-obesidad"));
  assert.ok(ids.includes("tabaco-paq"));
  assert.ok(ids.includes("gestacion"));
  assert.ok(ids.includes("audio-anormal"));
  assert.ok(ids.includes("alturas-hallazgo"));
});

test("Sugerencia de concepto ocupacional se adapta al tipo de evaluación y restricciones", () => {
  assert.equal(
    sugerirConceptoOcupacional(
      "Ingreso",
      [{ codigo: "Z100", descripcion: "Sano", tipo: "Principal" }],
      "Sin restricciones."
    ),
    "Apto para el cargo sin restricciones"
  );

  assert.equal(
    sugerirConceptoOcupacional(
      "Retorno laboral",
      [{ codigo: "M544", descripcion: "Lumbago con ciática", tipo: "Principal" }],
      "No levantar cargas >12,5 kg por 3 meses."
    ),
    "Reintegro con restricciones"
  );

  assert.equal(
    sugerirConceptoOcupacional(
      "Egreso",
      [
        {
          codigo: "H833",
          descripcion: "Hipoacusia por ruido",
          tipo: "Principal",
          origen: "Laboral",
        },
      ],
      ""
    ),
    "Egreso: hallazgos sugestivos de enfermedad laboral — remitir a EPS/ARL"
  );
});

test("Validador de campos obligatorios bloquea cierre incompleto y aprueba historia completa", () => {
  const clinIncompleta = getDefaultClinicalData("M");
  const pendientesIniciales = validarCamposObligatoriosConsulta({
    tipoEvaluacion: "Post-incapacidad",
    clinicos: clinIncompleta,
    medico: {
      id: "1",
      documento: "123",
      nombre_completo: "Dr. Prueba",
      registro_medico: "RM 111",
      licencia_sst: "SST 222",
      firma_url: null,
    },
  });

  assert.ok(pendientesIniciales.some((p) => p.includes("Peso")));
  assert.ok(pendientesIniciales.some((p) => p.includes("Tensión arterial")));
  assert.ok(pendientesIniciales.some((p) => p.includes("Post-incapacidad")));

  clinIncompleta.signos_vitales.peso_kg = "74";
  clinIncompleta.signos_vitales.talla_cm = "174";
  clinIncompleta.signos_vitales.ta_sistolica = "120";
  clinIncompleta.signos_vitales.ta_diastolica = "78";
  clinIncompleta.signos_vitales.fc_lpm = "72";
  clinIncompleta.signos_vitales.fr_rpm = "16";
  clinIncompleta.analisis_tratamiento =
    "Paciente en condiciones funcionales para reintegro progresivo.";

  const pendientesFinales = validarCamposObligatoriosConsulta({
    tipoEvaluacion: "Post-incapacidad",
    clinicos: clinIncompleta,
    medico: {
      id: "1",
      documento: "123",
      nombre_completo: "Dr. Prueba",
      registro_medico: "RM 111",
      licencia_sst: "SST 222",
      firma_url: null,
    },
  });

  assert.deepEqual(pendientesFinales, []);
});

test("Formateo de exposiciones previas (16 riesgos), cálculo de antigüedad y 15 paraclínicos estándar", () => {
  const resumen = formatearExposicionesPrevias({
    ruido: { expuesto: "Sí", anios: "3" },
    polvos_fibras: { expuesto: "Sí", anios: "3" },
    cargas_pesadas: { expuesto: "Sí", anios: "4" },
    vibraciones: { expuesto: "No", anios: "" },
  });
  assert.equal(
    resumen,
    "Ruido (3 a), Polvos / fibras (3 a), Levantamiento de cargas pesadas (4 a)"
  );

  assert.equal(
    calcularAntiguedadAnios("2023-06-01", new Date(2026, 11, 1)),
    "3 año(s) y 6 mes(es)"
  );

  const clin = getDefaultClinicalData("F");
  assert.equal(clin.paraclinicos.length, 15);
  assert.ok(clin.paraclinicos.some((p) => p.nombre.includes("Rx de tórax")));
  assert.ok(clin.paraclinicos.some((p) => p.nombre.includes("Alcohol y SPA")));
});

test("Motor de rangos de laboratorio clasifica Normal/Anormal y dispara CIE-10 y remisión en valores graves", () => {
  const gliNormal = evaluarValorLaboratorio("Glicemia en ayunas", "92", "M");
  assert.equal(gliNormal?.clasificacion, "Normal");
  assert.equal(gliNormal?.esGrave, false);

  const gliGrave = evaluarValorLaboratorio("Glicemia en ayunas", "215", "M");
  assert.equal(gliGrave?.clasificacion, "Anormal");
  assert.equal(gliGrave?.codigoCIE10Sugerido, "E119");
  assert.equal(gliGrave?.esGrave, true);
  assert.equal(gliGrave?.remisionSugerida, "Medicina interna");

  const hbAnemiaMujer = evaluarValorLaboratorio("Hemograma / Cuadro hemático", "10.5", "F");
  assert.equal(hbAnemiaMujer?.clasificacion, "Anormal");
  assert.equal(hbAnemiaMujer?.codigoCIE10Sugerido, "D509");

  const colAlto = evaluarValorLaboratorio("Perfil lipídico", "255", "M");
  assert.equal(colAlto?.clasificacion, "Anormal");
  assert.equal(colAlto?.codigoCIE10Sugerido, "E785");
});

test("Reglas de negocio: cargo administrativo, desglose gineco-obstétrico, 16 órganos y 15 énfasis", () => {
  assert.equal(esCargoAdministrativo("Auxiliar administrativo"), true);
  assert.equal(esCargoAdministrativo("Ingeniero de sistemas"), true);
  assert.equal(esCargoAdministrativo("Soldador industrial"), false);

  assert.equal(
    validarDesgloseGineco({
      gestaciones: "0",
      partos: "0",
      cesareas: "0",
      abortos: "0",
      legrados: "0",
      ectopicos: "0",
    }),
    null
  );

  assert.ok(
    typeof validarDesgloseGineco({
      gestaciones: "2",
      partos: "0",
      cesareas: "0",
      abortos: "0",
      legrados: "0",
      ectopicos: "0",
    }) === "string"
  );

  assert.equal(
    validarDesgloseGineco({
      gestaciones: "2",
      partos: "1",
      cesareas: "1",
      abortos: "0",
      legrados: "0",
      ectopicos: "0",
    }),
    null
  );

  assert.equal(SISTEMAS_REVISION.length, 16);
  assert.ok(ENFASIS_OCUPACIONALES.includes("Actividades Subacuáticas"));
  assert.ok(ENFASIS_OCUPACIONALES.includes("Cardiovascular"));
  assert.ok(ENFASIS_OCUPACIONALES.includes("Vestibular"));
  assert.ok(ENFASIS_OCUPACIONALES.includes("Actividad Deportiva"));
});
