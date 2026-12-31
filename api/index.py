from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pathlib import Path
from starlette.responses import FileResponse, JSONResponse

app = FastAPI(title="PrivateVault API", version="0.2.0", docs_url=None, redoc_url=None, openapi_url=None)
ROOT = Path(__file__).resolve().parent.parent
WEB = ROOT / "web"

app.add_middleware(CORSMiddleware, allow_origins=[], allow_credentials=False, allow_methods=[], allow_headers=[])

@app.middleware("http")
async def security_headers(request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "no-referrer"
    response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
    response.headers["Cache-Control"] = "no-store"
    response.headers["Content-Security-Policy"] = "default-src 'self'; base-uri 'none'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'"
    if request.url.scheme == "https":
        response.headers["Strict-Transport-Security"] = "max-age=63072000; includeSubDomains"
    return response

@app.get("/api/health")
async def health():
    return {"status":"ok","service":"privatevault-api","stage":"local-encryption-preview"}

@app.get("/")
async def home():
    return FileResponse(WEB / "index.html")

@app.get("/styles.css")
async def styles():
    return FileResponse(WEB / "styles.css", media_type="text/css")

@app.get("/app.js")
async def script():
    return FileResponse(WEB / "app.js", media_type="text/javascript")
