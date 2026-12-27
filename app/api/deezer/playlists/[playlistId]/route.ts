import { fetchPlaylistSongs } from "@/lib/deezer-api";

export async function GET(
	_request: Request,
	{ params }: RouteContext<"/api/deezer/playlists/[playlistId]">,
) {
	const { playlistId } = await params;
	if (!/^\d+$/.test(playlistId)) return new Response(null, { status: 404 });

	try {
		const songs = await fetchPlaylistSongs(playlistId);
		return songs
			? Response.json(songs, { headers: { "Cache-Control": "no-store" } })
			: new Response(null, { status: 404 });
	} catch (error) {
		console.error(error);
		return new Response(null, { status: 502 });
	}
}
