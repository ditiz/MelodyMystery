import SourceToggle from "@/components/custom/source-toggle";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

const SourceSetting = () => (
	<Card className="dark:bg-slate-900 bg-white">
		<CardHeader>
			<h2 className="text-2xl font-bold pb-2">Music source</h2>
		</CardHeader>
		<CardContent>
			<SourceToggle />
		</CardContent>
	</Card>
);

export default SourceSetting;
