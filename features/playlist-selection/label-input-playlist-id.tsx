import { CircleHelp } from "lucide-react";
import {
	Tooltip,
	TooltipContent,
	TooltipProvider,
	TooltipTrigger,
} from "@/components/ui/tooltip";

const LabelInputPlaylistId = () => {
	return (
		<TooltipProvider>
			<Tooltip>
				<TooltipTrigger asChild>
					<label htmlFor="playlist-id" className="flex mb-2 gap-2">
						Playlist link or id
						<CircleHelp />
					</label>
				</TooltipTrigger>
				<TooltipContent>
					<h2>How to get a YouTube playlist link</h2>
					<p>1. Open the playlist on YouTube.</p>
					<p>
						2. Copy its link, e.g.,
						<code>
							https://www.youtube.com/playlist?list=PLG7EWwhWrY25Q7RiWjWB20aiyPszZMlk5
						</code>
					</p>
					<p>
						3. Or only the id, the part after <code>list=</code>:{" "}
						<strong>PLG7EWwhWrY25Q7RiWjWB20aiyPszZMlk5</strong>
					</p>
				</TooltipContent>
			</Tooltip>
		</TooltipProvider>
	);
};

export default LabelInputPlaylistId;
