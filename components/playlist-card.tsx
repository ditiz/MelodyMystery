"use client";

import { useAtomValue } from "jotai";
import Link from "next/link";
import { useState, ViewTransition } from "react";
import { gamePath, type PlaylistRef } from "@/lib/music-source";
import { addToHistory } from "@/lib/playlist-history";
import { battleKindAtom } from "@/state/game-mode";
import Cover from "./cover";

interface PlaylistCardProps {
	playlist: PlaylistRef & { name: string };
	description?: string;
}

/** A cover to click. Its letters dance under the mouse. */
const PlaylistCard = ({ playlist, description }: PlaylistCardProps) => {
	const { source, id, name } = playlist;
	const battle = useAtomValue(battleKindAtom);
	const [isActive, setIsActive] = useState(false);

	return (
		<Link
			href={gamePath(playlist, battle)}
			// The whole page, so that the cover can travel to it right away
			prefetch
			onClick={() => addToHistory({ source, id, name })}
			onPointerEnter={(e) => setIsActive(e.pointerType === "mouse")}
			onPointerLeave={() => setIsActive(false)}
			onFocus={() => setIsActive(true)}
			onBlur={() => setIsActive(false)}
			className="group block"
		>
			<ViewTransition
				name={`cover-${source}-${id}`}
				share="cover"
				default="none"
			>
				<Cover
					playlist={playlist}
					playing={isActive}
					className="transition-transform duration-300 ease-spring group-hover:-translate-y-1.5"
				/>
			</ViewTransition>
			<h3 className="mt-3 font-semibold leading-snug">{name}</h3>
			{description ? (
				<p className="mt-0.5 text-pretty text-muted-foreground text-sm">
					{description}
				</p>
			) : null}
		</Link>
	);
};

export default PlaylistCard;
