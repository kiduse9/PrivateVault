# PrivateVault

PrivateVault is a zero-knowledge cloud-storage project. This release adds a **browser-only local encryption preview**. It does not upload files or provide cloud sync.

## Current preview

- Creates a random 256-bit vault key in the browser.
- Derives a wrapping key from the passphrase with PBKDF2-HMAC-SHA-256 (600,000 iterations).
- Generates a fresh random AES-256-GCM key for each file.
- Encrypts file contents and sensitive filename/type metadata in the browser.
- Wraps each per-file key with the vault key.
- Exports and imports a portable `.pvault` encrypted JSON archive.
- No plaintext file, passphrase, or unwrapped key is sent to the server.

**Important:** This is a local prototype, not a production cloud vault. It has no authentication, server-side persistence, cloud uploads, account sync, multi-device support, or independent security review. The production design should use Argon2id with a reviewed implementation, a versioned cryptographic envelope, recovery protocol, and extensive test vectors. PBKDF2 is used here because Web Crypto supports it natively; it is not the final KDF decision.

## Run locally

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn api.index:app --reload
pytest
```

Open http://127.0.0.1:8000. Use a strong unique passphrase. Export the encrypted archive after adding files. If you lose the passphrase, the archive cannot be recovered. Keep multiple backups in secure locations.

## Security boundary

The server only serves static application assets and a health endpoint. Encryption/decryption occurs in the browser using Web Crypto. This does not protect against a compromised device, malicious browser extension, or malicious frontend code delivered by the hosting platform. Metadata such as archive size and usage patterns can still leak if/when cloud storage is added.

## Roadmap

- [x] Browser-local encryption prototype and encrypted archive import/export
- [ ] Argon2id KDF integration and protocol test vectors
- [ ] Independent cryptographic design review
- [ ] Authentication and secure session/device lifecycle
- [ ] Dedicated Supabase schema, RLS, and private ciphertext storage
- [ ] Encrypted cloud sync and robust chunked upload/download
- [ ] Recovery protocol, deletion semantics, backups, and audit review
- [ ] Production penetration test and release gate

Do not store irreplaceable or highly sensitive information in this prototype.
