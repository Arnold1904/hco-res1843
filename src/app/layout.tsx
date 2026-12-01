import type { Metadata } from "next";
import { Toaster } from "sonner";
import "./globals.css";

export const metadata: Metadata = {
  title: "HCO Colombia — Resolución 1843 de 2025",
  description:
    "MVP de Historia Clínica Ocupacional conforme a la Resolución 1843 de 2025 (Ministerio del Trabajo, Colombia).",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body className="min-h-screen antialiased">
        {children}
        <Toaster position="top-right" richColors closeButton />
      </body>
    </html>
  );
}
