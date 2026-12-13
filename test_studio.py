import unittest
from unittest.mock import patch
from fastapi.testclient import TestClient
from studio import app, EXAMPLE

client = TestClient(app)


class Tests(unittest.TestCase):
    def setUp(self):
        self.b = EXAMPLE.model_dump()

    def test_calendar(self):
        d = client.get("/example").json()
        self.assertEqual([x["day"] for x in d["calendar"]], list(range(1, 31)))

    def test_offline(self):
        self.b["brand"] = "Demo"
        d = client.post("/generate/offline", json=self.b).json()
        self.assertIn("Demo", d["copy"]["linkedin"])
        self.assertEqual(len(d["copy"]["instagram"]), 3)

    def test_invalid(self):
        self.b["features"] = []
        self.assertEqual(client.post("/generate/offline", json=self.b).status_code, 422)

    @patch("studio.httpx.post")
    def test_ollama_protocol(self, m):
        import json

        m.return_value.json.return_value = {
            "message": {"content": json.dumps(client.get("/example").json()["copy"])}
        }
        self.assertEqual(client.post("/generate/ollama", json=self.b).status_code, 200)
        self.assertIn("format", m.call_args.kwargs["json"])

    @patch("studio.httpx.post")
    def test_bad_output(self, m):
        m.return_value.json.return_value = {"message": {"content": "{}"}}
        self.assertEqual(client.post("/generate/ollama", json=self.b).status_code, 502)

    @patch("studio.httpx.get")
    def test_status(self, m):
        import studio

        m.return_value.json.return_value = {"models": [{"name": studio.MODEL}]}
        self.assertTrue(client.get("/model").json()["found"])

    @patch("studio.httpx.post")
    def test_timeout(self, m):
        import httpx

        m.side_effect = httpx.ReadTimeout("timeout")
        self.assertEqual(client.post("/generate/ollama", json=self.b).status_code, 504)

    @patch("studio.httpx.post")
    def test_missing(self, m):
        import httpx

        m.return_value = httpx.Response(
            404,
            json={"error": "model missing"},
            request=httpx.Request("POST", "http://localhost"),
        )
        self.assertIn(
            "404", client.post("/generate/ollama", json=self.b).json()["detail"]
        )

    @patch("studio.httpx.post")
    def test_retry(self, m):
        import json

        good = json.dumps(client.get("/example").json()["copy"])
        m.return_value.json.side_effect = [
            {"message": {"content": "{}"}},
            {"message": {"content": "```json\n" + good + "\n```"}},
        ]
        self.assertEqual(client.post("/generate/ollama", json=self.b).status_code, 200)
        self.assertEqual(m.call_count, 2)

    @patch("studio.httpx.post")
    def test_connection(self, m):
        import httpx

        m.side_effect = httpx.ConnectError("offline")
        self.assertEqual(client.post("/generate/ollama", json=self.b).status_code, 503)
