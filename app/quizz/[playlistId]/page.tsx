import MusicQuizz from "@/features/music-quizz/music-quizz";

export default async function YoutubeQuizz({
	params,
}: PageProps<"/quizz/[playlistId]">) {
	const { playlistId } = await params;

	return (
		<MusicQuizz key={playlistId} source="youtube" playlistId={playlistId} />
	);
}
