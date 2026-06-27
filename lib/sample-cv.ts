import type { CVData } from "./types";

// Datos de ejemplo precargados (CV de Nicolás) para que el editor sea útil al instante.
export const SAMPLE_CV: CVData = {
  fullName: "Nicolás Moina Iturralde",
  title: "Desarrollador Full Stack",
  email: "nicolas.moina@yahoo.com",
  phone: "+593 995121149",
  location: "Quito, Ecuador",
  linkedin: "nicolasmoina",
  github: "elrichi31",
  summary:
    "Desarrollador Full Stack con más de 2 años de experiencia profesional construyendo y desplegando aplicaciones web escalables en entornos bancarios, de datos y startups. Dominio de Java/Spring Boot, Angular, React, Node.js y TypeScript. Experiencia con infraestructura cloud (Azure, AWS), pipelines CI/CD y diseño de APIs RESTful.",
  experience: [
    {
      role: "Desarrollador Full Stack",
      company: "Tata Consultancy Services (Banco Pichincha)",
      location: "Ecuador",
      startDate: "Feb 2025",
      endDate: "Presente",
      bullets: [
        "Desarrollo de aplicaciones bancarias empresariales con Java Spring Boot (backend) y Angular (frontend), utilizadas por miles de usuarios diarios.",
        "Optimización de consultas en PostgreSQL para datos transaccionales de alto volumen, mejorando el rendimiento hasta en un 30%.",
        "Automatización de despliegues CI/CD en Microsoft Azure mediante Azure DevOps, reduciendo tiempos de entrega y errores manuales.",
        "Implementación de seguridad con autenticación JWT y RBAC en APIs REST, cumpliendo requisitos bancarios.",
      ],
    },
    {
      role: "Analista de Datos (Pasantía)",
      company: "Diners Club International",
      location: "Ecuador",
      startDate: "Jun 2023",
      endDate: "Sep 2023",
      bullets: [
        "Creación de dashboards interactivos en Power BI con integración de datos en tiempo real.",
        "Desarrollo de pipelines ETL con Python y SQL, automatizando extracción y transformación de datos.",
        "Reducción del tiempo de procesamiento de consultas en un 20% mediante indexación y tuning.",
      ],
    },
  ],
  education: [
    {
      degree: "Ingeniería en Ciencias de la Computación",
      institution: "Universidad San Francisco de Quito",
      location: "Quito, Ecuador",
      year: "2020 - 2024",
      details: [
        "Cuadro de Honor (2021-2024): reconocido por excelencia académica.",
        "Investigación en IA aplicada a ciberseguridad e ingeniería de software.",
      ],
    },
  ],
  skills: [
    "TypeScript", "JavaScript", "Java", "Python", "SQL", "React", "Next.js", "Angular",
    "Spring Boot", "Node.js", "NestJS", "PostgreSQL", "MongoDB", "Docker", "Azure", "AWS", "CI/CD",
  ],
  certifications: [
    "Microsoft Azure Fundamentals (AZ-900)",
    "Microsoft Security, Compliance & Identity (SC-900)",
    "Cisco Cyber Threat Management",
  ],
  languages: ["Inglés (Avanzado)", "Español (Nativo)"],
};

export const EMPTY_CV: CVData = {
  fullName: "", title: "", email: "", phone: "", location: "", linkedin: "", github: "",
  summary: "", experience: [], education: [], skills: [], certifications: [], languages: [],
};
