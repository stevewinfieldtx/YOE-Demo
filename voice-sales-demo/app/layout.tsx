import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "YourOnlineEmployee - AI Voice Sales Demo",
  description: "AI-powered voice sales agent demonstration for small service businesses",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
