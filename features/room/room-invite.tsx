import { Share2 } from "lucide-react";
import { useMemo } from "react";
import { encode, QrCodeDataType } from "uqr";
import { Button } from "@/components/ui/button";
import CopyLinkButton from "@/features/music-quizz/copy-link-button";
import type { PlaylistRef } from "@/lib/music-source";
import { roomLink } from "@/lib/room-link";

/** The three corners stay as they are, or phones would not find the code. */
const isCorner = (type: QrCodeDataType) => type === QrCodeDataType.Position;

/** A QR code whose columns are bars with round ends, like the rest of the game. */
function drawCode(text: string) {
	const { data, types, size } = encode(text, { ecc: "M", border: 3 });
	const isBar = (x: number, y: number) =>
		!!data[y]?.[x] && !isCorner(types[y][x]);
	let squares = "";
	let bars = "";

	for (let x = 0; x < size; x++) {
		for (let y = 0; y < size; y++) {
			if (!data[y][x]) continue;
			if (isCorner(types[y][x])) {
				squares += `M${x} ${y}h1v1h-1z`;
				continue;
			}
			if (isBar(x, y - 1)) continue;
			let end = y;
			while (isBar(x, end + 1)) end++;
			// A line as wide as a cell. One of no length is a dot.
			bars += `M${x + 0.5} ${y + 0.5}V${end + 0.5}`;
		}
	}
	return { size, squares, bars };
}

interface RoomInviteProps {
	playlist: PlaylistRef;
	roomId: string;
	hostName: string;
}

/** Everything that brings friends into the room. */
const RoomInvite = ({ playlist, roomId, hostName }: RoomInviteProps) => {
	const link = roomLink(playlist, window.location.origin, roomId);
	const { size, squares, bars } = useMemo(() => drawCode(link), [link]);

	const share = () =>
		navigator
			.share({
				title: "Melody Mystery",
				text: `${hostName} invites you to a blind test`,
				url: link,
			})
			// Closed without choosing anyone
			.catch(() => {});

	return (
		<div className="flex flex-wrap items-center gap-5">
			<svg
				viewBox={`0 0 ${size} ${size}`}
				role="img"
				aria-label="QR code that opens the room"
				className="size-44 shrink-0 bg-paper text-ink"
			>
				<path d={squares} fill="currentColor" shapeRendering="crispEdges" />
				<path
					d={bars}
					stroke="currentColor"
					strokeWidth={0.96}
					strokeLinecap="round"
				/>
			</svg>
			<div className="flex min-w-0 flex-col items-start gap-3">
				<p className="max-w-[24ch] text-pretty text-lg">
					Friends scan this code, or open the link.
				</p>
				<p className="max-w-[32ch] text-pretty text-muted-foreground">
					Then come back here: they only get in while this page is on your
					screen.
				</p>
				<CopyLinkButton playlist={playlist} roomId={roomId} />
				{"share" in navigator ? (
					<Button size="lg" variant="secondary" onClick={share}>
						<Share2 /> Share
					</Button>
				) : null}
			</div>
		</div>
	);
};

export default RoomInvite;
