# Security Policy

## Current status

PrivateVault is an early foundation and is **not production-ready**. Do not upload sensitive data. There is currently no implemented authentication, encryption protocol, database persistence, or file storage.

## Reporting

Please report vulnerabilities privately to the repository owner through GitHub's private vulnerability reporting feature if enabled. Do not publish exploit details or real user data in public issues.

## Non-negotiable invariants

- The server must never receive plaintext file bytes, plaintext sensitive metadata, vault passwords, or unwrapped file keys.
- No server-held master key, escrow key, or hidden recovery path.
- Encryption and decryption happen in the user's browser.
- Use reviewed cryptographic libraries and documented formats.
- Enforce authorization at the API, database, and object-storage layers.
- Never commit credentials, tokens, recovery phrases, test secrets, or production data.
- Any security incident affecting key material or ciphertext integrity blocks release until investigated.

## Release gate

Uploads must remain disabled until cryptographic tests, authentication tests, RLS/storage policy tests, dependency review, and an independent security review pass.
