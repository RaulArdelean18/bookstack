import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Header } from "@/src/ui/components/Header";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Bookstack",
  description: "Search and browse books by title, author and genre.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
      <body>
        <Header />
        <main className="mx-auto max-w-7xl px-5 py-8">{children}</main>
        <footer className="mx-auto max-w-7xl px-5 py-10 text-sm text-muted">
          Book data from{" "}
          <a href="https://openlibrary.org" className="underline underline-offset-4">
            Open Library
          </a>
          . Prices and stock are made up for this demo.
        </footer>
      </body>
    </html>
  );
}
