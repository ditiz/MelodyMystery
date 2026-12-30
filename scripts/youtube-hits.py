"""Writes data/youtube-hits.json: the most viewed videos of each artist preset.

Blind tests and battles on one artist only play those. Run it again after
adding a preset with the style "artists", and from time to time, to follow new
songs: python3 scripts/youtube-hits.py
"""

import json
import re
import time
import unicodedata
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from youtube import Video, get, playlist_videos

DATA = Path(__file__).parent.parent / "data"
PLAYER = "https://www.youtube.com/youtubei/v1/player?prettyPrint=false"
CLIENT = {"clientName": "WEB", "clientVersion": "2.20251201.01.00", "hl": "en"}
CALLS_AT_ONCE = 6
# YouTube takes us for a robot now and then, and answers the next time
TRIES, PAUSE = 12, 4
# As in lib/hits.ts
MIN_HITS, MAX_HITS = 10, 40

refusals: Counter[str] = Counter()


def views(video_id: str) -> int | None:
    """Zero when the video is private or was removed, None when refused."""
    body = {"context": {"client": CLIENT}, "videoId": video_id}
    answer = json.loads(get(PLAYER, body))
    if "videoDetails" in answer:
        return int(answer["videoDetails"].get("viewCount", 0))
    status = answer.get("playabilityStatus", {})
    reason = status.get("reason", "no reason")
    if status.get("status") == "ERROR" or "private" in reason.lower():
        return 0
    refusals[reason] += 1
    return None


def all_views(pool: ThreadPoolExecutor, video_ids: set[str]) -> dict[str, int]:
    seen: dict[str, int] = {}
    for _ in range(TRIES):
        left = sorted(video_ids - seen.keys())
        for video_id, count in zip(left, pool.map(views, left)):
            if count is not None:
                seen[video_id] = count
        print(f"Views of {len(seen)} videos out of {len(video_ids)}")
        if len(seen) == len(video_ids):
            return seen
        time.sleep(PAUSE)
    # A list without some of the biggest hits would look right
    raise RuntimeError(f"YouTube refuses to answer, try again later: {refusals}")


def plain(text: str) -> str:
    """Lowercase words without accents or punctuation."""
    text = unicodedata.normalize("NFKD", re.sub(r"['’`]", "", text.lower()))
    text = "".join(c for c in text if not unicodedata.combining(c))
    return " ".join(re.findall(r"\w+", text))


def name_of(title: str) -> str:
    """The artist and the song, without "(Official Video)" or the guests."""
    name = re.sub(r"\([^()]*\)|\[[^\[\]]*\]", " ", title).split("|")[0]
    name = re.sub(r"\s(ft|feat)\.? .*?(?= - |$)", "", name, flags=re.I)
    # "Artist | Song" has nothing else before the bar
    return name if " - " in name or "|" not in title or len(name) > 20 else title


def keep_one(videos: list[Video]) -> list[Video]:
    """One video per song, the first: two would be two right answers. So would
    a medley of songs that are there on their own. Those come last, where only
    the big battles go."""
    songs = {plain(name_of(v.title).split(" - ", 1)[-1]) for v in videos}
    kept: dict[str, Video] = {}
    medleys: dict[str, Video] = {}
    for video in videos:
        name = name_of(video.title)
        parts = name.split(" - ", 1)[-1].split(" / ")
        is_medley = len(parts) > 1 and any(plain(part) in songs for part in parts)
        (medleys if is_medley else kept).setdefault(plain(name) or video.title, video)
    return [*kept.values(), *medleys.values()]


presets = [
    preset
    for preset in json.loads((DATA / "playlists.json").read_text())
    if "artists" in preset["styles"]
]
with ThreadPoolExecutor(CALLS_AT_ONCE) as pool:
    playlists = list(pool.map(lambda p: playlist_videos(p["id"]), presets))
    seen = all_views(pool, {video.id for videos in playlists for video in videos})

hits = {}
for preset, videos in zip(presets, playlists):
    for video in videos:
        if not seen[video.id]:
            print(f"{preset['name']}: no views for {video.id}, {video.title}")
    known = {video.id: video for video in videos if seen[video.id]}
    ranked = sorted(known.values(), key=lambda v: seen[v.id], reverse=True)
    best = keep_one(ranked)[:MAX_HITS]
    if len(best) < MIN_HITS:
        raise RuntimeError(f"{preset['name']}: only {len(best)} videos with views")
    hits[preset["id"]] = [video.id for video in best]
    print(f"{preset['name']}: {', '.join(video.title for video in best[:3])}")

out = DATA / "youtube-hits.json"
out.write_text(json.dumps(hits, indent="\t") + "\n")
print(f"{len(hits)} playlists written to {out}")
