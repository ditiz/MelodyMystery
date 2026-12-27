import MusicQuizz from "@/features/music-quizz/music-quizz";

export default async function DeezerQuizz({
	params,
}: PageProps<"/quizz/deezer/[playlistId]">) {
	const { playlistId } = await params;

	return (
		<MusicQuizz key={playlistId} source="deezer" playlistId={playlistId} />
	);
}
