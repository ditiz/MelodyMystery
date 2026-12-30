import { notFound } from "next/navigation";
import Battle from "@/features/battle/battle";
import type { BattleKind } from "@/lib/battle";
import { type MusicSource, SOURCE_LABELS } from "@/lib/music-source";

const isKind = (kind: string): kind is BattleKind =>
	kind === "artists" || kind === "songs";
const isSource = (source: string): source is MusicSource =>
	Object.hasOwn(SOURCE_LABELS, source);

export default async function BattlePage({
	params,
}: PageProps<"/battle/[kind]/[source]/[playlistId]">) {
	const { kind, source, playlistId } = await params;
	if (!isKind(kind) || !isSource(source)) notFound();

	return (
		<Battle
			key={`${kind}/${source}/${playlistId}`}
			kind={kind}
			playlist={{ source, id: playlistId }}
		/>
	);
}
