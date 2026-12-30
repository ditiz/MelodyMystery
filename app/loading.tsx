import Loader from "@/components/ui/Loader";

export default function Loading() {
	return (
		<div className="grid flex-1 place-items-center">
			<Loader className="h-16 *:w-4" />
		</div>
	);
}
