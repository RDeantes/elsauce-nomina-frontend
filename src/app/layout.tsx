import "./globals.css";

import Menu from "@/components/ui/Menu";
import AuthGuard from "@/components/AuthGuard";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <body>
        <Menu />
        <AuthGuard>{children}</AuthGuard>
      </body>
    </html>
  );
}
