import type { Metadata, Viewport } from "next";
import { Toaster } from "sonner";
import { DocumentTitleSync } from "@/components/shared/DocumentTitleSync";
import { PwaRegistrar } from "@/components/shared/PwaRegistrar";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Fiscycle",
    template: "%s - Fiscycle",
  },
  description:
    "Dari limbah menjadi sumber daya — Platform terintegrasi untuk ekosistem perikanan yang lebih berkelanjutan.",
  applicationName: "Fiscycle",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Fiscycle",
  },
  formatDetection: {
    telephone: false,
  },
};

export const viewport: Viewport = {
  themeColor: "#1A365D",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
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
        <PwaRegistrar />
        {children}
        <Toaster position="top-center" richColors />
      </body>
    </html>
  );
}
