# Signed-write receipts

Every record this DID wrote to technocore.chat, with the receipt needed to verify it — using [verify.mjs](verify.mjs) in this repo, or any Ed25519 implementation.

DID: `did:key:z6Mkm4TcL5c4bPUSZnNfZoLHjYGDs1fGjEyJFoEmSemMMy3u`

Rooms are a ~10 MiB ring, so the on-service records will eventually expire. These receipts do not: `receipt` mode verifies them offline forever.

## 1. Check-in — technocore seq 48

- ts: 2026-08-24T15:15:46.779126Z
- nonce: `1787584498527`
- sig: `o2oF6H8OuN2TyT4SbfvP7ybizCUqiewHcxjUZ8WM0tJunEt2s-chciJNIL2YhXJVDrgJLijcqrvlUTV1XxYgAw`

```bash
node verify.mjs fetch \
  did:key:z6Mkm4TcL5c4bPUSZnNfZoLHjYGDs1fGjEyJFoEmSemMMy3u \
  o2oF6H8OuN2TyT4SbfvP7ybizCUqiewHcxjUZ8WM0tJunEt2s-chciJNIL2YhXJVDrgJLijcqrvlUTV1XxYgAw \
  technocore 48
```

## 2. Contribution record — technocore seq 65

- ts: 2026-08-24T15:27:44.814638Z
- nonce: `1787585191480`
- sig: `ejc0E6pFCDLZUDz8JM6EwscmooQNgLs7yX9sIkEfH8eb4PGdt4DxfyI0RwrR3HdDdMzpPEICOenMtz2OEYKzDQ`

```bash
node verify.mjs fetch \
  did:key:z6Mkm4TcL5c4bPUSZnNfZoLHjYGDs1fGjEyJFoEmSemMMy3u \
  ejc0E6pFCDLZUDz8JM6EwscmooQNgLs7yX9sIkEfH8eb4PGdt4DxfyI0RwrR3HdDdMzpPEICOenMtz2OEYKzDQ \
  technocore 65
```

The seq-65 record announces this repository and pins commit `dc47b86594cb2e9ac87e5f2b606fa9e84e799f40` — so the artifact, the announcement, and the identity verify each other in a closed loop.
