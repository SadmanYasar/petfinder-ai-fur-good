import type { Metadata } from "next";
import { Toaster } from "sonner";
import "./globals.css";

export const metadata: Metadata = {
  title: "PetFinder.my · Shelter Twin (AI Fur Good)",
  description:
    "Upload your pet's photo to meet their high-urgency rescue twin in Malaysia and sponsor their food or vet care — 100% on-device AI with $0 server inference cost.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        suppressHydrationWarning
        className="min-h-screen antialiased selection:bg-[#FFE27A] selection:text-[#1A202C]"
      >
        {children}
        <Toaster position="bottom-right" richColors closeButton />
      </body>
    </html>
  );
}
