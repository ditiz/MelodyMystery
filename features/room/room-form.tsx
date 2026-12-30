import { useState } from "react";
import OptionToggle from "@/components/custom/option-toggle";
import { Button } from "@/components/ui/button";
import { cleanName, MAX_NAME, type Speakers } from "@/lib/room";
import { readRoomMemory, saveRoomMemory } from "@/lib/room-memory";

const PLACES: [Speakers, string][] = [
	["host", "In the same room"],
	["everyone", "Each at home"],
];

interface PlaceToggleProps {
	value: Speakers;
	onChange: (speakers: Speakers) => void;
}

/** Where people are decides who plays the music. */
export const PlaceToggle = ({ value, onChange }: PlaceToggleProps) => (
	<div>
		<p className="mb-2 font-semibold text-sm">Where is everyone?</p>
		<OptionToggle
			label="Where is everyone?"
			options={PLACES}
			value={value}
			onChange={onChange}
		/>
		<p className="mt-2 text-muted-foreground text-sm">
			{value === "host"
				? "The music plays on this device, for all of you."
				: "The music plays on every device."}
		</p>
	</div>
);

interface RoomFormProps {
	submitLabel: string;
	onSubmit: (name: string) => void;
	/** What to ask besides the name. */
	children?: React.ReactNode;
}

/** A name to play with, the same as the last time. */
const RoomForm = ({ submitLabel, onSubmit, children }: RoomFormProps) => {
	const [text, setText] = useState(() => readRoomMemory().name);

	const handleSubmit = (event: React.FormEvent) => {
		event.preventDefault();
		const name = cleanName(text);
		if (!name) return;
		saveRoomMemory({ name });
		onSubmit(name);
	};

	return (
		<form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-6 lg:mt-9">
			<label className="block">
				<span className="mb-2 block font-semibold text-sm">Your name</span>
				<input
					required
					pattern=".*\S.*"
					title="Your name, for the others"
					maxLength={MAX_NAME}
					autoComplete="nickname"
					className="h-12 w-full max-w-80 rounded-full bg-secondary px-5 text-lg"
					value={text}
					onChange={(event) => setText(event.target.value)}
				/>
			</label>
			{children}
			<Button
				type="submit"
				size="lg"
				variant="highlight"
				className="min-w-44 self-start"
			>
				{submitLabel}
			</Button>
		</form>
	);
};

export default RoomForm;
