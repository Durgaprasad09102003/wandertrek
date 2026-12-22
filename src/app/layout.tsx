
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "WanderTrek | Explore, Trek & Discover",
  description:
    "Discover breathtaking destinations, hidden gems, thrilling treks, and unforgettable travel experiences. Plan your next adventure with WanderTrek.",
  keywords: [
    "WanderTrek",
    "Travel",
    "Trekking",
    "Adventure",
    "Trip Planning",
    "Hidden Gems",
    "Solo Travel",
    "Travel Destinations",
    "Explore India",
  ],
  authors: [{ name: "DJ Studios" }],
  applicationName: "WanderTrek",
  icons: {
    icon: "/favicon.ico",
  },
};
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
