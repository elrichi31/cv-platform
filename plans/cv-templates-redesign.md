# Plan de Implementación: Rediseño de Templates de CV

## Contexto y motivación

La app actual tiene 4 templates (`classic`, `modern`, `compact`, `serif`) definidos en
`lib/pdf-template.tsx` (función `makeStyles` + objeto `THEMES`). Los templates comparten
mucha lógica pero tienen problemas de espaciado, jerarquía tipográfica y falta de
personalidad visual. Esta investigación está basada en estándares ATS 2025-2026.

---

## Investigación: Qué debe tener un buen CV (fuentes: Kickresume, Enhancv, Novorésumé, Jobscan, Indeed)

### Jerarquía tipográfica obligatoria

| Elemento               | Tamaño        | Estilo         |
|------------------------|---------------|----------------|
| Nombre completo        | 20–24pt       | Bold           |
| Título profesional     | 13–14pt       | Regular, gris  |
| Datos de contacto      | 9–10pt        | Regular        |
| Encabezados de sección | 11–12pt       | Bold + uppercase o small-caps |
| Cargo / título de rol  | 10–11pt       | Bold           |
| Empresa / institución  | 9–10pt        | Italic, gris   |
| Texto de bullets       | 10pt          | Regular        |

### Espaciado correcto

- Margen de página: 38–46pt vertical, 46–54pt horizontal (ya bien configurado)
- Entre nombre y título profesional: **6–8pt**
- Entre título profesional y contacto: **4–6pt**
- Entre sección y su contenido: **4–5pt**
- Entre entradas de experiencia/educación: **6–8pt**
- Espacio antes de cada sección (su `marginTop`): **12–16pt**

### Reglas ATS que NO romper (ya cumplidas, mantener)

- Una sola columna
- Sin tablas
- Sin imágenes ni iconos PNG/JPG
- Fuentes embebidas: Helvetica, Times-Roman (disponibles en @react-pdf/renderer sin registro)
- Texto seleccionable (no image-PDF)
- Contacto en el body del documento, nunca en header/footer del PDF

### Paleta de colores recomendada

- Texto principal: `#1a1a1a` (casi negro)
- Texto secundario (empresa, fechas): `#555555`
- Accent 1 color máximo, aplicado solo a: nombre, encabezados de sección, líneas separadoras
- Colores seguros para accent: navy `#1e3a5f`, teal `#0e7490`, slate `#475569`, burgundy `#7c2d3e`, charcoal `#374151`
- Fondo: blanco `#ffffff` siempre

### Secciones recomendadas (en orden de prioridad ATS)

1. Datos de contacto (nombre, email, teléfono, ciudad, LinkedIn, GitHub)
2. Perfil / Resumen profesional (2-3 líneas con keywords)
3. Experiencia profesional
4. Educación
5. Habilidades técnicas
6. Certificaciones
7. Proyectos
8. Idiomas

> **IMPORTANTE — corrección de un error del plan original**: la app NO tiene todas estas
> secciones. `CVData` en `lib/types.ts` tiene: `fullName`, `title`, `email`, `phone`,
> `location`, `linkedin`, `github`, `summary`, `experience`, `education`, `skills`,
> `certifications`, `languages`. **NO existe `projects`**. El render en `ResumePDF`
> (`lib/pdf-template.tsx`) tampoco renderiza proyectos.
>
> El CV de LaTeX (`CV_NICOLAS_MOINA_FUES.tex`) SÍ tiene una sección de Proyectos
> destacada (Honeypot-AI, API de Seguros, Notes-AI, BethaSpend). Si se quiere paridad
> con el CV de LaTeX, hay que AÑADIR la sección de Proyectos — esto está cubierto como
> **Paso 7 (opcional)** abajo, con todos sus sub-cambios. Mientras no se ejecute el
> Paso 7, los templates rediseñados simplemente no mostrarán proyectos. El orden del
> resto de secciones en `ResumePDF` ya es correcto; no hay que moverlas.

---

## Estado actual de los templates

### Problemas identificados en el código actual

1. **Espaciado del header roto**: `marginBottom` en elementos `Text` de @react-pdf/renderer
   no se aplica de forma confiable. Actualmente se usan `View` wrappers pero los valores
   no producen el espacio visual esperado.

2. **Título profesional demasiado pequeño**: `t.base + 3 = 13pt` debería estar bien, pero
   visualmente aparece aplastado contra el nombre porque el wrapper `View` tiene
   `marginBottom: 2` que es insuficiente.

3. **Template `compact`**: `base: 9, gap: 9` hace que el texto quede ilegible en pantalla
   aunque sirva para imprimir. Falta ajustar para que sea compacto pero legible.

4. **Template `serif`**: El `headerAlign: "center"` hace que el header centrado tenga
   una línea separadora (`headerRule`) pero los otros templates no. Esto crea inconsistencia.

5. **Colores**: `classic` usa `accent: "#1a1a1a"` (negro) — no hay acento real, todo se
   ve igual de peso. Debería tener un acento sutil para los headers de sección.

6. **`sectionStyle: "plain"`** en `compact` no tiene separador visual entre secciones,
   lo que hace difícil escanear el documento visualmente.

---

## Plan de implementación

### Paso 1 — Arreglar el espaciado del header (prioridad crítica)

**Archivo**: `ats-resume-app/lib/pdf-template.tsx`

**Diagnóstico correcto del problema** (el plan original lo explicaba mal):
@react-pdf/renderer SÍ respeta `marginBottom` tanto en `View` como en `Text`. El
problema real es que hay **márgenes duplicados que compiten**: el estilo `styles.name`
ya tiene `marginBottom: 2`, `styles.title` tiene `marginBottom: 3`, y además el código
actual envuelve cada uno en un `<View style={{ marginBottom: 6 }}>`. El resultado es un
espacio inconsistente y difícil de razonar, y los valores efectivos no son los que uno
cree fijar.

**Solución**: centralizar TODO el espaciado vertical del header en una sola fuente de
verdad — los `View` wrapper — y poner a `0` los `marginBottom`/`marginTop` internos de
`styles.name`, `styles.title` y `styles.contact`. Así el gap efectivo es exactamente el
valor del wrapper, sin sumas ocultas.

**Cambios en la interfaz `Theme`**: añadir dos propiedades nuevas:
```typescript
headerNameGap: number;   // espacio entre nombre y título profesional
headerTitleGap: number;  // espacio entre título profesional y contacto
```

Valores por template (añadir a CADA entrada de `THEMES`):
- `classic`: `headerNameGap: 6`, `headerTitleGap: 4`
- `modern`: `headerNameGap: 6`, `headerTitleGap: 4`
- `compact`: `headerNameGap: 3`, `headerTitleGap: 2`
- `serif`: `headerNameGap: 7`, `headerTitleGap: 5`
- (los nuevos `navy` y `minimal` traen los suyos en el Paso 3)

**Cambios en `makeStyles`** — poner a cero los márgenes internos para evitar doble margen:
```typescript
// ANTES
name:    { fontSize: t.base + 12, fontFamily: t.fontBold, color: t.accent, textAlign: t.headerAlign, marginBottom: 2 },
title:   { fontSize: t.base + 3,  color: "#555", marginTop: 0, marginBottom: 3, textAlign: t.headerAlign },
contact: { fontSize: t.base - 1,  color: "#444", marginTop: 0, marginBottom: 0, textAlign: t.headerAlign },

// DESPUÉS (sin marginBottom/marginTop — el espaciado lo da el View wrapper)
name:    { fontSize: t.base + 12, fontFamily: t.fontBold, color: t.accent, textAlign: t.headerAlign },
title:   { fontSize: t.base + 3,  color: "#555", textAlign: t.headerAlign },
contact: { fontSize: t.base - 1,  color: "#444", textAlign: t.headerAlign },
```

**Cambios en el render** (función `ResumePDF`, bloque del header):
```tsx
// ANTES (actual — gaps hardcodeados en 6)
<View style={{ marginBottom: 6 }}>
  <Text style={styles.name}>{data.fullName}</Text>
</View>
{data.title ? (
  <View style={{ marginBottom: 6 }}>
    <Text style={styles.title}>{data.title}</Text>
  </View>
) : null}
<Text style={styles.contact}>{contactParts.join("   |   ")}</Text>
{theme.headerAlign === "center" ? <View style={styles.headerRule} /> : null}

// DESPUÉS (gaps desde el tema; contacto también envuelto con gap fijo de 8)
<View style={{ marginBottom: theme.headerNameGap }}>
  <Text style={styles.name}>{data.fullName}</Text>
</View>
{data.title ? (
  <View style={{ marginBottom: theme.headerTitleGap }}>
    <Text style={styles.title}>{data.title}</Text>
  </View>
) : null}
<View style={{ marginBottom: 8 }}>
  <Text style={styles.contact}>{contactParts.join("   |   ")}</Text>
</View>
{theme.showHeaderRule ? <View style={styles.headerRule} /> : null}
```

> Nota: la última línea usa `theme.showHeaderRule` (bandera nueva), NO
> `theme.headerAlign === "center"`. Ver Paso 2 (template `modern`) para por qué.

---

### Paso 2 — Rediseñar los 4 templates existentes

**Archivo**: `ats-resume-app/lib/pdf-template.tsx`, objeto `THEMES`

#### Template: `classic` (renombrar a "Clásico")

Inspiración: Harvard resume format, Goldman Sachs style.
- Sin color accent (todo negro/gris), líneas finas grises como separador
- Muy limpio, conservador, máxima compatibilidad ATS

```typescript
classic: {
  font: "Helvetica",
  fontBold: "Helvetica-Bold",
  fontItalic: "Helvetica-Oblique",
  accent: "#1a1a1a",       // negro puro para nombre y secciones
  rule: "#cccccc",         // gris muy claro para líneas
  headerAlign: "left",
  sectionStyle: "underline",
  base: 10,
  gap: 14,
  uppercaseHeaders: true,
  headerNameGap: 6,
  headerTitleGap: 4,
  showHeaderRule: false,
}
```

Estilo visual del `name`: `fontSize: 22, fontFamily: fontBold, color: "#1a1a1a"`
Estilo visual del `title`: `fontSize: 13, color: "#555555"`
Separadores de sección: línea gris `#cccccc` de 0.75pt

#### Template: `modern` (mantener nombre)

Inspiración: Google/tech-company resume, Novorésumé "Prague" style.
- Accent color teal `#0e7490` para nombre y barras de sección
- Barra lateral izquierda de 3pt en cada section header

```typescript
modern: {
  font: "Helvetica",
  fontBold: "Helvetica-Bold",
  fontItalic: "Helvetica-Oblique",
  accent: "#0e7490",       // teal
  rule: "#0e7490",
  headerAlign: "left",
  sectionStyle: "bar",
  base: 10,
  gap: 15,
  uppercaseHeaders: true,
  headerNameGap: 6,
  headerTitleGap: 4,
  showHeaderRule: true,    // NUEVO: línea bajo el header (ver abajo)
}
```

Diferencia del actual: el nombre lleva `color: accent` (teal), que ya estaba.
Añadir: una línea horizontal delgada después del bloque de contacto para separar
visualmente el header del body. Esto NO rompe ATS porque es un border de un View,
no una imagen.

**CORRECCIÓN IMPORTANTE de una falla del plan original**: en el código actual la línea
`headerRule` solo se dibuja con la condición `theme.headerAlign === "center"`. Como
`modern` es `headerAlign: "left"`, esa condición NUNCA dibujaría la línea aquí. Por eso
se introduce una bandera dedicada `showHeaderRule: boolean` en la interfaz `Theme`, y la
condición del render pasa a ser `theme.showHeaderRule ? <View style={styles.headerRule}/> : null`.

**Cambio en la interfaz `Theme`**: añadir `showHeaderRule: boolean;`

**Valores de `showHeaderRule` por template** (añadir a cada entrada de `THEMES`):
- `classic`: `false`
- `modern`: `true`
- `compact`: `false`
- `serif`: `true`  (este ya mostraba línea por ser center; ahora se controla por la bandera)
- `navy`: `false`
- `minimal`: `false`

El estilo `headerRule` queda: `{ marginTop: 8, borderBottom: "1pt solid {t.rule}" }`
(usa el `rule` del tema; para `modern` será teal, para `serif` gris).

#### Template: `compact` (renombrar internamente, nombre UI "Compacto")

Inspiración: Kickresume "compact" style para candidatos senior con mucha experiencia.
- Base más pequeña (`9pt`) pero con separadores `plain` que ayudan a escanear
- Añadir una línea de puntos (`····`) como separador de sección en lugar de nada

Problema actual: `sectionStyle: "plain"` no tiene ningún separador visual, lo que
dificulta escanear el documento cuando el texto es denso.

**Decisión (corrige una contradicción del plan original)**: se cambia a
`sectionStyle: "underline"` con una línea muy delgada. El plan original decía en prosa
"mantener plain" pero en el código ponía "underline" — eran incompatibles. La opción
final es **underline con línea fina**, porque en un template denso la línea ayuda a
separar secciones mejor que solo espacio en blanco (que es escaso en compact).

```typescript
compact: {
  font: "Helvetica",
  fontBold: "Helvetica-Bold",
  fontItalic: "Helvetica-Oblique",
  accent: "#374151",       // charcoal oscuro
  rule: "#d1d5db",         // gris claro
  headerAlign: "left",
  sectionStyle: "underline",
  base: 9,
  gap: 9,
  uppercaseHeaders: true,
  headerNameGap: 3,
  headerTitleGap: 2,
  showHeaderRule: false,
}
```

**Detalle adicional**: el grosor de la línea de `sectionUnderline` es `1pt` para todos
los templates. Si se quiere que `compact` tenga una línea más fina (`0.5pt`), NO se puede
hardcodear en `makeStyles` porque ese estilo es compartido. Habría que añadir una
propiedad `ruleWidth?: number` al tema (default 1) y usar
`borderBottom: \`${t.ruleWidth ?? 1}pt solid ${t.rule}\``. Esto es opcional; si se omite,
compact usará 1pt como los demás (aceptable).

#### Template: `serif` (renombrar UI a "Formal" o mantener "Editorial")

Inspiración: academic CV, consulting/law firm resume, Enhancv "Stockholm" style.
- Times-Roman, header centrado, línea separadora bajo el header
- Section headers en minúsculas con kerning: `uppercaseHeaders: false`

```typescript
serif: {
  font: "Times-Roman",
  fontBold: "Times-Bold",
  fontItalic: "Times-Italic",
  accent: "#1a1a1a",
  rule: "#888888",
  headerAlign: "center",
  sectionStyle: "underline",
  base: 10.5,
  gap: 13,
  uppercaseHeaders: false,
  headerNameGap: 7,
  headerTitleGap: 5,
  showHeaderRule: true,
}
```

El `headerRule` (línea bajo el bloque de contacto) ya existe para este template.
**Cambio respecto al código actual**: la condición del render deja de ser
`theme.headerAlign === "center"` y pasa a `theme.showHeaderRule` (ver Paso 1 y la
sección de `modern`). Como `serif` tiene `showHeaderRule: true`, la línea se sigue
dibujando igual que antes. El `headerAlign: "center"` solo controla la alineación del
texto, ya no la línea.

---

### Paso 3 — Añadir 2 nuevos templates

#### Template nuevo: `navy` — "Ejecutivo"

Inspiración: resume bancario/financiero, Kickresume "Prague dark", Goldman Sachs style.
- Accent color navy `#1e3a5f` para nombre y section headers
- Section header con fondo de color completo (banda de color) — implementable con
  `backgroundColor` en el View del section header
- Solo ATS-safe porque es texto sobre fondo de color, no una imagen

**Advertencia importante**: @react-pdf/renderer soporta `backgroundColor` en `View`.
El texto dentro debe ser blanco `#ffffff` para contraste. Esto es ATS-safe porque el
texto es texto real, no una imagen.

**Archivos a modificar**:
1. `lib/types.ts`: añadir `"navy"` al tipo `TemplateId`
2. `lib/types.ts`: añadir entrada en array `TEMPLATES`
3. `lib/pdf-template.tsx`: añadir entrada en `THEMES`
4. `lib/pdf-template.tsx`: añadir nuevo `sectionStyle: "filled"` en la función `Section`
5. `components/template-gallery.tsx`: añadir entrada en `PREVIEW`

**Valores del theme**:
```typescript
navy: {
  font: "Helvetica",
  fontBold: "Helvetica-Bold",
  fontItalic: "Helvetica-Oblique",
  accent: "#1e3a5f",
  rule: "#1e3a5f",
  headerAlign: "left",
  sectionStyle: "filled",    // NUEVO: band de color con texto blanco
  base: 10,
  gap: 14,
  uppercaseHeaders: true,
  headerNameGap: 6,
  headerTitleGap: 4,
  showHeaderRule: false,
}
```

**Cambios en la interfaz `Theme`**:
```typescript
sectionStyle: "underline" | "bar" | "plain" | "filled";
```

**Cambios en la función `Section`** para manejar `"filled"`:
```tsx
// En makeStyles, añadir:
sectionFilled: {
  ...sectionHeaderBase,
  backgroundColor: t.accent,
  color: "#ffffff",
  paddingVertical: 3,
  paddingHorizontal: 6,
  marginTop: t.gap,
  marginBottom: 5,
}

// En el componente Section, añadir rama:
const headerStyle =
  theme.sectionStyle === "bar"    ? styles.sectionBar :
  theme.sectionStyle === "plain"  ? styles.sectionPlain :
  theme.sectionStyle === "filled" ? styles.sectionFilled :
  styles.sectionUnderline;
```

**Thumbnail en `template-gallery.tsx`**:
```typescript
navy: { accent: "#1e3a5f", align: "left", section: "filled" }
```

Actualizar el componente `Thumbnail` para renderizar la mini-band de color cuando
`p.section === "filled"`:
```tsx
// Donde está el div del SectionBlock header:
p.section === "filled"
  ? <div className="h-[4px] w-2/5 rounded-sm" style={{ background: p.accent }} />
  : // ... lógica actual
```

**Entrada en `TEMPLATES`**:
```typescript
{
  id: "navy",
  name: "Ejecutivo",
  description: "Bands de color en secciones. Estilo bancario y corporativo.",
  accent: true,
}
```

---

#### Template nuevo: `minimal` — "Minimalista"

Inspiración: Apple job application style, Bento resume, "less is more" trend 2025.
- Cero líneas separadoras, solo espacio en blanco como jerarquía
- Nombre en un tamaño grande pero sin bold (peso `normal`) para efecto minimalista
- Section headers en `10pt` con `letterSpacing: 1.5` en uppercase
- Sin accent de color (todo en escala de grises)

**Archivos a modificar**: mismos 4 que el template `navy` (types.ts x2, pdf-template.tsx x2, template-gallery.tsx)

**Valores del theme**:
```typescript
minimal: {
  font: "Helvetica",
  fontBold: "Helvetica-Bold",
  fontItalic: "Helvetica-Oblique",
  accent: "#1a1a1a",
  rule: "#e5e7eb",          // gris muy claro, casi invisible
  headerAlign: "left",
  sectionStyle: "plain",
  base: 10,
  gap: 16,                  // más espacio entre secciones = jerarquía visual
  uppercaseHeaders: true,
  headerNameGap: 8,
  headerTitleGap: 6,
  showHeaderRule: false,
  nameBold: false,          // el nombre va en peso normal (look minimalista)
}
```

**Diferencia visual clave**: el nombre NO usa `fontBold`. Requiere añadir propiedad
opcional `nameBold?: boolean` a la interfaz `Theme` (default `true`; solo `minimal` lo
pone en `false`):
```typescript
interface Theme {
  // ... existentes ...
  nameBold?: boolean;  // undefined/true = bold; false = peso normal
}
```

**CORRECCIÓN de una falla del plan original**: el patrón
`<Text style={[styles.name, !theme.nameBold && {...}]}>` es frágil (mezcla booleanos en
el array de estilos). En su lugar, resolver el `fontFamily` del nombre DENTRO de
`makeStyles`, donde `t` está disponible:
```typescript
// en makeStyles, el estilo name:
name: {
  fontSize: t.base + 12,
  fontFamily: t.nameBold === false ? t.font : t.fontBold,
  color: t.accent,
  textAlign: t.headerAlign,
},
```
Así el render del nombre queda limpio: `<Text style={styles.name}>{data.fullName}</Text>`,
sin lógica condicional en el JSX. Como `nameBold` es opcional, los 5 templates que no lo
declaran caen en `t.fontBold` (bold), que es el comportamiento actual — sin regresión.

Los section headers en `plain` tienen solo `marginTop: t.gap` como separador.
Para `minimal`, el `gap: 16` hace que ese espacio sea suficiente señal visual.

**Entrada en `TEMPLATES`**:
```typescript
{
  id: "minimal",
  name: "Minimalista",
  description: "Sin líneas. Solo tipografía y espacio en blanco.",
  accent: false,
}
```

**Thumbnail en `template-gallery.tsx`**:
```typescript
minimal: { accent: "#1a1a1a", align: "left", section: "plain" }
```

---

### Paso 4 — Actualizar la galería de thumbnails

**Archivo**: `ats-resume-app/components/template-gallery.tsx`

El objeto `PREVIEW` necesita 2 entradas nuevas (`navy`, `minimal`).
El tipo `TemplateId` en el `Record` se actualiza automáticamente al cambiar `types.ts`.

El componente `Thumbnail` necesita manejar `section: "filled"` para el template `navy`.
Cambio concreto: en el `div` del `SectionBlock` que representa el header de sección,
añadir una rama para `filled` que muestre un div de color completo en lugar de solo
una línea.

---

### Paso 5 — Actualizar `TEMPLATES` (descripciones + 2 entradas nuevas) en la UI

**Archivo**: `ats-resume-app/lib/types.ts`, array `TEMPLATES`

Este es el **bloque canónico** del array `TEMPLATES` — reemplaza el array completo por
este. Incluye tanto las descripciones actualizadas de los 4 existentes como las 2 nuevas
entradas (`navy`, `minimal`) mencionadas en el Paso 3. Si los Pasos 2/3 mostraron texto
de descripción distinto, ESTE bloque es el que manda:

```typescript
export const TEMPLATES: TemplateMeta[] = [
  {
    id: "classic",
    name: "Clásico",
    description: "Sobrio y limpio. Sin color. Ideal para banca, finanzas y consultoría.",
    accent: false,
  },
  {
    id: "modern",
    name: "Moderno",
    description: "Acento teal. Barras de sección. Perfecto para startups y tech.",
    accent: true,
  },
  {
    id: "compact",
    name: "Compacto",
    description: "Texto más denso. Para candidatos senior con mucha experiencia.",
    accent: false,
  },
  {
    id: "serif",
    name: "Editorial",
    description: "Tipografía serif y header centrado. Look académico y formal.",
    accent: false,
  },
  {
    id: "navy",
    name: "Ejecutivo",
    description: "Bands de color navy en secciones. Estilo corporativo y bancario.",
    accent: true,
  },
  {
    id: "minimal",
    name: "Minimalista",
    description: "Sin líneas. Solo espacio en blanco. El más moderno y limpio.",
    accent: false,
  },
];
```

---

### Paso 6 — Ajustar el grid de la galería para 6 templates

**Archivo**: `ats-resume-app/components/template-gallery.tsx`

La galería usa `grid-cols-2 sm:grid-cols-4`. Con 6 templates, NO usar 6 columnas en una
sola fila: el panel del editor es solo la mitad de la pantalla (`lg:w-1/2` en
`cv-editor.tsx`), así que 6 thumbnails en fila quedarían comprimidos a ~80-100px y los
mini-mockups se verían ilegibles. Mejor 3 columnas en desktop (2 filas de 3):

```tsx
// ANTES
<div className="grid grid-cols-2 gap-3 sm:grid-cols-4">

// DESPUÉS
<div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
```

Esto da 2 columnas en móvil y 3 en pantallas ≥sm (dos filas de 3 thumbnails), tamaño
cómodo dentro del panel de media pantalla.

---

### Nota técnica sobre `sectionBar` y `sectionFilled` (alineación)

Tanto `sectionBar` (template `modern`) como `sectionFilled` (template `navy`) usan
`paddingLeft`/`paddingHorizontal` que desplazan el TEXTO del encabezado hacia adentro.
Los bullets y el cuerpo de cada sección NO llevan ese padding, así que el encabezado
queda ligeramente desalineado a la izquierda respecto al contenido. Esto es estético y
aceptable (es el look de esos estilos), pero si se quiere alineación perfecta, el cuerpo
de la sección tendría que llevar el mismo `paddingLeft`. NO hacerlo por ahora — solo
queda documentado para que no se "arregle" por error rompiendo el diseño intencional.

---

## Paso 7 (OPCIONAL) — Añadir sección de Proyectos

> Solo ejecutar si se quiere paridad con el CV de LaTeX. Es independiente del rediseño de
> templates (Pasos 1-6); puede hacerse antes o después. Si se omite, todo lo demás funciona.

Este paso es más grande porque toca el modelo de datos y el editor, no solo el PDF.

**7a. `lib/types.ts`** — nuevo tipo y campo:
```typescript
export interface CVProject {
  name: string;
  url: string;          // ej. "github.com/elrichi31/honeypot-ai" o "Demo en vivo"
  description: string;  // párrafo descriptivo
  stack: string;        // ej. "Next.js, Fastify, PostgreSQL, Docker"
}
```
Añadir a `CVData`: `projects: CVProject[];`

**7b. `lib/sample-cv.ts`** — poblar `SAMPLE_CV.projects` con los 4 proyectos del CV de
LaTeX (Honeypot-AI, API de Gestión de Seguros, Notes-AI, BethaSpend) y añadir
`projects: []` a `EMPTY_CV`. (Copiar textos del `.tex`.)

**7c. `lib/pdf-template.tsx`** — renderizar la sección en `ResumePDF`, DESPUÉS de
Certificaciones y ANTES de Idiomas (orden ATS recomendado):
```tsx
{data.projects?.length ? (
  <Section title="Proyectos" styles={styles} theme={theme}>
    {data.projects.map((p, i) => (
      <View key={i} style={styles.entry}>
        <Text style={styles.entryRole}>
          {p.name}{p.url ? `  ·  ${p.url}` : ""}
        </Text>
        <Text style={styles.inline}>{p.description}</Text>
        {p.stack ? <Text style={styles.entrySub}>Stack: {p.stack}</Text> : null}
      </View>
    ))}
  </Section>
) : null}
```
Usa `data.projects?.length` con optional chaining para no romper si un CV viejo en
memoria no tiene el campo.

**7d. `components/cv-editor.tsx`** — añadir una sección de editor con add/update/remove,
clonando el patrón EXACTO de la sección de Experiencia (handlers `addProject`,
`updateProject(i, patch)`, `removeProject(i)` análogos a los de experiencia, y el bloque
de inputs dentro de un `.map`). Renumerar los `SectionTitle` (`n="06"`, etc.) si se
quiere mantener el orden numerado.

**7e. Verificar el flujo del PDF**: `components/cv-editor.tsx` ya envía `{...cv, template}`
al endpoint `/api/generate-pdf`, así que `projects` viaja automáticamente. NO hay que
tocar el API route. Confirmar igualmente que `pdf-preview.tsx` recibe el `cv` completo
(lo hace por props), así que el preview en vivo también mostrará proyectos sin cambios
extra.

---

## Orden de implementación recomendado

1. **Paso 1** (header spacing) — desbloquea que los cambios visuales sean visibles
2. **Paso 2** (rediseño de los 4 existentes) — mejora la calidad base
3. **Paso 3** (2 nuevos templates `navy` + `minimal`) — requiere editar `Theme`, `THEMES`,
   `makeStyles`, `Section`, y `lib/types.ts` (`TemplateId`)
4. **Paso 4** (thumbnails en `template-gallery.tsx`)
5. **Paso 5** (array `TEMPLATES` canónico: descripciones + 2 entradas)
6. **Paso 6** (grid de la galería)
7. **Paso 7** (OPCIONAL — sección de Proyectos; independiente)

> Los Pasos 1, 2 y la parte de `THEMES`/`Theme` del 3 tocan el mismo objeto, conviene
> hacerlos en una pasada para no reabrir el archivo varias veces.

---

## Resumen de propiedades nuevas en la interfaz `Theme`

Para evitar olvidos, estas son TODAS las propiedades nuevas que el rediseño añade a
`interface Theme` (Pasos 1-3):
```typescript
interface Theme {
  // ... existentes (font, fontBold, fontItalic, accent, rule, headerAlign,
  //                  sectionStyle, base, gap, uppercaseHeaders) ...
  sectionStyle: "underline" | "bar" | "plain" | "filled"; // AMPLIADO con "filled"
  headerNameGap: number;    // NUEVO — gap nombre→título
  headerTitleGap: number;   // NUEVO — gap título→contacto
  showHeaderRule: boolean;  // NUEVO — dibuja línea bajo el header
  nameBold?: boolean;       // NUEVO opcional — false = nombre en peso normal
}
```
Las 3 obligatorias (`headerNameGap`, `headerTitleGap`, `showHeaderRule`) deben añadirse a
las 6 entradas de `THEMES` o TypeScript fallará la compilación. `nameBold` es opcional.

---

## Archivos involucrados en total

| Archivo | Cambios (Pasos 1-6) | Cambios extra si se hace Paso 7 |
|---------|---------------------|----------------------------------|
| `lib/types.ts` | Añadir `"navy" \| "minimal"` a `TemplateId`; reemplazar array `TEMPLATES` (4 descripciones + 2 entradas) | Añadir `interface CVProject` y campo `projects: CVProject[]` a `CVData` |
| `lib/pdf-template.tsx` | Interfaz `Theme` (+`headerNameGap`, `headerTitleGap`, `showHeaderRule`, `nameBold?`, ampliar `sectionStyle`); `THEMES` (ajustar 4 + añadir `navy`/`minimal`); `makeStyles` (quitar márgenes internos de name/title/contact, resolver `fontFamily` del nombre por `nameBold`, añadir `sectionFilled`); `Section` (rama `filled`); `ResumePDF` (header con `View` wrappers usando los gaps del tema, condición de `headerRule` por `showHeaderRule`) | Renderizar sección Proyectos en `ResumePDF` |
| `components/template-gallery.tsx` | `PREVIEW` (+2 entradas); `Thumbnail` (manejar `section: "filled"`); grid `sm:grid-cols-3` | — |
| `components/cv-editor.tsx` | — (no cambia en Pasos 1-6) | Añadir sección editor de Proyectos (handlers + inputs) |
| `lib/sample-cv.ts` | — (no cambia en Pasos 1-6) | Poblar `SAMPLE_CV.projects` y añadir `projects: []` a `EMPTY_CV` |

**Archivos que NO cambian nunca**: `components/pdf-preview.tsx`, `lib/ats-rules.ts`,
`lib/keyword-match.ts`, `lib/openai.ts`, todos los API routes (incluido
`/api/generate-pdf`, que ya reenvía el `cv` completo).

---

## Validación al terminar

- [ ] El header muestra: Nombre → espacio visible → Título profesional → espacio visible → Contacto (verificar en los 6 templates, no solo en classic)
- [ ] No quedó ningún `marginBottom`/`marginTop` duplicado entre `styles.name`/`title`/`contact` y los `View` wrappers (el gap efectivo debe ser solo el del wrapper)
- [ ] TypeScript compila: las 6 entradas de `THEMES` tienen `headerNameGap`, `headerTitleGap` y `showHeaderRule`
- [ ] Los 6 templates se renderizan sin errores en el `PDFViewer` del cliente
- [ ] El template `navy` muestra texto BLANCO sobre el band de color (contraste correcto), y el texto sigue siendo seleccionable
- [ ] El template `minimal` muestra el nombre en peso normal (no bold)
- [ ] El template `modern` muestra la línea horizontal bajo el header (gracias a `showHeaderRule`, no a `headerAlign`)
- [ ] El botón "Descargar PDF" genera un PDF donde el texto es seleccionable (no imagen) — probar con un template de cada estilo de sección (underline, bar, filled, plain)
- [ ] Los thumbnails en la galería reflejan visualmente el estilo de cada template, incluido el band de color de `navy`
- [ ] El grid de la galería no se rompe en mobile (2 columnas) ni en ≥sm (3 columnas)
- [ ] Cambiar cualquier campo del formulario actualiza el preview en tiempo real (comportamiento ya existente, no romper)
- [ ] (Si se hizo Paso 7) Los proyectos aparecen en el preview y en el PDF descargado, después de Certificaciones y antes de Idiomas
