import { useAtom } from "jotai";
import { useState } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { nbRoundAtom } from "@/state/music-quizz";

const NbRoundInput = () => {
	const [nbRound, setNbRound] = useAtom(nbRoundAtom);
	// What is typed, which may be empty or invalid for a moment
	const [value, setValue] = useState(String(nbRound));

	const isValid = (input: string) => /^[1-9]\d*$/.test(input);

	const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
		setValue(e.target.value);
		if (isValid(e.target.value)) setNbRound(Number(e.target.value));
	};

	return (
		<Card className="dark:bg-slate-900 bg-white">
			<CardHeader>
				<label htmlFor="nb-round" className="text-2xl font-bold pb-2">
					Number of rounds
				</label>
			</CardHeader>
			<CardContent className="flex flex-col gap-2 items-center">
				<Input
					id="nb-round"
					type="number"
					min={1}
					className="w-24"
					value={value}
					onChange={handleChange}
					onBlur={() => setValue(String(nbRound))}
					aria-invalid={!isValid(value)}
				/>
			</CardContent>
		</Card>
	);
};

export default NbRoundInput;
