import { Check, X } from "lucide-react";
import type { Choice } from "@/lib/quizz";

interface ResultProps {
	choices: Choice[];
	answerId: string;
	choiceId: string;
}

const Result = ({ choices, answerId, choiceId }: ResultProps) => {
	const titleOf = (id: string) => choices.find((c) => c.id === id)?.title;

	if (choiceId === answerId) {
		return <Check aria-label="Correct" color="green" size={48} />;
	}

	return (
		<article className="flex flex-col items-center">
			<X aria-label="Wrong" color="red" size={48} />
			<div>
				<span className="text-muted-foreground">It was :</span>{" "}
				{titleOf(answerId)}
			</div>
			<div>
				<span className="text-muted-foreground">Your answer :</span>{" "}
				{titleOf(choiceId)}
			</div>
		</article>
	);
};

export default Result;
