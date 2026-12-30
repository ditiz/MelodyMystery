"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ModeToggle } from "@/components/ui/mode-toggle";
import { cn } from "@/lib/utils";

const SiteHeader = () => {
	// The home page already says it, in much bigger letters
	const isHome = usePathname() === "/";

	return (
		<header className="gutter flex h-14 shrink-0 items-center justify-between lg:h-16">
			<Link href="/" className="flex items-center gap-2.5 rounded-sm">
				<Image src="/logo.svg" alt="" width={32} height={32} priority />
				<span className={cn("headline text-lg", isHome && "sr-only")}>
					Melody Mystery
				</span>
			</Link>
			{/* Its icon, not its padding, lines up with the page */}
			<div className="-mr-3">
				<ModeToggle />
			</div>
		</header>
	);
};

export default SiteHeader;
