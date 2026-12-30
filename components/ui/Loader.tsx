import { cn } from "@/lib/utils";

const BARS = ["bg-sun", "bg-coral", "bg-grape"];

/** The three pillars of the logo, moving. */
const Loader = ({ className }: { className?: string }) => (
	<span
		role="status"
		aria-label="Loading"
		className={cn("inline-flex h-6 items-end gap-[0.15em]", className)}
	>
		{BARS.map((color, i) => (
			<span
				key={color}
				className={cn("loader-bar h-full w-1.5 rounded-full", color)}
				style={{ animationDelay: `${i * -350}ms` }}
			/>
		))}
	</span>
);

export default Loader;
