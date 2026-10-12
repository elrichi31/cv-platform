import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  // Estas libs usan APIs de Node y no deben ser empaquetadas por el bundler del servidor.
  serverExternalPackages: ["unpdf", "@react-pdf/renderer", "mammoth"],
};

export default nextConfig;
