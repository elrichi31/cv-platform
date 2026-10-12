import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer";
import type { CVData, TemplateId } from "./types";

// Todos los templates son ATS-safe: una columna, fuentes estándar embebidas
// (Helvetica/Times), sin tablas ni iconos, orden de lectura lineal. Solo cambian
// tipografía, color de acento, espaciado y la disposición del header.

interface Theme {
  font: string;
  fontBold: string;
  fontItalic: string;
  accent: string;
  rule: string;
  headerAlign: "left" | "center";
  sectionStyle: "underline" | "bar" | "plain" | "filled";
  base: number;
  gap: number;
  uppercaseHeaders: boolean;
  headerNameGap: number;   // gap entre nombre y título profesional
  headerTitleGap: number;  // gap entre título profesional y contacto
  showHeaderRule: boolean; // línea horizontal bajo el bloque de contacto
  nameBold?: boolean;      // false = nombre en peso normal (solo minimal)
}

const THEMES: Record<TemplateId, Theme> = {
  classic: {
    font: "Helvetica", fontBold: "Helvetica-Bold", fontItalic: "Helvetica-Oblique",
    accent: "#1a1a1a", rule: "#cccccc", headerAlign: "left", sectionStyle: "underline",
    base: 10, gap: 14, uppercaseHeaders: true,
    headerNameGap: 6, headerTitleGap: 4, showHeaderRule: false,
  },
  modern: {
    font: "Helvetica", fontBold: "Helvetica-Bold", fontItalic: "Helvetica-Oblique",
    accent: "#0e7490", rule: "#0e7490", headerAlign: "left", sectionStyle: "bar",
    base: 10, gap: 15, uppercaseHeaders: true,
    headerNameGap: 6, headerTitleGap: 4, showHeaderRule: true,
  },
  compact: {
    font: "Helvetica", fontBold: "Helvetica-Bold", fontItalic: "Helvetica-Oblique",
    accent: "#374151", rule: "#d1d5db", headerAlign: "left", sectionStyle: "underline",
    base: 9, gap: 9, uppercaseHeaders: true,
    headerNameGap: 3, headerTitleGap: 2, showHeaderRule: false,
  },
  serif: {
    font: "Times-Roman", fontBold: "Times-Bold", fontItalic: "Times-Italic",
    accent: "#1a1a1a", rule: "#888888", headerAlign: "center", sectionStyle: "underline",
    base: 10.5, gap: 13, uppercaseHeaders: false,
    headerNameGap: 7, headerTitleGap: 5, showHeaderRule: true,
  },
  navy: {
    font: "Helvetica", fontBold: "Helvetica-Bold", fontItalic: "Helvetica-Oblique",
    accent: "#1e3a5f", rule: "#1e3a5f", headerAlign: "left", sectionStyle: "filled",
    base: 10, gap: 14, uppercaseHeaders: true,
    headerNameGap: 6, headerTitleGap: 4, showHeaderRule: false,
  },
  minimal: {
    font: "Helvetica", fontBold: "Helvetica-Bold", fontItalic: "Helvetica-Oblique",
    accent: "#1a1a1a", rule: "#e5e7eb", headerAlign: "left", sectionStyle: "plain",
    base: 10, gap: 16, uppercaseHeaders: true,
    headerNameGap: 8, headerTitleGap: 6, showHeaderRule: false,
    nameBold: false,
  },
};

function makeStyles(t: Theme) {
  const sectionHeaderBase = {
    fontSize: t.base + 1,
    fontFamily: t.fontBold,
    color: t.accent,
    marginTop: t.gap,
    marginBottom: 5,
    textTransform: (t.uppercaseHeaders ? "uppercase" : "none") as "uppercase" | "none",
    letterSpacing: t.uppercaseHeaders ? 0.6 : 0,
  };

  return StyleSheet.create({
    page: {
      paddingVertical: 38,
      paddingHorizontal: 46,
      fontSize: t.base,
      fontFamily: t.font,
      color: "#1a1a1a",
      lineHeight: 1.4,
    },
    name: {
      fontSize: t.base + 12,
      // nameBold === false → peso normal; cualquier otro valor → bold
      fontFamily: t.nameBold === false ? t.font : t.fontBold,
      color: t.accent,
      textAlign: t.headerAlign,
    },
    title: {
      fontSize: t.base + 3,
      color: "#555555",
      textAlign: t.headerAlign,
    },
    contact: {
      fontSize: t.base - 1,
      color: "#444444",
      textAlign: t.headerAlign,
    },
    headerRule: {
      marginTop: 8,
      borderBottom: `1pt solid ${t.rule}`,
    },
    sectionUnderline: {
      ...sectionHeaderBase,
      borderBottom: `0.75pt solid ${t.rule}`,
      paddingBottom: 2,
    },
    sectionBar: {
      ...sectionHeaderBase,
      paddingLeft: 7,
      borderLeft: `3pt solid ${t.accent}`,
    },
    sectionPlain: sectionHeaderBase,
    sectionFilled: {
      ...sectionHeaderBase,
      backgroundColor: t.accent,
      color: "#ffffff",
      paddingVertical: 3,
      paddingHorizontal: 6,
    },
    entry: { marginBottom: t.gap > 11 ? 6 : 4 },
    entryHeader: { flexDirection: "row", justifyContent: "space-between" },
    entryRole: { fontFamily: t.fontBold, fontSize: t.base + 0.5 },
    entryMeta: { fontSize: t.base - 1, color: "#555555" },
    entrySub: { fontSize: t.base - 0.5, color: "#333333", marginBottom: 2, fontFamily: t.fontItalic },
    bullet: { flexDirection: "row", marginBottom: 1.5 },
    bulletDot: { width: 10, color: t.accent },
    bulletText: { flex: 1 },
    inline: { marginBottom: 2 },
  });
}

type Styles = ReturnType<typeof makeStyles>;

function Section({
  title, styles, theme, children,
}: {
  title: string; styles: Styles; theme: Theme; children: React.ReactNode;
}) {
  const headerStyle =
    theme.sectionStyle === "bar"    ? styles.sectionBar :
    theme.sectionStyle === "plain"  ? styles.sectionPlain :
    theme.sectionStyle === "filled" ? styles.sectionFilled :
    styles.sectionUnderline;
  return (
    <View>
      <Text style={headerStyle} minPresenceAhead={24}>{title}</Text>
      {children}
    </View>
  );
}

function Bullets({ items, styles }: { items: string[]; styles: Styles }) {
  return (
    <>
      {items.filter(Boolean).map((b, i) => (
        <View style={styles.bullet} key={i}>
          <Text style={styles.bulletDot}>•</Text>
          <Text style={styles.bulletText}>{b}</Text>
        </View>
      ))}
    </>
  );
}

export function ResumePDF({
  data,
  template = "classic",
}: {
  data: CVData;
  template?: TemplateId;
}) {
  const theme = THEMES[template] ?? THEMES.classic;
  const styles = makeStyles(theme);

  const contactParts = [
    data.email,
    data.phone,
    data.location,
    data.linkedin && (/^(?:https?:\/\/)?(?:www\.)?linkedin\.com\//i.test(data.linkedin) ? data.linkedin : `linkedin.com/in/${data.linkedin}`),
    data.github && (/^(?:https?:\/\/)?(?:www\.)?github\.com\//i.test(data.github) ? data.github : `github.com/${data.github}`),
  ].filter(Boolean);

  return (
    <Document title={`CV ${data.fullName}`} author={data.fullName} subject={data.title}>
      <Page size="A4" style={styles.page}>
        {/* Header — contacto como texto seleccionable, nunca en el header del PDF */}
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

        {data.summary ? (
          <Section title="Perfil Profesional" styles={styles} theme={theme}>
            <Text style={styles.inline}>{data.summary}</Text>
          </Section>
        ) : null}

        {data.experience.length ? (
          <Section title="Experiencia Profesional" styles={styles} theme={theme}>
            {data.experience.map((exp, i) => (
              <View key={i} style={styles.entry}>
                <View style={styles.entryHeader}>
                  <Text style={styles.entryRole}>{exp.role}</Text>
                  <Text style={styles.entryMeta}>
                    {[exp.startDate, exp.endDate].filter(Boolean).join(" - ")}
                  </Text>
                </View>
                <Text style={styles.entrySub}>
                  {[exp.company, exp.location].filter(Boolean).join(" — ")}
                </Text>
                <Bullets items={exp.bullets} styles={styles} />
              </View>
            ))}
          </Section>
        ) : null}

        {data.education.length ? (
          <Section title="Educación" styles={styles} theme={theme}>
            {data.education.map((ed, i) => (
              <View key={i} style={styles.entry}>
                <View style={styles.entryHeader}>
                  <Text style={styles.entryRole}>{ed.degree}</Text>
                  <Text style={styles.entryMeta}>{ed.year}</Text>
                </View>
                <Text style={styles.entrySub}>
                  {[ed.institution, ed.location].filter(Boolean).join(" — ")}
                </Text>
                <Bullets items={ed.details} styles={styles} />
              </View>
            ))}
          </Section>
        ) : null}

        {data.skills.length ? (
          <Section title="Habilidades Técnicas" styles={styles} theme={theme}>
            <Text style={styles.inline}>{data.skills.filter(Boolean).join("  ·  ")}</Text>
          </Section>
        ) : null}

        {data.certifications.length ? (
          <Section title="Certificaciones" styles={styles} theme={theme}>
            <Bullets items={data.certifications} styles={styles} />
          </Section>
        ) : null}

        {data.languages.length ? (
          <Section title="Idiomas" styles={styles} theme={theme}>
            <Text style={styles.inline}>{data.languages.filter(Boolean).join("  ·  ")}</Text>
          </Section>
        ) : null}
      </Page>
    </Document>
  );
}
