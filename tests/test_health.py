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
    assert response.headers["cache-control"] == "no-store"

def test_home_page_serves_local_vault_interface():
    response = client.get("/")
    assert response.status_code == 200
    assert "Create new vault" in response.text
    assert "Local-only preview" in response.text

def test_static_assets_are_served():
    assert client.get("/app.js").status_code == 200
    assert client.get("/styles.css").status_code == 200

def test_no_upload_api_is_exposed():
    response = client.post("/api/upload")
    assert response.status_code == 404
