import type { Metadata, Viewport } from "next";
import { Toaster } from "sonner";
import { DocumentTitleSync } from "@/components/shared/DocumentTitleSync";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Fiscycle",
    template: "%s - Fiscycle",
  },
  description:
    "Dari limbah menjadi sumber daya — Platform terintegrasi untuk ekosistem perikanan yang lebih berkelanjutan.",
  manifest: "/manifest.json",
};

export const viewport: Viewport = {
  themeColor: "#1A365D",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="font-sans antialiased">
        <DocumentTitleSync />
        {children}
        <Toaster position="top-center" richColors />
      </body>
    </html>
  );
}
