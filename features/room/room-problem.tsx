import { Button } from "@/components/ui/button";
import { MAX_PLAYERS } from "@/lib/room";
import type { RoomFailure } from "@/lib/room-connection";

export const PROBLEMS: Record<RoomFailure, string> = {
	"broken-link": "This link is not complete. Ask for it again.",
	"open-elsewhere":
		"This room is already open in another tab of this browser. To play as someone else, open the link in a private window.",
	unsupported:
		"This browser cannot open a room. Try with another one, or without private browsing.",
	full: `This room is full: ${MAX_PLAYERS} players at most. You get in as soon as someone leaves.`,
	"no-relay":
		"The service that introduces players to each other does not answer. Check your connection.",
	"no-direct-link":
		"One of the two networks refuses direct links between players. Try with another one: Wi-Fi instead of mobile data, or the reverse.",
	"wrong-clock":
		"The host is there, but the two devices do not agree on the time. Set both clocks to automatic, then try again.",
	"not-found": "Nobody answers. The host may have closed the page.",
};

/** The host is told about someone who could not get in. */
export const HOST_PROBLEMS: Partial<Record<RoomFailure, string>> = {
	"no-relay": PROBLEMS["no-relay"],
	"no-direct-link":
		"Someone cannot get in: their network or yours refuses direct links between players. Another network may work: Wi-Fi instead of mobile data, or the reverse.",
};

interface RoomNoteProps {
	children: React.ReactNode;
	onRetry?: () => void;
}

/** Something is wrong, and the rest of the screen stays there. */
export const RoomNote = ({ children, onRetry }: RoomNoteProps) => (
	<div
		role="status"
		className="fade-in slide-in-from-top-2 flex animate-in flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-3xl bg-coral px-6 py-3 font-semibold text-ink"
	>
		<p className="min-w-0 flex-1 basis-60 text-pretty">{children}</p>
		{onRetry ? (
			<Button
				variant="ghost"
				className="-mr-3 bg-ink/12 hover:bg-ink/20"
				onClick={onRetry}
			>
				Try again
			</Button>
		) : null}
	</div>
);
