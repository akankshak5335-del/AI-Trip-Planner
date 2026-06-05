import type { Metadata } from "next";
import { Outfit } from "next/font/google";
import "./globals.css";
import { ConvexClientProvider } from "./ConvexClientProvider";
import Header from "./_components/Header";
import Footer from "./_components/Footer";
import { ThemeProvider } from "@/components/ThemeProvider";
import { Providers } from "./providers";

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
});

export const metadata: Metadata = {
  title: "AI Trip Planner | Plan Perfect Trips in Seconds",
  description: "Tell us where you want to go and we'll create a personalized itinerary with flights, hotels, and activities powered by AI.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={outfit.variable}>
        <Providers>
          <ThemeProvider>
            <ConvexClientProvider>
              <Header />
              {children}
            </ConvexClientProvider>
          </ThemeProvider>
        </Providers>
      </body>
    </html>
  );
}