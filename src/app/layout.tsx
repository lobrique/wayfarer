import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { parseTheme, THEME_COLORS, THEME_COOKIE } from "@/components/theme";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Wayfarer", template: "%s · Wayfarer" },
  description: "Choose-your-own-adventure stories in worlds that remember you.",
  appleWebApp: { capable: true, title: "Wayfarer", statusBarStyle: "black-translucent" },
  robots: { index: false, follow: false },
};

async function currentTheme() {
  return parseTheme((await cookies()).get(THEME_COOKIE)?.value);
}

export async function generateViewport(): Promise<Viewport> {
  return {
    width: "device-width",
    initialScale: 1,
    viewportFit: "cover",
    themeColor: THEME_COLORS[await currentTheme()],
  };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-theme={await currentTheme()} suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
