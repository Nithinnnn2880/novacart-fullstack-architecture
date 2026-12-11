import type { Metadata } from "next";
import { StoreProvider } from "@/context/StoreContext";
import "./globals.css";

export const metadata: Metadata = {
  title: "NovaCart — Full-Stack Architecture Storefront",
  description:
    "Layer 1 Frontend (Client-Side): Next.js UI & Rendering, Browser State Management, and Typed HTTP API Client.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="dark">
      <body>
        <StoreProvider>{children}</StoreProvider>
      </body>
    </html>
  );
}
