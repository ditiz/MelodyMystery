import { Loader2, type LucideProps } from "lucide-react";
import { cn } from "@/lib/utils";

const Loader = ({ className, ...props }: LucideProps) => (
	<Loader2
		aria-label="Loading"
		className={cn("animate-spin", className)}
		{...props}
	/>
);

export default Loader;
