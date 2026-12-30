import { Volume1, Volume2, VolumeX } from "lucide-react";
import { useState } from "react";
import { Slider } from "@/components/ui/slider";

interface VolumeControlProps {
	defaultVolume: number;
	onChange: (volume: number) => void;
}

const VolumeControl = ({ defaultVolume, onChange }: VolumeControlProps) => {
	const [volume, setVolume] = useState(defaultVolume);
	const Icon = volume === 0 ? VolumeX : volume > 50 ? Volume2 : Volume1;

	const handleVolumeChange = ([newVolume]: number[]) => {
		setVolume(newVolume);
		onChange(newVolume);
	};

	return (
		<div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
			<Icon className="size-5 shrink-0 text-muted-foreground" />
			<Slider
				aria-label="Volume"
				className="w-16 min-w-8 shrink sm:w-32"
				value={[volume]}
				max={100}
				min={0}
				onValueChange={handleVolumeChange}
			/>
		</div>
	);
};

export default VolumeControl;
