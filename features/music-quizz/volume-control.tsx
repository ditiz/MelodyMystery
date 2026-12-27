import { Volume1, Volume2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import { Slider } from "@/components/ui/slider";

interface VolumeControlProps {
	defaultVolume: number;
	onChange: (volume: number) => void;
}

const VolumeControl = ({ defaultVolume, onChange }: VolumeControlProps) => {
	const [volume, setVolume] = useState(defaultVolume);

	const handleVolumeChange = ([newVolume]: number[]) => {
		setVolume(newVolume);
		onChange(newVolume);
	};

	return (
		<Popover>
			<PopoverTrigger asChild>
				<Button
					variant="ghost"
					className="text-muted-foreground"
					aria-label="Volume"
				>
					{volume > 50 ? <Volume2 /> : <Volume1 />}
				</Button>
			</PopoverTrigger>

			<PopoverContent>
				<Slider
					value={[volume]}
					max={100}
					min={0}
					onValueChange={handleVolumeChange}
				/>
				<span>{volume}</span>
			</PopoverContent>
		</Popover>
	);
};

export default VolumeControl;
