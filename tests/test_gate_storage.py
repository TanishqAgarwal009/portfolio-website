import json
from pathlib import Path
import tempfile
import threading
import unittest
from http.server import ThreadingHTTPServer
from urllib.request import Request, urlopen
from unittest.mock import patch
import studio_server


class GateStorageTest(unittest.TestCase):
    def test_publish_and_media_persist(self):
        with tempfile.TemporaryDirectory() as folder:
            with patch.multiple(studio_server, DATA_DIR=Path(folder), DB=Path(folder) / "test.sqlite3"):
                server = ThreadingHTTPServer(("127.0.0.1", 0), studio_server.Handler)
                thread = threading.Thread(target=server.serve_forever, daemon=True)
                thread.start()
                base = "http://127.0.0.1:" + str(server.server_port)
                try:
                    def post(path, body, mime):
                        req = Request(base + path, data=body, headers={"Content-Type": mime})
                        with urlopen(req) as response:
                            return json.load(response)

                    media = post("/api/admin/media", b"sample-video", "video/mp4")
                    project = {"title": "Reel", "doorIds": ["video"], "previewVideo": media["src"]}
                    published = {"projects": [project]}
                    draft = {"projects": [project, {"title": "Unpublished"}]}
                    post("/api/admin/portfolio", json.dumps({"published": published, "draft": draft}).encode(), "application/json")
                    for path, expected in (("/api/portfolio", published), ("/api/admin/portfolio", draft)):
                        with urlopen(base + path) as response:
                            self.assertEqual(json.load(response), expected)
                    with urlopen(base + media["src"]) as response:
                        self.assertEqual(response.read(), b"sample-video")
                        self.assertEqual(response.headers["Content-Type"], "video/mp4")
                finally:
                    server.shutdown()
                    server.server_close()
                    thread.join()
