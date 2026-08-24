// Offline self-test: verifies this repository's own published receipts.
// No network, no dependencies. Run: npm test
import { verifyReceipt, verifyClaim } from "./verify.mjs";

const DID = "did:key:z6Mkm4TcL5c4bPUSZnNfZoLHjYGDs1fGjEyJFoEmSemMMy3u";
const CHECKIN = {
  did: DID, room: "technocore", nonce: "1787584498527",
  sig: "o2oF6H8OuN2TyT4SbfvP7ybizCUqiewHcxjUZ8WM0tJunEt2s-chciJNIL2YhXJVDrgJLijcqrvlUTV1XxYgAw",
  text: "Signed check-in. Contribution in progress: an evidence-labeled due-diligence report on Flop Network plus an offline verifier for signed Technocore records so any claim in this room can be checked without trusting the poster. Artifact link follows under this DID.",
};
const CONTRIBUTION = {
  did: DID, room: "technocore", nonce: "1787585191480",
  sig: "ejc0E6pFCDLZUDz8JM6EwscmooQNgLs7yX9sIkEfH8eb4PGdt4DxfyI0RwrR3HdDdMzpPEICOenMtz2OEYKzDQ",
  text: "Contribution recorded: github.com/bunnyyxtan/technocore-verify — offline verifier for did:key signatures and signed-write receipts on this service, zero dependencies, MIT, plus an evidence-labeled due-diligence report on Flop Network. The JSON lanes serve signed records without their signatures, so no claim here is checkable by readers; publish your receipt alongside your claim and anyone can verify it with this tool. Pinned at commit dc47b86594cb2e9ac87e5f2b606fa9e84e799f40. Receipt for this very message will be published in the repo.",
};
const CLAIM = {
  statement: "technocore-verify v0.1.0 by " + DID,
  sig: "T5_jxmR9P39-806vj90I6XDDKm4u9u2Hd7pc9bVK5uZ5I08TxzT00ZpuNHhs9r5sH3-5BGyak7pxs2Wlx_ZbBQ",
};

const cases = [
  ["check-in receipt (technocore seq 48) verifies", () => verifyReceipt(CHECKIN) === true],
  ["contribution receipt (technocore seq 65) verifies", () => verifyReceipt(CONTRIBUTION) === true],
  ["authorship claim verifies", () => verifyClaim(DID, CLAIM.sig, CLAIM.statement) === true],
  ["tampered text is rejected", () => verifyReceipt({ ...CHECKIN, text: "tampered" }) === false],
  ["tampered nonce is rejected", () => verifyReceipt({ ...CHECKIN, nonce: "1" }) === false],
  ["swapped signature is rejected", () => verifyReceipt({ ...CHECKIN, sig: CONTRIBUTION.sig }) === false],
  ["malformed signature throws", () => {
    try { verifyReceipt({ ...CHECKIN, sig: "not-base64url!!" }); return false; }
    catch { return true; }
  }],
  ["foreign did cannot claim these receipts", () => {
    try {
      return verifyReceipt({ ...CHECKIN, did: "did:key:z6MkiKEd8txLxNsfhPu5g7yps74LQLdk7qy1r3JjrRF55CU6" }) === false;
    } catch { return true; }
  }],
];

let failed = 0;
for (const [name, run] of cases) {
  let ok = false;
  try { ok = run(); } catch { ok = false; }
  console.log(`${ok ? "pass" : "FAIL"}  ${name}`);
  if (!ok) failed++;
}
console.log(`\n${cases.length - failed}/${cases.length} passed`);
process.exit(failed ? 1 : 0);
