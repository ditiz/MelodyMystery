import { Check, Link2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import type { BattleKind } from "@/lib/battle";
import { gameLink, type PlaylistRef } from "@/lib/music-source";

const LABELS = {
	idle: "Copy game link",
	copied: "Link copied",
	failed: "Could not copy",
};
const RESET_AFTER = 2500;

interface CopyLinkButtonProps {
	playlist: PlaylistRef;
	battle?: BattleKind;
}

const CopyLinkButton = ({ playlist, battle }: CopyLinkButtonProps) => {
	const [status, setStatus] = useState<keyof typeof LABELS>("idle");

	useEffect(() => {
		if (status === "idle") return;
		const timer = setTimeout(() => setStatus("idle"), RESET_AFTER);
		return () => clearTimeout(timer);
	}, [status]);

	const copy = async () => {
		try {
			await navigator.clipboard.writeText(
				gameLink(playlist, window.location.origin, battle),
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
