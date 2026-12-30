"use client";

import { useAtom } from "jotai";
import { Minus, Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { stepRounds } from "@/lib/quizz";
import { nbRoundAtom } from "@/state/music-quizz";

const isValid = (input: string) => /^[1-9]\d*$/.test(input);

const NbRoundInput = () => {
	const [nbRound, setNbRound] = useAtom(nbRoundAtom);
	// What is typed, which may be empty or invalid for a moment
	const [value, setValue] = useState(String(nbRound));

	const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
		setValue(e.target.value);
		if (isValid(e.target.value)) setNbRound(Number(e.target.value));
	};

	const handleStep = (direction: 1 | -1) => {
		const next = stepRounds(nbRound, direction);
		setNbRound(next);
		setValue(String(next));
	};

	return (
		<div>
			<label htmlFor="nb-round" className="mb-2 block font-semibold text-sm">
				Rounds
			</label>
			<div className="flex h-11 items-center rounded-full bg-secondary">
				<Button
					variant="ghost"
					size="icon"
					className="hover:bg-accent"
					aria-label="Fewer rounds"
					disabled={nbRound <= 1}
					onClick={() => handleStep(-1)}
				>
					<Minus />
				</Button>
				<input
					id="nb-round"
					type="text"
					inputMode="numeric"
					className="h-full w-12 bg-transparent text-center font-semibold text-lg tabular-nums"
					value={value}
					onChange={handleChange}
					onBlur={() => setValue(String(nbRound))}
					aria-invalid={!isValid(value)}
				/>
				<Button
					variant="ghost"
					size="icon"
					className="hover:bg-accent"
					aria-label="More rounds"
					onClick={() => handleStep(1)}
				>
					<Plus />
				</Button>
			</div>
		</div>
	);
};

export default NbRoundInput;
