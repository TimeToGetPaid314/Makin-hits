import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "MAKING HITS — The Best Way", description: "Your music recording studio and artist workspace." };
export default function RootLayout({ children }: Readonly<{children: React.ReactNode}>) { return <html lang="en"><body>{children}</body></html>; }