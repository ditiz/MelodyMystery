"""What the scripts read on YouTube, which needs no key."""

import json
import re
import time
import urllib.request
from typing import NamedTuple

# YouTube only sends the list of videos to browsers it knows
BROWSER = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36"
TRIES = 4


class Video(NamedTuple):
    id: str
    title: str
    channel: str


def get(url: str, body: dict | None = None) -> str:
    headers = {"User-Agent": BROWSER, "Accept-Language": "en"}
    if body:
        headers["Content-Type"] = "application/json"
    data = json.dumps(body).encode() if body else None
    request = urllib.request.Request(url, data, headers)
    for tries_left in reversed(range(TRIES)):
        try:
            return urllib.request.urlopen(request, timeout=12).read().decode()
        except OSError:
            if not tries_left:
                raise
            time.sleep(2)
    raise AssertionError


def find(node, key: str):
    if isinstance(node, dict):
        if key in node:
            yield node[key]
        for value in node.values():
            yield from find(value, key)
    elif isinstance(node, list):
        for value in node:
            yield from find(value, key)


def playlist_videos(playlist_id: str) -> list[Video]:
    """The first hundred videos."""
    for _ in range(TRIES):
        # YouTube sometimes sends the page without its videos
        if videos := read_page(playlist_id):
            return videos
        time.sleep(2)
    raise RuntimeError(f"{playlist_id}: no videos")


def read_page(playlist_id: str) -> list[Video]:
    page = get(f"https://www.youtube.com/playlist?hl=en&list={playlist_id}")
    found = re.search(r"var ytInitialData = (\{.*?\});</script>", page, re.S)
    data = json.loads(found[1]) if found else {}

    # The same playlist comes in one layout or the other
    videos = [
        Video(
            video["videoId"],
            video["title"]["runs"][0]["text"],
            video["shortBylineText"]["runs"][0]["text"],
        )
        for video in find(data, "playlistVideoRenderer")
        if "shortBylineText" in video
    ]
    for item in find(data, "lockupViewModel"):
        video = next(find(item, "lockupMetadataViewModel"), {})
        rows = next(find(video, "metadataRows"), None)
        if rows and "metadataParts" in rows[0]:
            channel = rows[0]["metadataParts"][0]["text"]["content"]
            videos.append(Video(item["contentId"], video["title"]["content"], channel))
    return videos
