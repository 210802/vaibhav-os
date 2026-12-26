import type { Metadata, Viewport } from "next";
import { Libre_Caslon_Display, Libre_Caslon_Text } from "next/font/google";
import { ThemeProvider } from "next-themes";
import { EDITION_TRANSITION_CSS } from "@/lib/edition-head";
import { META } from "@/lib/signature";
import "./signature.css";

const display = Libre_Caslon_Display({ weight: "400", subsets: ["latin"], variable: "--font-caslon-display" });
const text = Libre_Caslon_Text({ weight: "400", subsets: ["latin"], variable: "--font-caslon-text" });

export const metadata: Metadata = {
  metadataBase: new URL(META.url),
  title: META.title,
  description: META.description,
  alternates: { canonical: "/" },
  openGraph: { title: META.title, description: META.description, type: "website", url: "/?edition=signature", images: [{ url: "/og-signature.png", width: 1200, height: 630 }] },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#EEF0EC" },
    { media: "(prefers-color-scheme: dark)", color: "#0C1122" },
  ],
};

export default function SignatureLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <style dangerouslySetInnerHTML={{ __html: EDITION_TRANSITION_CSS }} />
        <noscript>
          <style>{".s-hand-text{position:static!important;clip-path:none!important;width:auto!important;height:auto!important;white-space:normal!important}.s-hand{aspect-ratio:auto!important;width:auto!important}"}</style>
        </noscript>
      </head>
      <body className={`${display.variable} ${text.variable}`}>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
