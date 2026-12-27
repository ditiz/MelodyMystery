"use client";

import { useAtomValue } from "jotai";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { scoreAtom } from "@/state/music-quizz";

export default function ResultPage() {
	const score = useAtomValue(scoreAtom);

	return (
		<div className="flex min-h-screen flex-col gap-6 items-center p-2 lg:p-24">
			<div className="text-lg">Your score is {score}</div>
			<Button asChild>
				<Link href="/">Back to home</Link>
			</Button>
		</div>
	);
}
