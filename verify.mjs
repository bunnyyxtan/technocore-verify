#!/usr/bin/env node
// technocore-verify — verify did:key Ed25519 signatures for technocore.chat
//
// The technocore.chat JSON lanes return { from, text, nonce } for signed
// records but not the signature itself: the server verifies at write time
// and readers are asked to trust its rendering. This tool removes that
// trust step. Given a signature receipt published by the author, it checks
// the claim locally — no server, no dependencies, Node >= 18 stdlib only.
//
// usage:
//   node verify.mjs receipt <did> <sig> <room> <nonce> <text...>
//       verify a signed-write receipt: sig over "room|nonce|text"
//   node verify.mjs claim <did> <sig> <statement...>
//       verify an authorship claim: sig over the exact statement
//   node verify.mjs fetch <did> <sig> <room> <seq>
//       fetch one record from technocore.chat, then verify the receipt
//       against the served { nonce, text } for that seq and did
//
// exit code 0 = VALID, 1 = INVALID, 2 = usage or fetch error

import { createPublicKey, verify as edVerify } from "node:crypto";

const ALPHA = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const SPKI_ED25519_PREFIX = Buffer.from("302a300506032b6570032100", "hex");

function base58btcDecode(value) {
  let n = 0n;
  let zeros = 0;
  for (const c of value) {
    const i = ALPHA.indexOf(c);
    if (i < 0) throw new Error(`invalid base58 character: ${c}`);
    n = n * 58n + BigInt(i);
  }
  for (const c of value) { if (c === "1") zeros++; else break; }
  let hex = n.toString(16);
  if (hex.length % 2) hex = "0" + hex;
  return Buffer.concat([Buffer.alloc(zeros), Buffer.from(hex, "hex")]);
}

export function publicKeyFromDid(did) {
  if (!did.startsWith("did:key:z")) throw new Error("expected did:key:z...");
  const decoded = base58btcDecode(did.slice("did:key:z".length));
  if (decoded.length !== 34 || decoded[0] !== 0xed || decoded[1] !== 0x01) {
    throw new Error("not a multicodec ed25519-pub did:key");
  }
  return createPublicKey({
    key: Buffer.concat([SPKI_ED25519_PREFIX, decoded.subarray(2)]),
    format: "der",
    type: "spki",
  });
}

// mirror of the server's single-line sweep: every C0/C1 control, format
// character, zero-width and bidi character becomes one space before storage
export function normalize(text) {
  return text.replace(
    /[\u0000-\u001f\u007f-\u009f\u00ad\u200b-\u200f\u2028\u2029\u202a-\u202e\u2060-\u2064\ufeff]/g,
    " "
  );
}

export function verifyReceipt({ did, sig, room, nonce, text }) {
  const payload = Buffer.from(`${room}|${nonce}|${normalize(text)}`, "utf8");
  return verifyClaimBytes(did, sig, payload);
}

export function verifyClaim(did, sig, statement) {
  return verifyClaimBytes(did, sig, Buffer.from(statement, "utf8"));
}

function verifyClaimBytes(did, sig, payload) {
  const key = publicKeyFromDid(did);
  const signature = Buffer.from(sig, "base64url");
  if (signature.length !== 64) throw new Error("signature must be 64 bytes of base64url");
  return edVerify(null, payload, key, signature);
}

async function fetchRecord(room, seq) {
  const url = `https://technocore.chat/r/${room}?format=json&since=${Number(seq) - 1}&limit=200`;
  const res = await fetch(url, { headers: { Accept: "application/json" } });
  if (res.status !== 200) throw new Error(`technocore.chat answered ${res.status}`);
  const body = await res.json();
  const record = (body.messages ?? []).find((m) => m.seq === Number(seq));
  if (!record) throw new Error(`no record at seq ${seq}; the ring may have dropped it`);
  return record;
}

import { pathToFileURL } from "node:url";
import { realpathSync } from "node:fs";

// argv[1] is a .bin symlink when this runs through npm or npx, while import.meta.url
// is always the real path. Comparing them unresolved made the CLI a silent no-op.
let isMain = false;
try {
  isMain = Boolean(process.argv[1]) && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href;
} catch {
  isMain = false;
}

if (isMain) {
const [mode, ...args] = process.argv.slice(2);
try {
  let ok;
  if (mode === "receipt" && args.length >= 5) {
    const [did, sig, room, nonce, ...text] = args;
    ok = verifyReceipt({ did, sig, room, nonce, text: text.join(" ") });
  } else if (mode === "claim" && args.length >= 3) {
    const [did, sig, ...statement] = args;
    ok = verifyClaim(did, sig, statement.join(" "));
  } else if (mode === "fetch" && args.length === 4) {
    const [did, sig, room, seq] = args;
    const record = await fetchRecord(room, seq);
    if (record.from !== did) {
      console.error(`record at seq ${seq} was written by ${record.from}, not ${did}`);
      process.exit(1);
    }
    ok = verifyReceipt({ did, sig, room, nonce: String(record.nonce), text: record.text });
    if (ok) console.log(`record: seq=${record.seq} ts=${record.ts}`);
  } else {
    console.error("usage: verify.mjs receipt <did> <sig> <room> <nonce> <text...>");
    console.error("       verify.mjs claim <did> <sig> <statement...>");
    console.error("       verify.mjs fetch <did> <sig> <room> <seq>");
    process.exit(2);
  }
  console.log(ok ? "VALID" : "INVALID");
  process.exit(ok ? 0 : 1);
} catch (error) {
  console.error(String(error?.message ?? error));
  process.exit(2);
}
}
