# PrivateVault Threat Model (Initial)

## Assets

- Plaintext files and previews
- File names, folder names, tags, and other sensitive metadata
- Vault keys, per-file keys, password-derived wrapping keys, and recovery material
- Account identity, sessions, ciphertext, and encrypted metadata

## Security goals

- Confidentiality from the hosting provider, database operators, and storage operators.
- Integrity and authenticity of encrypted file data.
- Isolation between accounts.
- Safe locking and key erasure from application state as far as browser runtime constraints permit.
- Transparent recovery semantics without server-side decryption capability.

## Adversaries and limits

### Curious or compromised service operator
The service must only receive ciphertext and wrapped key material. This does not protect against malicious frontend code being served to the browser.

### Database or object-storage disclosure
RLS and storage policies reduce unauthorized access, while client-side encryption protects file content. Ciphertext metadata still leaks operational facts such as object sizes, access patterns, and timing.

### Network attacker
HTTPS is required. Authenticated encryption detects tampering; transport security remains necessary.

### Malicious or compromised browser, device, extension, or endpoint
Out of scope for cryptographic confidentiality guarantees. A compromised endpoint can observe plaintext or keys while the vault is unlocked.

### Malicious dependency or deployment pipeline
Dependencies, build artifacts, and frontend delivery are in the trust boundary. Pin and review dependencies, protect the production branch, and audit release artifacts.

## Key design constraints

The target design uses a random vault key, independently generated per-file data keys, authenticated encryption, and a user-controlled recovery mechanism. Password-based key derivation must use a reviewed memory-hard KDF (Argon2id) with versioned, documented parameters. Each file key is wrapped by the vault key. Nonces must be unique per key and algorithm requirements must be followed.

No production crypto implementation should be written until the protocol, versioning, associated-data rules, recovery semantics, and test vectors are reviewed.

## Known leakage

Even with encrypted filenames and metadata, the service may observe account identifiers, ciphertext sizes, object counts, timestamps, IP addresses, and access patterns. The product must document these limits honestly.

## Open decisions before production

- Exact crypto library and supported browser matrix
- Password-change and recovery protocol
- File chunking and authenticated streaming format
- Metadata schema and versioning
- Session model and device revocation
- Retention, deletion, backups, and key destruction semantics
- Independent cryptographic and application security review
