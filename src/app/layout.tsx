import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "@/components/providers";

export const metadata: Metadata = {
  title: "Family Circles - Share Moments with Your Loved Ones",
  description: "A private, invite-only photo sharing app for families. End-to-end encrypted, no ads, no algorithm.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="font-sans antialiased bg-cream text-stone-800">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
