import json
import os
import shutil
import sys
import tempfile
import unittest
import urllib.error
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
import update  # noqa: E402

OLD = ("AAAAAAAAAAA", "Episode 1", "2026-12-01T10:00:00+00:00", "watch?v=")


def feed(*videos):
    entries = "".join(
        f'<entry><yt:videoId>{i}</yt:videoId><title>{t}</title><published>{d}</published>'
        f'<link rel="alternate" href="https://www.youtube.com/{kind}{i}"/></entry>'
        for i, t, d, kind in videos
    )
    return (
        '<feed xmlns="http://www.w3.org/2005/Atom" '
        f'xmlns:yt="http://www.youtube.com/xml/schemas/2015">{entries}</feed>'
    ).encode()


class UpdateTest(unittest.TestCase):
    def setUp(self):
        self.root = Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, self.root)
        shutil.copy(ROOT / "index.html", self.root)
        first = {"id": OLD[0], "label": "One", "title": "Episode 1", "note": "Mine"}
        content = {"videos": [first], "hidden_videos": [], "posts": []}
        (self.root / "content.json").write_text(json.dumps(content))
        update.main("render", self.root)

    def files(self):
        return [(self.root / f).read_text("utf-8") for f in ("content.json", "index.html")]

    def youtube(self, xml):
        env = {"YOUTUBE_CHANNEL_ID": "UC" + "a" * 22}
        with mock.patch.dict(os.environ, env), mock.patch.object(update, "fetch", return_value=xml):
            update.main("youtube", self.root)

    def linkedin(self, url, title="Title", note=""):
        env = {"POST_URL": url, "POST_TITLE": title, "POST_NOTE": note}
        with mock.patch.dict(os.environ, env):
            update.main("linkedin", self.root)

    def test_nothing_new_changes_nothing(self):
        before = self.files()
        self.youtube(feed(OLD))
        self.assertEqual(before, self.files())

    def test_new_video_leads_and_the_old_one_moves_down(self):
        new = ("BBBBBBBBBBB", "Part 2 &lt;b&gt; &amp; more", "2026-12-27T10:00:00+00:00", "watch?v=")
        self.youtube(feed(new, OLD))
        page = self.files()[1]
        self.assertIn('<a class="film" href="https://www.youtube.com/watch?v=BBBBBBBBBBB">', page)
        self.assertIn("<strong>Part 2 &lt;b&gt; &amp; more</strong>", page)
        self.assertIn("27 December 2026", page)
        self.assertIn('<li><a href="https://www.youtube.com/watch?v=AAAAAAAAAAA">Episode 1</a>', page)
        before = self.files()
        self.youtube(feed(new, OLD))
        self.assertEqual(before, self.files())

    def test_shorts_older_and_hidden_videos_stay_out(self):
        content = json.loads(self.files()[0])
        content["hidden_videos"] = ["EEEEEEEEEEE"]
        (self.root / "content.json").write_text(json.dumps(content))
        self.youtube(feed(
            ("EEEEEEEEEEE", "Hidden", "2026-12-28T10:00:00+00:00", "watch?v="),
            ("CCCCCCCCCCC", "Short", "2026-12-27T10:00:00+00:00", "shorts/"),
            OLD,
            ("DDDDDDDDDDD", "Older", "2020-01-01T10:00:00+00:00", "watch?v="),
        ))
        self.assertEqual(1, len(json.loads(self.files()[0])["videos"]))

    def test_bad_feeds_stop_without_touching_the_site(self):
        before = self.files()
        other = ("BBBBBBBBBBB", "Someone else", "2026-12-27T10:00:00+00:00", "watch?v=")
        bad_id = ('"><script>', "x", "2026-12-27T10:00:00+00:00", "watch?v=")
        for xml in (b"", b"<html/>", b"not xml", feed(other), feed(bad_id, OLD)):
            with self.subTest(xml=xml), self.assertRaises(SystemExit):
                self.youtube(xml)
            self.assertEqual(before, self.files())

    def test_post_is_added_once_escaped_and_without_tracking(self):
        url = "https://www.linkedin.com/posts/mochxd_appium-activity-1-abcd"
        self.linkedin(url + "?utm_source=share&rcm=x", "Old title")
        self.linkedin(url, "<i>New</i>", "A & B")
        content, page = self.files()
        self.assertEqual(1, len(json.loads(content)["posts"]))
        self.assertIn(f'<li><a href="{url}">&lt;i&gt;New&lt;/i&gt;</a><p>A &amp; B</p></li>', page)

    def test_links_that_are_not_posts_are_refused(self):
        for url in ("", "javascript:alert(1)", "https://evil.com/posts/x",
                    "https://linkedin.com.evil.com/posts/x", "https://www.linkedin.com/in/mochxd/"):
            with self.subTest(url=url), self.assertRaises(SystemExit):
                self.linkedin(url)

    def test_fetch_retries_then_gives_up(self):
        error = urllib.error.HTTPError("u", 404, "Not Found", {}, None)
        good = mock.MagicMock()
        good.__enter__.return_value.read.return_value = b"ok"
        with mock.patch("time.sleep"), mock.patch("urllib.request.urlopen") as urlopen:
            urlopen.side_effect = [error, good]
            self.assertEqual(b"ok", update.fetch("u"))
            urlopen.side_effect = error
            with self.assertRaises(SystemExit):
                update.fetch("u")


if __name__ == "__main__":
    unittest.main()
