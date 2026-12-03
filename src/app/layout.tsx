import type { Metadata } from "next";
// Fonts from the Figma typography scale, self-hosted so the build needs no network.
import "@fontsource-variable/inter";
import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource-variable/jetbrains-mono";
import { CreativeProvider } from "@/lib/creativeMode";
import { DevPanel } from "./DevPanel";
import "./globals.css";

export const metadata: Metadata = {
  title: "Airport Pickup Iceland",
  description: "Know when to leave for Keflavík, not just when the plane lands.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <a className="skip-link" href="#main">
          Skip to main content
        </a>
        <CreativeProvider>
          {children}
          {/* Never on the public site: visitors must only see real flights. */}
          {process.env.NODE_ENV !== "production" ? <DevPanel /> : null}
        </CreativeProvider>
      </body>
    </html>
  );
}
