import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'GeoAlerta Escolar Cajamarca | WebGIS de Alerta Temprana y Evacuación',
  description:
    'Plataforma WebGIS operativa de alerta hidrometeorológica, simulación de crecida fluvial y rutas de evacuación segura para 7,134 locales educativos de Cajamarca.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body className="antialiased selection:bg-cyan-500/30 selection:text-cyan-100">
        {children}
      </body>
    </html>
  );
}
