# PrivateVault

PrivateVault is a zero-knowledge cloud file-storage project. The intended security boundary is strict: files, filenames, and user metadata are encrypted in the user's browser before any network request. The server stores and serves ciphertext only.

> **Status: foundation only — not safe for sensitive uploads.** Client-side encryption, authentication, persistence, and file storage are not implemented yet. Do not upload real or confidential files.

## Architecture

- **Browser:** future home of key derivation, encryption/decryption, encrypted metadata, and plaintext previews.
- **Vercel / FastAPI:** API transport, authorization, quotas, and operational controls. It must never receive plaintext files, vault passwords, or unwrapped encryption keys.
- **Supabase:** planned identity, encrypted metadata records, and ciphertext object storage. A dedicated schema and restrictive RLS policies must be introduced before use.
- **Recovery:** user-held recovery material only. If all decryption material is lost, the service cannot restore access.

## Security invariants

1. No server-side master key and no server-side decryption.
2. Encrypt file contents and sensitive metadata in the browser.
3. Use audited cryptographic libraries and authenticated encryption; do not invent cryptographic primitives.
4. Never log passwords, plaintext, keys, recovery material, or decrypted filenames.
5. Every user-owned record and object must be isolated by authenticated identity and database/storage policy.
6. Production uploads stay disabled until the cryptographic design, auth, RLS, storage rules, and tests have been independently reviewed.

## Development

Python 3.12+:

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
pytest
uvicorn api.index:app --reload
```

The current API only exposes a health check. The web page is a non-functional project status screen.

## Planned milestones

- [x] Establish repository, API skeleton, documentation, and CI checks.
- [ ] Threat-model review and cryptographic protocol specification.
- [ ] Browser key hierarchy, password-based wrapping, recovery flow, and crypto test vectors.
- [ ] Authentication, session lifecycle, and abuse controls.
- [ ] Isolated Supabase schema, RLS, and private object storage policies.
- [ ] Encrypted upload/download with integrity and size limits.
- [ ] Security review, penetration testing, and production readiness gate.

See [docs/THREAT_MODEL.md](docs/THREAT_MODEL.md) and [SECURITY.md](SECURITY.md).
