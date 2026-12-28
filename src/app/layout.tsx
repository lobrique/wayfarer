import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { parseTheme, THEME_COLORS, THEME_COOKIE } from "@/components/theme";
import "./globals.css";

async function currentTheme() {
  return parseTheme((await cookies()).get(THEME_COOKIE)?.value);
}

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: { default: "Wayfarer", template: "%s · Wayfarer" },
    description: "Choose-your-own-adventure stories in worlds that remember you.",
    appleWebApp: {
      capable: true,
      title: "Wayfarer",
      // The translucent bar always has white text, which the pale themes would hide.
      statusBarStyle: (await currentTheme()) === "dark" ? "black-translucent" : "default",
    },
    // Next.js only writes the unprefixed tag. iOS reads the status bar style beside this one.
    other: { "apple-mobile-web-app-capable": "yes" },
    // Stops iOS from turning dice rolls and dates in a story into links.
    formatDetection: { telephone: false, date: false, address: false, email: false },
    robots: { index: false, follow: false },
  };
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
