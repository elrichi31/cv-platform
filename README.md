# ATS Resume Scorer & Generator

Aplicación web para **puntuar currículums contra filtros ATS** (Applicant Tracking Systems
como Workday, Greenhouse, Lever), descubrir keywords faltantes frente a una oferta, y
**generar un CV optimizado y descargable** con texto seleccionable (requisito core de ATS).

Construida con Next.js 16, TypeScript, Tailwind y OpenAI.

## Features

1. **Subir y puntuar** — Sube un CV en PDF o DOCX y obtén:
   - Un **score 0-100** con desglose por categoría (estructura, contacto, formato, longitud,
     verbos de acción, métricas, keywords técnicas).
   - **Recomendaciones priorizadas** por impacto (alto/medio/bajo).
2. **Match con job description** — Pega una oferta y ve qué keywords del puesto tiene tu CV
   y cuáles le faltan, con un % de cobertura.
3. **Generar CV ATS** — Editor por secciones que produce un PDF de una sola columna,
   fuente estándar y orden de lectura lineal: legible al 100% por cualquier ATS.

## Cómo funciona el score (híbrido)

| Capa | Peso | Qué hace |
|---|---|---|
| **Reglas locales** (`lib/ats-rules.ts`) | 60% | Determinístico, gratis e instantáneo. Detecta secciones, contacto parseable, texto corrupto (señal de PDF en columnas/imagen), longitud, verbos de acción, métricas y tecnologías. |
| **OpenAI** (`lib/openai.ts`) | 40% | `gpt-4o-mini` da feedback cualitativo y un score. **Opcional**: sin API key la app sigue funcionando solo con reglas. |

`finalScore = round(rulesScore * 0.6 + aiScore * 0.4)`

## Stack

- **Next.js 16** (App Router, Turbopack) + TypeScript + Tailwind CSS
- **unpdf** — parsing de PDF en serverless (cero dependencias nativas, funciona en Vercel)
- **mammoth** — extracción de texto de .docx
- **@react-pdf/renderer** — generación de PDF con texto seleccionable (no imágenes)
- **openai** — análisis con IA (`gpt-4o-mini`)

## Desarrollo local

```bash
npm install
cp .env.example .env.local   # añade tu OPENAI_API_KEY (opcional)
npm run dev
```

Abre http://localhost:3000

> Sin `OPENAI_API_KEY` la app funciona con el score de reglas locales y desactiva el
> feedback de IA (degradación elegante).

## Deploy en Dokploy (Dockerfile)

El Dockerfile usa Node 24, build multi-etapa y salida standalone de Next.js.
La imagen ejecuta el servidor de producción como usuario no root e incluye
los assets estáticos y un healthcheck HTTP. No requiere una base de datos ni
un volumen persistente: los documentos se editan localmente en el navegador.

En una aplicación de Dokploy configura:

- Repositorio: `elrichi31/cv-platform`.
- Rama: `main`.
- Build Path: `/` (raíz del repositorio).
- Docker Context Path: `.`.
- Docker Build Stage: vacío (usa la etapa final `runner`).
- Build Type: `Dockerfile`.
- Dockerfile Path: `Dockerfile`.
- Puerto del dominio: `3000`; configura el dominio y HTTPS en Dokploy.
- Variable opcional de runtime: `OPENAI_API_KEY`. Sin ella funcionan el editor,
  la exportación PDF y el análisis por reglas; no se ejecuta el análisis con IA.

No copies `.env.local` ni claves en el Dockerfile o en argumentos de build.
No es necesario publicar el puerto del contenedor directamente al host.
El build necesita acceso a npm y Google Fonts; la aplicación usa `next/font`
para descargar e incluir las fuentes durante la compilación.

Prueba manual de la imagen, en una máquina con Docker disponible:

```bash
docker build -t cv-platform .
docker run --rm -p 3000:3000 cv-platform
# Opcional: añade --env-file .env.local antes del nombre de la imagen.
```

Validación local: `npm test`, `npm run lint` y `npm run build`.
En producción los cambios no se guardan automáticamente: descarga el `.tex`.
La imagen incluye Tectonic 0.15.0 (amd64/arm64) y precarga los paquetes del
archivo `/ejemplo-latex.tex`. Puede descargar paquetes adicionales al compilar,
por lo que requiere acceso saliente a los servidores del bundle de Tectonic.
Opcionalmente monta un volumen en `/app/.cache` para conservar la caché entre
recreaciones del contenedor; debe ser escribible por UID/GID 1001.

## Importación de LaTeX real

Importa un `.tex` UTF-8 con `\\documentclass`: el editor detecta el formato,
compila con Tectonic y muestra/descarga el PDF con el diseño del documento.
No aplica las plantillas del editor por campos a documentos completos.
Sin `\\documentclass`, mantiene la sintaxis simplificada y su vista de lectura.
Puedes descargar un documento de ejemplo en `/ejemplo-latex.tex`.

Actualmente admite un solo archivo autónomo, no ZIP, imágenes, `.bib`, `.cls`
ni proyectos multiarchivo. La compatibilidad depende del bundle de paquetes de
Tectonic; no garantiza compatibilidad con cualquier proyecto de Overleaf o LuaLaTeX.
La compilación tiene límite de 90 segundos y 50.000 caracteres por documento.
Se usa `--untrusted`, pero aún no hay aislamiento dedicado por compilación ni
límites globales de concurrencia: úsalo como prototipo privado, no como servicio
público endurecido.

En desarrollo instala Tectonic 0.15.0 y ponlo en PATH o define `TECTONIC_PATH`
con la ruta absoluta al ejecutable. Los tests de integración necesitan el motor.
En Docker ya viene instalado. La compilación nativa no está preparada para el
runtime serverless de Vercel; usa Dokploy/Docker para esta función.

## Deploy en Vercel

1. Sube el repo a GitHub e impórtalo en Vercel.
2. Añade la variable de entorno `OPENAI_API_KEY` en el dashboard de Vercel.
3. Deploy. Las rutas API corren en el runtime de Node (no Edge).

> Nota: Vercel limita el payload serverless a **4.5MB**. La app valida el tamaño del
> archivo en el cliente antes de subir.

## Estructura

```
app/
  page.tsx                 # UI con tabs (Subir/puntuar · Generar)
  api/parse/route.ts       # archivo -> texto (unpdf / mammoth)
  api/score/route.ts       # texto (+ job desc) -> score híbrido
  api/generate-pdf/route.tsx  # datos -> PDF ATS-safe (react-pdf)
components/
  analyzer.tsx             # flujo subir -> puntuar -> resultados
  score-card.tsx           # score circular + desglose
  recommendations-list.tsx # fortalezas + recomendaciones
  cv-editor.tsx            # editor por secciones -> descarga PDF
lib/
  ats-rules.ts             # reglas determinísticas (60% del score)
  keyword-match.ts         # extracción y match de keywords
  openai.ts                # cliente + prompt de IA (JSON output)
  pdf-template.tsx         # plantilla react-pdf ATS-safe
  types.ts                 # tipos compartidos
```

## Limitaciones (MVP)

- **PDFs escaneados** (solo imagen): `unpdf` devuelve texto vacío; la app lo detecta y avisa,
  pero no hace OCR.
- **Sin persistencia**: no hay login ni historial guardado (por diseño en el MVP).
