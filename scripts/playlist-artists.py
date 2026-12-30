"""Writes data/playlist-artists.json: who plays in each preset.

The search uses it, so that "nirvana" finds Grunge. Run it again after adding
presets, or when they have changed a lot: python3 scripts/playlist-artists.py
"""

import json
import re
import time
import unicodedata
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from youtube import get, playlist_videos

DATA = Path(__file__).parent.parent / "data"
CALLS_AT_ONCE = 6
NOBODY = {"various artists", "multi interpretes", "unknown artist"}


def plain(text: str) -> str:
    """Lowercase words without accents or punctuation, between two spaces."""
    text = unicodedata.normalize("NFKD", text.lower())
    text = "".join(c for c in text if not unicodedata.combining(c))
    return f" {' '.join(re.findall(r'\w+', text))} "


def deezer_artists(playlist_id: str) -> list[str]:
    url = f"https://api.deezer.com/playlist/{playlist_id}/tracks?limit=500"
    # Deezer allows 50 calls every 5 seconds, and answers without data after that
    while "data" not in (answer := json.loads(get(url))):
        if answer["error"]["code"] != 4:
            raise RuntimeError(f"{playlist_id}: {answer['error']}")
        time.sleep(5)
    tracks = answer["data"]
    names = Counter(t["artist"]["name"].strip() for t in tracks if t["preview"])
    return [n for n, _ in names.most_common() if plain(n).strip() not in NOBODY]


def youtube_artists(videos, known: dict[str, str]) -> list[str]:
    """Who plays, as far as titles tell: they have no format of their own."""
    squeezed = {key.replace(" ", ""): name for key, name in known.items()}
    names = Counter()
    for _, title, channel in videos:
        owner = re.sub(r"( - Topic|VEVO| Official)$", "", channel)
        first, *others = re.split(r" [-–|:] |[|,]", title)
        found = {known.get(plain(owner)), known.get(plain(first))}
        if channel.endswith("VEVO"):
            found.add(squeezed.get(plain(owner).replace(" ", "")))
        if plain(first).replace(" ", "") == plain(owner).replace(" ", ""):
            found.add(known.get(plain(first), first.strip()))
        if found == {None}:
            # "BTS (방탄소년단) 'Dynamite'"
            found = {known.get(plain(re.split(r" [(\"'‘“「]", title)[0]))}
        if found == {None} and " - " not in title:
            # "Song | Film | Singer". A single word could be anything
            found = {known.get(plain(o)) for o in others if " " in o.strip()}
        names.update(found - {None})
    return [name for name, _ in names.most_common()]


def ids(file: str) -> list[str]:
    return [preset["id"] for preset in json.loads((DATA / file).read_text())]


deezer, youtube = ids("deezer-playlists.json"), ids("playlists.json")
with (
    ThreadPoolExecutor(CALLS_AT_ONCE) as deezer_pool,
    ThreadPoolExecutor(CALLS_AT_ONCE) as youtube_pool,
):
    videos = youtube_pool.map(playlist_videos, youtube)
    artists = dict(zip(deezer, deezer_pool.map(deezer_artists, deezer)))
    known = {plain(name): name for names in artists.values() for name in names}
    for playlist_id, found in zip(youtube, videos):
        artists[playlist_id] = youtube_artists(found, known)

out = DATA / "playlist-artists.json"
out.write_text(json.dumps(artists, ensure_ascii=False, indent="\t") + "\n")
print(f"{len(artists)} playlists written to {out}")
print("Nobody found in", [i for i, names in artists.items() if not names])
