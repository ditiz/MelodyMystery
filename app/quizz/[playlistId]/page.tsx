import MusicQuizz from "@/features/music-quizz/music-quizz";

export default async function Quizz({
	params,
}: PageProps<"/quizz/[playlistId]">) {
	const { playlistId } = await params;

	return (
		<div className="flex min-h-screen flex-col items-center justify-between p-2 lg:p-24">
			<MusicQuizz key={playlistId} playlistId={playlistId} />
		</div>
	);
}
