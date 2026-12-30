import Link from "next/link";
import Lettering from "@/components/lettering";
import { Button } from "@/components/ui/button";
import { PIGMENTS } from "@/lib/pigments";

export default function NotFound() {
	return (
		<section className="gutter flex flex-1 flex-col justify-center pb-16">
			<div className="border-foreground border-b-4">
				<Lettering
					lines={["404"]}
					box={{ width: 315, height: 220, gap: 6 }}
					wave="valley"
					inks={PIGMENTS}
					colorBy="letter"
					followsPointer
					className="lettering-rise h-44 w-auto overflow-hidden lg:h-80"
				/>
			</div>
			<h1 className="headline mt-6 text-4xl lg:text-6xl">
				This page is a mystery
			</h1>
			<p className="mt-3 text-lg text-muted-foreground">
				Nothing plays at this address.
			</p>
			<Button asChild size="lg" variant="highlight" className="mt-7 self-start">
				<Link href="/">Pick a playlist</Link>
			</Button>
		</section>
	);
}
