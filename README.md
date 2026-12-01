# HCO Colombia — Historia Clínica Ocupacional (Resolución 1843 de 2025)

Plataforma web integral para la gestión de **Evaluaciones Médicas Ocupacionales** conforme a la **Resolución 1843 de 2025 del Ministerio del Trabajo de Colombia** y la **Ley 1581 de 2012**.

## Características Principales

- **Soporte Multi-IPS / Multi-Sede SST**: Administración de múltiples prestadores SST con membrete oficial dinámico.
- **Admisiones y Portal Móvil QR (`/qr/[token]`)**: Autodiligenciamiento previo por parte del trabajador (historia laboral GTC 45, antecedentes, gineco-obstétricos con aviso arts. 21-22, hábitos con paquetes-año, esquema de vacunación, 16 síntomas actuales, 3 consentimientos explícitos y **firma digital táctil en `<canvas>`**).
- **Seguridad e Inmutabilidad (Arts. 30-31)**: Row Level Security (RLS) en Supabase PostgreSQL, RPCs `SECURITY DEFINER` por token UUID único y trigger en base de datos que impide modificar o eliminar historias clínicas en estado `firmada`.
- **Consulta Médica Inductiva en 4 Pestañas**:
  - Contador en tiempo real de campos obligatorios pendientes.
  - Perfil del cargo y matriz de peligros recibidos (Art. 16) + niveles de exposición GTC 45.
  - Cálculos en vivo de **IMC**, **Tensión Arterial (AHA)** y **Riesgo Cardiometabólico por Perímetro Abdominal (IDF)**.
  - Motor de **Alertas Clínicas Automáticas** y catálogo inductivo de **56 diagnósticos CIE-10** que consolida sin duplicados recomendaciones ocupacionales, recomendaciones médicas, restricciones, especialidades de remisión y Sistemas de Vigilancia Epidemiológica (**SVE**).
- **3 Documentos Oficiales en PDF (`@react-pdf/renderer`)**:
  1. **Certificado de Evaluación Médica Ocupacional** (para el empleador, **cero diagnósticos CIE-10** por reserva legal, art. 19).
  2. **Historia Clínica Ocupacional Completa** (custodia reservada mínima de 20 años, art. 29 y 30).
  3. **Orden de Remisión / Valoración Médica** (exclusiva para el trabajador / EPS).

## Requisitos e Instalación

1. Instalar dependencias:
   ```bash
   npm install
   ```

2. Configurar variables de entorno copiando `.env.local.example` a `.env.local`:
   ```bash
   cp .env.local.example .env.local
   ```

3. Ejecutar el esquema SQL completo en el **SQL Editor** de Supabase:
   - Proyecto nuevo: `supabase/schema.sql`
   - Migración incremental: `supabase/migrations/001_res1843_complete.sql`

4. Iniciar servidor de desarrollo:
   ```bash
   npm run dev
   ```

## Scripts Disponibles

- `npm run dev` — Servidor local Next.js (`http://localhost:3000`)
- `npm run typecheck` — Verificación estática TypeScript (`tsc --noEmit`)
- `npm test` — Pruebas unitarias del motor clínico e inductivo CIE-10
- `npm run build` — Compilación optimizada para producción
