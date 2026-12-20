
import type { Metadata } from "next";
import Sidebar from "@/components/sidebar";
import PreferencesProvider from "@/components/preferences-provider";
import "./globals.css";

export const metadata: Metadata = {
  title: "Cinema entre Amigos",
  description: "Compartilhe momentos e transmissões com seus amigos.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <body>
        <PreferencesProvider>
          <div className="app-layout">
            <Sidebar />

            <main className="main-content">
              {children}
            </main>
          </div>
        </PreferencesProvider>
      </body>
    </html>
  );
}
