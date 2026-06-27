"use client";

import { memo, useEffect, useState } from "react";
import type { CVData, TemplateId } from "@/lib/types";

interface Props {
  data: CVData;
  template: TemplateId;
}

export const PDFPreview = memo(function PDFPreview({ data, template }: Props) {
  const [PDFViewer, setPDFViewer] = useState<React.ComponentType<{
    width: string;
    height: string;
    style?: React.CSSProperties;
    children: React.ReactNode;
  }> | null>(null);
  const [ResumePDF, setResumePDF] = useState<React.ComponentType<{
    data: CVData;
    template?: TemplateId;
  }> | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // @react-pdf/renderer no soporta SSR — cargamos en cliente únicamente.
    Promise.all([
      import("@react-pdf/renderer").then((m) => m.PDFViewer),
      import("@/lib/pdf-template").then((m) => m.ResumePDF),
    ]).then(([viewer, resume]) => {
      setPDFViewer(() => viewer as never);
      setResumePDF(() => resume as never);
      setReady(true);
    });
  }, []);

  if (!ready || !PDFViewer || !ResumePDF) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-muted-foreground">
          <svg className="size-8 animate-spin" viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
          </svg>
          <span className="text-sm">Cargando previsualizador…</span>
        </div>
      </div>
    );
  }

  return (
    <PDFViewer width="100%" height="100%" style={{ border: "none", borderRadius: "0" }}>
      <ResumePDF data={data} template={template} />
    </PDFViewer>
  );
});
