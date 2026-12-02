import type { Metadata, Viewport } from "next";
import { Backdrop } from "@/components/fx/Backdrop";
import "./globals.css";

export const metadata: Metadata = {
  title: "Mochi English",
  description: "Mochi ile İngilizce sohbet pratiği",
};

export const viewport: Viewport = {
  themeColor: "#ffb3d1",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="tr">
      <body>
        <Backdrop />
        {children}
      </body>
    </html>
  );
}
