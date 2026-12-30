from fastapi.testclient import TestClient
from api.index import app

client = TestClient(app)

def test_health_endpoint():
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"

def test_security_headers_are_present():
    response = client.get("/api/health")
    assert response.headers["x-content-type-options"] == "nosniff"
    assert response.headers["x-frame-options"] == "DENY"
    assert "default-src 'self'" in response.headers["content-security-policy"]

def test_home_page_warns_not_ready():
    response = client.get("/")
    assert response.status_code == 200
    assert "Not ready for sensitive files" in response.text
