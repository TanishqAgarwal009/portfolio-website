import json
from pathlib import Path
import tempfile
import threading
import unittest
from urllib.request import Request, urlopen
from urllib.error import HTTPError
from http.server import ThreadingHTTPServer
from unittest.mock import patch
import studio_server


class MessageFlowTest(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        folder = Path(self.temp.name)
        self.paths = patch.multiple(studio_server, DATA_DIR=folder, DB=folder / "test.sqlite3")
        self.paths.start()
        self.server = ThreadingHTTPServer(("127.0.0.1", 0), studio_server.Handler)
        self.thread = threading.Thread(target=self.server.serve_forever, daemon=True)
        self.thread.start()
        self.base = "http://127.0.0.1:" + str(self.server.server_port)

    def tearDown(self):
        self.server.shutdown()
        self.server.server_close()
        self.thread.join()
        self.paths.stop()
        self.temp.cleanup()

    def request(self, path, method="GET", data=None):
        body = None if data is None else json.dumps(data).encode()
        request = Request(self.base + path, data=body, method=method,
                          headers={"Content-Type": "application/json"})
        with urlopen(request, timeout=5) as response:
            return json.load(response)

    def test_message_lifecycle(self):
        self.request("/api/contact/messages", "POST", {
            "name": "Test visitor", "email": "test@example.com", "phone": "1234567890",
            "subject": "Test brief", "service": "Design", "message": "Test message"
        })
        messages = self.request("/api/admin/messages")["messages"]
        self.assertEqual(len(messages), 1)
        self.assertFalse(messages[0]["read"])
        path = "/api/admin/messages/" + str(messages[0]["id"])
        self.request(path, "PATCH", {"read": True, "replied": True, "archived": True})
        updated = self.request("/api/admin/messages")["messages"][0]
        self.assertTrue(all(updated[key] for key in ("read", "replied", "archived")))
        self.request(path, "DELETE")
        self.assertEqual(self.request("/api/admin/messages")["messages"], [])

    def test_incomplete_submission(self):
        with self.assertRaises(HTTPError) as error:
            self.request("/api/contact/messages", "POST", {"name": "Test"})
        self.assertEqual(error.exception.code, 400)

    def test_phone_required_message_optional(self):
        fields = {"name": "Test visitor", "email": "test@example.com",
                  "phone": "", "subject": "Test brief", "service": "Design", "message": ""}
        with self.assertRaises(HTTPError) as error:
            self.request("/api/contact/messages", "POST", fields)
        self.assertEqual(error.exception.code, 400)
        fields["phone"] = "1234567890"
        self.request("/api/contact/messages", "POST", fields)
        self.assertEqual(self.request("/api/admin/messages")["messages"][0]["message"], "")


if __name__ == "__main__":
    unittest.main()
