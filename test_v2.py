from unittest import TestCase
from unittest.mock import patch
from tempfile import TemporaryDirectory
from pathlib import Path
from fastapi.testclient import TestClient
import studio, json, visuals


class StudioTests(TestCase):
    def setUp(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        db = patch.object(studio.db, "DB", Path(temp.name) / "test.db")
        db.start()
        self.addCleanup(db.stop)
        self.c = TestClient(studio.app)
        self.b = studio.EXAMPLE.model_dump()

    def test_pdf_invalid(self):
        self.assertEqual(
            self.c.post("/pdf", files={"file": ("bad.pdf", b"bad")}).status_code, 422
        )

    def test_history(self):
        data = self.c.post("/generate/offline", json=self.b).json()
        data["copy"]["slogan"] = "Sürüm 2"
        new = self.c.post("/save", json=data).json()
        self.assertNotEqual(data["id"], new["id"])
        self.assertNotEqual(
            self.c.get("/history/1").json()["copy"]["slogan"], "Sürüm 2"
        )

    @patch("studio.httpx.post")
    def test_sources(self, m):
        doc = self.c.post(
            "/pdf",
            files={
                "file": (
                    "demo.pdf",
                    (studio.ROOT / "FleetMind-Kampanya.pdf").read_bytes(),
                )
            },
        ).json()
        self.b.update(
            doc=doc["doc"], language="EN", model="qwen3.5:9b", temperature=0.5
        )
        m.return_value.json.return_value = {
            "eval_count": 123,
            "message": {"content": (studio.ROOT / "campaign.json").read_text()},
        }
        result = self.c.post("/generate/ollama", json=self.b).json()
        self.assertTrue(0 < len(result["refs"]) <= 3)
        self.assertGreater(result["refs"][0]["page"], 0)
        req = m.call_args.kwargs["json"]
        self.assertEqual(
            json.loads(req["messages"][1]["content"])["sources"], result["refs"]
        )
        self.assertEqual(req["options"]["temperature"], 0.5)
        self.assertEqual(result["stats"]["tokens"], 123)

    @patch("studio.httpx.post")
    def test_revision(self, m):
        data = self.c.get("/example").json()
        m.return_value.json.return_value = {"message": {"content": '{"text":"Test"}'}}
        result = self.c.post("/rewrite/instagram/1", json=data).json()
        data["copy"]["instagram"][1] = "Test"
        self.assertEqual(result["copy"], data["copy"])

    def test_workflow(self):
        graph = visuals.workflow("example", "sd.safetensors")
        self.assertEqual(graph["5"]["inputs"]["positive"], ["2", 0])
        self.assertEqual(graph["2"]["inputs"]["text"], "example")

    @patch("visuals.checkpoints", return_value=["sd"])
    @patch("visuals.time.sleep")
    @patch("visuals.httpx.Client")
    def test_image(self, client, sleep, models):
        c = client.return_value.__enter__.return_value
        c.post.return_value.json.return_value = {"prompt_id": "xyz"}
        c.get.return_value.json.return_value = {
            "xyz": {"outputs": {"7": {"images": [{"filename": "a.png"}]}}}
        }
        c.get.return_value.content = b"\x89PNG"
        self.assertEqual(visuals.render("robot", "sd").media_type, "image/png")
