export const SAMPLE_SOURCE = String.raw`% Datos ficticios de ejemplo. Reemplázalos por los tuyos.
\name{Alex Rivera}
\title{Desarrollador Full Stack}
\email{alex@example.com}
\phone{+593 99 000 0000}
\location{Quito, Ecuador}
\linkedin{linkedin.com/in/alex-rivera}
\github{github.com/alex-rivera}

\section{Perfil}
Construyo productos web accesibles con React, TypeScript y Node.js. Me enfoco en interfaces claras y sistemas fáciles de mantener.

\section{Experiencia}
\experience{Desarrollador Full Stack}{Empresa de ejemplo}{Quito}{2023}{Presente}
\item{Desarrollé herramientas internas con React y Node.js.}
\item{Reduje el tiempo de carga un 30\% optimizando consultas y recursos.}

\section{Educación}
\education{Ingeniería de Software}{Universidad de ejemplo}{Quito}{2022}
\item{Proyecto final: plataforma de colaboración para equipos.}

\section{Habilidades}
\skills{TypeScript, React, Node.js, PostgreSQL, Git}

\section{Idiomas}
\language{Español — nativo}
\language{Inglés — B2}`;

export const SYNTAX_GUIDE = [
  [String.raw`\name{Nombre completo}`, "Nombre obligatorio"],
  [String.raw`\title{Profesión}`, "Título profesional"],
  [String.raw`\email{correo} · \phone{teléfono}`, "Contacto"],
  [String.raw`\location{Ciudad} · \linkedin{URL} · \github{URL}`, "Ubicación y enlaces"],
  [String.raw`\section{Perfil}`, "Perfil, Experiencia, Educación, Habilidades, Certificaciones o Idiomas"],
  [String.raw`\summary{Texto}`, "Resumen; también puedes escribir texto bajo Perfil"],
  [String.raw`\experience{Cargo}{Empresa}{Ciudad}{Inicio}{Fin}`, "Entrada de experiencia"],
  [String.raw`\education{Título}{Institución}{Ciudad}{Año}`, "Entrada de educación"],
  [String.raw`\item{Logro o detalle}`, "Detalle de la entrada anterior o elemento de una sección de lista"],
  [String.raw`\skills{React, TypeScript}`, "Habilidades separadas por comas"],
  [String.raw`\certification{Certificado} · \language{Idioma}`, "Certificaciones e idiomas"],
  [String.raw`\textbf{Texto} · \emph{Texto} · \href{URL}{Texto}`, "Se conserva el texto legible, no el formato tipográfico"],
  [String.raw`\% · \{ · \} · \_ · \# · \& · \$`, "Caracteres literales; % sin escapar inicia un comentario"],
  [String.raw`\begin{document} … \end{document}`, "document e itemize son envoltorios opcionales"],
] as const;
