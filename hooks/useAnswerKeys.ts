import { useEffect } from "react";
import type { Choice } from "@/lib/quizz";

/** The answers are numbered: 1 to 4 on the keyboard. */
export function useAnswerKeys(
	choices: Choice[] | null,
	onChoose: (id: string) => void,
) {
	useEffect(() => {
		if (!choices) return;

		const handleKey = (event: KeyboardEvent) => {
			if (event.metaKey || event.ctrlKey || event.altKey) return;
			const choice = choices[Number(event.key) - 1];
			if (choice) onChoose(choice.id);
		};
		window.addEventListener("keydown", handleKey);
		return () => window.removeEventListener("keydown", handleKey);
	});
}
