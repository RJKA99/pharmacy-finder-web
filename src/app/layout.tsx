import type { Metadata } from "next";
import { Lexend } from "next/font/google";
import "./globals.css";

// Lexend was designed around reading ease, which suits an app people open when
// they or someone close to them is unwell. (Atkinson Hyperlegible was tried
// first, but its slashed zero made postcodes like 00530 hard to read.)
const lexend = Lexend({
  variable: "--font-lexend",
  subsets: ["latin", "latin-ext"],
});

export const metadata: Metadata = {
  title: "Pharmacy Finder – the nearest pharmacy in Finland, and whether it's open",
  description:
    "Find the nearest pharmacies in Finland, see whether they're open right now, and get walking, cycling or driving directions.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${lexend.variable} h-full antialiased`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
