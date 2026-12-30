import type { Metadata, Viewport } from "next";
import { Anybody, Lexend } from "next/font/google";
import SiteHeader from "@/components/site-header";
import { ThemeProvider } from "@/components/theme-provider";
import { cn } from "@/lib/utils";
import "./globals.css";

const lexend = Lexend({ subsets: ["latin"], variable: "--font-lexend" });

const anybody = Anybody({
	subsets: ["latin"],
	axes: ["wdth"],
	variable: "--font-anybody",
	// Another font would not fit the columns: better nothing for an instant
	display: "block",
	adjustFontFallback: false,
});

export const metadata: Metadata = {
	title: "Melody Mystery",
	description:
		"Guess the song or find your favorite artist, from your YouTube or Deezer playlists",
};

export const viewport: Viewport = {
	themeColor: [
		{ media: "(prefers-color-scheme: light)", color: "#f1edf9" },
		{ media: "(prefers-color-scheme: dark)", color: "#17111f" },
	],
};

export default function RootLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	return (
		<html
			lang="en"
			suppressHydrationWarning
			className={cn(lexend.variable, anybody.variable)}
		>
			<body className="flex min-h-dvh flex-col">
				<ThemeProvider
					attribute="class"
					defaultTheme="system"
					enableSystem
					disableTransitionOnChange
				>
					<SiteHeader />
					<main className="flex flex-1 flex-col">{children}</main>
				</ThemeProvider>
			</body>
		</html>
	);
}
