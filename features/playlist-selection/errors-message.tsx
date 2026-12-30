import { useAtom } from "jotai";
import { X } from "lucide-react";
import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { errorsAtom } from "@/state/music-quizz";

const ErrorMessages = () => {
	const [errors, setErrors] = useAtom(errorsAtom);
	const lastRef = useRef<HTMLDivElement>(null);

	// It may be under the fold, on a phone back from a game that failed
	useEffect(() => {
		if (errors.length) lastRef.current?.scrollIntoView({ block: "nearest" });
	}, [errors]);

	return errors.map((error) => (
		<div
			key={error.message}
			ref={lastRef}
			role="alert"
			className="fade-in slide-in-from-top-2 flex scroll-m-4 animate-in items-center justify-between gap-4 rounded-3xl bg-coral py-1.5 pr-1.5 pl-6 font-semibold text-ink"
		>
			{error.message}
			<Button
				variant="ghost"
				size="icon"
				className="hover:bg-ink/15"
				aria-label="Dismiss"
				onClick={() => setErrors((all) => all.filter((e) => e !== error))}
			>
				<X />
			</Button>
		</div>
	));
};

export default ErrorMessages;
