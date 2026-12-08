import type { Metadata, Viewport } from "next";
// Self-hosted so the font works offline in the installed PWA.
import "@fontsource-variable/plus-jakarta-sans";
import { ServiceWorker } from "@/components/pwa/ServiceWorker";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Cut Tracker", template: "%s · Cut Tracker" },
  description: "Hit your protein. Stay under your calories. Log Indian vegetarian meals by voice, photo or one tap.",
  applicationName: "Cut Tracker",
  appleWebApp: { capable: true, title: "Cut Tracker", statusBarStyle: "black-translucent" },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#0a0b0a",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-theme="midnight" className="h-full antialiased">
      <body className="font-sans">
        {children}
        <ServiceWorker />
      </body>
    </html>
  );
}
