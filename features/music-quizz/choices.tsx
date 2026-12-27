import { Button } from "@/components/ui/button";
import type { Choice } from "@/lib/quizz";
import { cn } from "@/lib/utils";

const buttonsColors = [
	"bg-green-400 hover:bg-green-600",
	"bg-orange-400 hover:bg-orange-600",
	"bg-teal-400 hover:bg-teal-600",
	"bg-purple-400 hover:bg-purple-600",
];

interface ChoicesProps {
	choices: Choice[];
	answerId: string;
	choiceId: string | null;
	onChoose: (id: string) => void;
}

const Choices = ({ choices, answerId, choiceId, onChoose }: ChoicesProps) => (
	<section className="choice grid gap-6 grid-cols-1 lg:grid-cols-2 w-auto max-w-[90vh]">
		{choices.map(({ id, title }, index) => (
			<Button
				key={id}
				className={cn(
					"h-auto lg:text-lg lg:p-6 whitespace-normal break-words",
					"outline-3 outline-offset-2",
					buttonsColors[index],
					choiceId && id === choiceId && "outline-red-500",
					choiceId && id === answerId && "outline-green-500",
				)}
				onClick={() => onChoose(id)}
				disabled={!!choiceId}
			>
				{title}
			</Button>
		))}
	</section>
);

export default Choices;
