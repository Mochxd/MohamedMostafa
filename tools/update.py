#!/usr/bin/env python3
"""Keep the videos and LinkedIn posts in index.html up to date.

    python3 tools/update.py youtube    look for new videos on the channel
    python3 tools/update.py linkedin   add the post in POST_URL, POST_TITLE and POST_NOTE
    python3 tools/update.py render     rewrite index.html after editing content.json

content.json is the source. The parts of index.html between the "auto" comments
are written from it. Everything else in index.html is left alone.
"""
import datetime
import html
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FEED = "https://www.youtube.com/feeds/videos.xml?channel_id="
NS = {
    "atom": "http://www.w3.org/2005/Atom",
    "yt": "http://www.youtube.com/xml/schemas/2015",
}
# YouTube's feed sometimes answers 404 or 500 for a channel that is fine.
WAITS = (20, 60, 180, 300)


def fetch(url, waits=WAITS):
    for wait in (*waits, None):
        try:
            with urllib.request.urlopen(url, timeout=30) as reply:
                return reply.read()
        except (urllib.error.URLError, TimeoutError, ConnectionError) as error:
            if wait is None:
                raise SystemExit(f"YouTube's feed did not answer: {error}")
            print(f"{error}. Trying again in {wait} seconds.")
            time.sleep(wait)


def read_feed(xml):
    """The feed's videos, newest first, without Shorts."""
    try:
        root = ET.fromstring(xml)
    except ET.ParseError as error:
        raise SystemExit(f"YouTube's feed is not valid XML: {error}")
    if root.tag != f"{{{NS['atom']}}}feed":
        raise SystemExit("That page is not a YouTube feed.")
    videos = []
    for entry in root.findall("atom:entry", NS):
        video = entry.findtext("yt:videoId", "", NS)
        title = " ".join(entry.findtext("atom:title", "", NS).split())
        published = entry.findtext("atom:published", "", NS)
        link = entry.find("atom:link", NS)
        if not re.fullmatch(r"[\w-]{11}", video, re.ASCII) or not title or not published:
            raise SystemExit("A video in YouTube's feed is missing its id, title or date.")
        if link is not None and "/shorts/" in link.get("href", ""):
            continue
        videos.append({"id": video, "title": title, "published": published})
    return sorted(videos, key=lambda v: v["published"], reverse=True)


def day(iso):
    date = datetime.date.fromisoformat(iso[:10])
    return f"{date.day} {date:%B %Y}"


def add_videos(content, feed):
    """Add the feed's videos that are newer than every video the site knows."""
    known = {v["id"] for v in content["videos"]} | set(content["hidden_videos"])
    dates = [v["published"] for v in feed if v["id"] in known]
    if feed and not dates:
        raise SystemExit("None of the site's videos are in the feed. Is it the right channel?")
    new = [v for v in feed if v["id"] not in known and v["published"] > max(dates)]
    content["videos"] = [
        {"id": v["id"], "label": day(v["published"]), "title": v["title"], "note": ""} for v in new
    ] + content["videos"]
    return [v["title"] for v in new]


def add_post(content, url, title, note):
    parts = urllib.parse.urlsplit(url.strip())
    host = parts.hostname or ""
    if parts.scheme != "https" or not (host == "linkedin.com" or host.endswith(".linkedin.com")):
        raise SystemExit("The post link must start with https://www.linkedin.com/")
    if not parts.path.startswith(("/posts/", "/feed/update/", "/pulse/")):
        raise SystemExit("That LinkedIn link is not a post. Use Copy link to post.")
    title, note = " ".join(title.split()), " ".join(note.split())
    if not title:
        raise SystemExit("The post needs a title.")
    # The query string only holds LinkedIn's tracking codes.
    link = f"https://www.linkedin.com{parts.path}"
    content["posts"] = [{"url": link, "title": title, "note": note}] + [
        p for p in content["posts"] if p["url"] != link
    ]


def render_videos(videos):
    first, *rest = [{k: html.escape(x) for k, x in v.items()} for v in videos]
    note = f'<span class="dim">{first["note"]}</span>' if first["note"] else ""
    out = [
        f'  <a class="film" href="https://www.youtube.com/watch?v={first["id"]}">',
        '    <span class="still" aria-hidden="true"><i></i></span>',
        f'    <span><span class="dim">{first["label"]}</span><strong>{first["title"]}</strong>{note}<u>Watch on YouTube</u></span>',
        "  </a>",
    ]
    if rest:
        out += ['  <h3 class="sub">Earlier videos</h3>', '  <ul class="more">']
        out += [
            f'    <li><a href="https://www.youtube.com/watch?v={v["id"]}">{v["title"]}</a><p>{v["label"]}</p></li>'
            for v in rest
        ]
        out.append("  </ul>")
    return "\n".join(out)


def render_posts(posts):
    if not posts:
        return ""
    out = ['  <h3 class="sub">Lately on LinkedIn</h3>', '  <ul class="more">']
    for post in posts:
        p = {k: html.escape(x) for k, x in post.items()}
        note = f'<p>{p["note"]}</p>' if p["note"] else ""
        out.append(f'    <li><a href="{p["url"]}">{p["title"]}</a>{note}</li>')
    out.append("  </ul>")
    return "\n".join(out)


def replace(page, name, body):
    start, end = f"<!-- auto:{name} -->", f"<!-- /auto:{name} -->"
    if page.count(start) != 1 or page.count(end) != 1:
        raise SystemExit(f"index.html must hold {start} and {end} once each.")
    before, rest = page.split(start)
    after = rest.split(end)[1]
    return f"{before}{start}\n{body}{chr(10) if body else ''}  {end}{after}"


def main(command, root=ROOT):
    data, index = root / "content.json", root / "index.html"
    content = json.loads(data.read_text("utf-8"))
    if command == "youtube":
        channel = os.environ.get("YOUTUBE_CHANNEL_ID", "")
        if not re.fullmatch(r"UC[\w-]{22}", channel, re.ASCII):
            raise SystemExit("YOUTUBE_CHANNEL_ID must be a channel id that starts with UC.")
        added = add_videos(content, read_feed(fetch(FEED + channel)))
        print("New videos: " + "; ".join(added) if added else "No new videos.")
    elif command == "linkedin":
        add_post(content, *(os.environ.get(k, "") for k in ("POST_URL", "POST_TITLE", "POST_NOTE")))
    elif command != "render":
        raise SystemExit(__doc__)
    page = index.read_text("utf-8")
    page = replace(page, "videos", render_videos(content["videos"]))
    page = replace(page, "posts", render_posts(content["posts"]))
    data.write_text(json.dumps(content, ensure_ascii=False, indent=2) + "\n", "utf-8")
    index.write_text(page, "utf-8")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) == 2 else "")
