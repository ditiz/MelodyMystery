import SourceToggle from "@/components/custom/source-toggle";
import NbRoundInput from "./nb-round-input";

const GameSettings = () => (
	<div className="flex flex-wrap gap-x-6 gap-y-5">
		<NbRoundInput />
		<div>
			<p className="mb-2 font-semibold text-sm">Music from</p>
			<SourceToggle />
		</div>
	</div>
);

export default GameSettings;
