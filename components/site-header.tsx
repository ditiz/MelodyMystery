"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import Lettering from "@/components/lettering";
import { ModeToggle } from "@/components/ui/mode-toggle";
import PlaylistHistory from "@/features/playlist-selection/playlist-history";
import { PIGMENTS } from "@/lib/pigments";

const NAME_BOX = { width: 1000, height: 180, gap: 6 };
const OPENING = 2600;

const SiteHeader = () => {
	// Plays a few bars, then lets people read
	const [isPlaying, setIsPlaying] = useState(true);
	useEffect(() => {
		const timer = setTimeout(() => setIsPlaying(false), OPENING);
		return () => clearTimeout(timer);
	}, []);

	return (
		<header className="gutter flex h-15 shrink-0 items-center justify-between gap-3 lg:h-18">
			<Link
				href="/"
				className="flex min-w-0 items-center gap-2.5 rounded-sm lg:gap-3.5"
			>
				<Image src="/logo.svg" alt="" width={32} height={32} priority />
				<span className="sr-only">Melody Mystery</span>
				<Lettering
					lines={["MELODY MYSTERY"]}
					box={NAME_BOX}
					wave="title"
					inks={PIGMENTS}
					colorBy="letter"
					playing={isPlaying}
					followsPointer
					className="min-w-0 max-w-50 lg:w-68 lg:max-w-none"
				/>
			</Link>
			{/* The last icon, not its padding, lines up with the page */}
			<div className="-mr-3 flex shrink-0">
				<PlaylistHistory />
				<ModeToggle />
			</div>
		</header>
	);
};

export default SiteHeader;
