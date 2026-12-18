import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "TeXpert — Cloud LaTeX Workspace & XeLaTeX Studio",
  description:
    "Write, edit, and compile LaTeX documents in the browser with XeLaTeX builds, project asset storage, and natural-language drafting.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark bg-obsidian text-txt">
      <body className="min-h-screen bg-obsidian font-sans text-txt antialiased">
        {children}
      </body>
    </html>
  );
}
