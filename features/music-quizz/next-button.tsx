import { ArrowRight } from "lucide-react";
import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";

interface NextButtonProps {
	isLast: boolean;
	onClick: () => void;
}

const NextButton = ({ isLast, onClick }: NextButtonProps) => {
	const ref = useRef<HTMLButtonElement>(null);

	// Enter goes on to the next song
	useEffect(() => ref.current?.focus({ preventScroll: true }), []);

	return (
		<Button
			ref={ref}
			size="lg"
			variant="highlight"
			className="fade-in slide-in-from-bottom-3 w-full animate-in"
			onClick={onClick}
		>
			{isLast ? "See the result" : "Next song"}
			<ArrowRight />
		</Button>
	);
};

export default NextButton;
