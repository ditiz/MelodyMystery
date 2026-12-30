import { Check, Link2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import type { BattleKind } from "@/lib/battle";
import { gameLink, type PlaylistRef } from "@/lib/music-source";
import { roomLink } from "@/lib/room-link";

const LABELS = {
	idle: "Copy game link",
	copied: "Link copied",
	failed: "Could not copy",
};
const RESET_AFTER = 2500;

interface CopyLinkButtonProps {
	playlist: PlaylistRef;
	battle?: BattleKind;
	/** To play in this room, instead of alone. */
	roomId?: string;
}

const CopyLinkButton = ({ playlist, battle, roomId }: CopyLinkButtonProps) => {
	const [status, setStatus] = useState<keyof typeof LABELS>("idle");

	useEffect(() => {
		if (status === "idle") return;
		const timer = setTimeout(() => setStatus("idle"), RESET_AFTER);
		return () => clearTimeout(timer);
	}, [status]);

	const copy = async () => {
		try {
			const { origin } = window.location;
			await navigator.clipboard.writeText(
				roomId
					? roomLink(playlist, origin, roomId)
					: gameLink(playlist, origin, battle),
			);
			setStatus("copied");
		} catch {
			// Refused by the browser, or not a secure page
			setStatus("failed");
		}
	};

	return (
		<>
			{/* As wide as its longest label, or it would shrink once clicked */}
			<Button size="lg" variant="secondary" className="min-w-60" onClick={copy}>
				{status === "copied" ? <Check /> : <Link2 />}
				{LABELS[status]}
			</Button>
			<span role="status" className="sr-only">
				{status === "idle" ? null : LABELS[status]}
			</span>
		</>
	);
};

export default CopyLinkButton;
