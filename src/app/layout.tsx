import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/navbar";
import { CurrencyProvider } from "@/context/currency-context";
import { StoreProvider } from "@/context/store-context";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "VPN Store - Fast & Secure Servers",
  description: "High speed, secure and premium VPN servers & accounts.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-slate-50 text-slate-900 selection:bg-blue-600 selection:text-white">
        <StoreProvider>
          <CurrencyProvider>
            <Navbar />
            <main className="flex-1">{children}</main>
          </CurrencyProvider>
        </StoreProvider>
      </body>
    </html>
  );
}
