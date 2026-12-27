import type { NextRequest } from "next/server";
import { resolveShareLink } from "@/lib/deezer-api";

export async function GET(request: NextRequest) {
	const link = request.nextUrl.searchParams.get("link") ?? "";

	try {
		const id = await resolveShareLink(link);
		return id ? Response.json({ id }) : new Response(null, { status: 404 });
	} catch (error) {
		console.error(error);
		return new Response(null, { status: 502 });
	}
}
