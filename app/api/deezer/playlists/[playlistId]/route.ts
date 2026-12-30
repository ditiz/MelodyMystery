import type { NextRequest } from "next/server";
import { fetchSongs } from "@/lib/deezer-api";
import { readNbHits } from "@/lib/hits";

export async function GET(
	request: NextRequest,
	{ params }: RouteContext<"/api/deezer/playlists/[playlistId]">,
) {
	const { playlistId } = await params;
	if (!/^\d+$/.test(playlistId)) return new Response(null, { status: 404 });

	try {
		const nbHits = readNbHits(request.nextUrl.searchParams.get("hits"));
		const songs = await fetchSongs(playlistId, nbHits);
		return songs
			? Response.json(songs, { headers: { "Cache-Control": "no-store" } })
			: new Response(null, { status: 404 });
	} catch (error) {
		console.error(error);
		return new Response(null, { status: 502 });
	}
}
