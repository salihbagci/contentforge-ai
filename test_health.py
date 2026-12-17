from unittest import TestCase
from fastapi.testclient import TestClient
from studio import app

class HealthTests(TestCase):
    def test_health(self):
        response = TestClient(app).get('/health')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {'status': 'ok'})
