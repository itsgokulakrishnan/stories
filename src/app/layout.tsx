import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "STORIES — Creative Marketplace",
  description:
    "Discover vetted creative talent, explore production work, and start a project with STORIES.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
