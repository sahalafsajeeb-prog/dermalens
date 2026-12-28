import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { AccountProvider } from "@/components/AccountProvider";
import { AppProvider } from "@/components/AppProvider";
import { Shell } from "@/components/Shell";
import "./globals.css";

// Self-hosted, so the app works offline once loaded (TC-09).
const snPro = localFont({
  variable: "--font-sn-pro",
  display: "swap",
  src: "./fonts/sn-pro-latin.woff2",
  weight: "200 900",
});

// Applies the saved theme before first paint, so dark mode doesn't flash white.
const THEME_SCRIPT = `try{var s=JSON.parse(localStorage.getItem("dermalens.settings.v1"))||{},d=document.documentElement.dataset;if(s.theme)d.theme=s.theme;if(s.textSize)d.text=s.textSize}catch(e){}`;
export const metadata: Metadata = {
  title: { default: "DermaLens", template: "%s · DermaLens" },
  description:
    "A local-first skincare guidance prototype: a gentle routine from your answers, and plain observations about a well-lit photo. Not a diagnostic tool.",
};

export const viewport: Viewport = {
  themeColor: "#f1f4ea",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-GB" className={`${snPro.variable} antialiased`} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <AppProvider>
          <AccountProvider>
            <Shell>{children}</Shell>
          </AccountProvider>
        </AppProvider>
      </body>
    </html>
  );
}
