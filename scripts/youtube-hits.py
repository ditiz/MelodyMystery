"""Writes data/youtube-hits.json: the most viewed videos of each artist preset.

Blind tests and battles on one artist only play those. Run it again after
adding a preset with the style "artists", and from time to time, to follow new
songs: python3 scripts/youtube-hits.py
"""

import json
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from youtube import get, playlist_videos

DATA = Path(__file__).parent.parent / "data"
PLAYER = "https://www.youtube.com/youtubei/v1/player?prettyPrint=false"
CLIENT = {"clientName": "WEB", "clientVersion": "2.20251201.01.00", "hl": "en"}
CALLS_AT_ONCE = 6
# YouTube takes us for a robot now and then, and answers the next time
TRIES, PAUSE = 12, 4
# As in lib/hits.ts
MIN_HITS, MAX_HITS = 10, 40


def views(video_id: str) -> int | None:
    """Zero when the video is private or was removed, None when refused."""
    body = {"context": {"client": CLIENT}, "videoId": video_id}
    answer = json.loads(get(PLAYER, body))
    if "videoDetails" in answer:
        return int(answer["videoDetails"].get("viewCount", 0))
    refused = "not a bot" in answer.get("playabilityStatus", {}).get("reason", "")
    return None if refused else 0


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
    raise RuntimeError("YouTube refuses to answer, try again later")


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
    known = {video.id: video for video in videos if seen[video.id]}
    best = sorted(known.values(), key=lambda v: seen[v.id], reverse=True)[:MAX_HITS]
    if len(best) < MIN_HITS:
        raise RuntimeError(f"{preset['name']}: only {len(best)} videos with views")
    hits[preset["id"]] = [video.id for video in best]
    print(f"{preset['name']}: {', '.join(video.title for video in best[:3])}")

out = DATA / "youtube-hits.json"
out.write_text(json.dumps(hits, indent="\t") + "\n")
print(f"{len(hits)} playlists written to {out}")
