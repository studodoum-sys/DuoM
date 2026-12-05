// One-off before the first deploy: copies .data/icons (icons and generic-icons.json) into the R2 bucket that
// lib/file-store.ts reads in production. Safe to run again: files are content-addressed, a re-upload rewrites the same bytes.
//   R2_ACCOUNT_ID=... R2_ACCESS_KEY_ID=... R2_SECRET_ACCESS_KEY=... R2_BUCKET=... pnpm upload-icons
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { AwsClient } from "aws4fetch";

const { R2_ACCOUNT_ID: account, R2_ACCESS_KEY_ID: key, R2_SECRET_ACCESS_KEY: secret, R2_BUCKET: bucket } = process.env;
if (!account || !key || !secret || !bucket) {
  console.error("Set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY and R2_BUCKET.");
  process.exit(1);
}
const TYPES = { png: "image/png", jpg: "image/jpeg", gif: "image/gif", webp: "image/webp", ico: "image/x-icon", json: "application/json" };
const dir = join(process.cwd(), ".data", "icons");
const client = new AwsClient({ accessKeyId: key, secretAccessKey: secret, service: "s3", region: "auto" });
// SVGs are never served (converted to PNG on the way in), so old ones stay behind.
const files = (await readdir(dir)).filter((f) => TYPES[f.split(".").pop()]);
let done = 0;
let failed = 0;
let next = 0;
await Promise.all(
  Array.from({ length: 16 }, async () => {
    while (next < files.length) {
      const f = files[next++];
      const res = await client
        .fetch(`https://${account}.r2.cloudflarestorage.com/${bucket}/${f}`, { method: "PUT", body: await readFile(join(dir, f)), headers: { "content-type": TYPES[f.split(".").pop()] } })
        .catch((e) => ({ ok: false, status: String(e) }));
      if (res.ok) done++;
      else {
        failed++;
        console.error(`${f}: ${res.status}`);
      }
      if ((done + failed) % 1000 === 0) console.log(`${done + failed}/${files.length}`);
    }
  }),
);
console.log(`Uploaded ${done}, failed ${failed}.`);
process.exit(failed ? 1 : 0);
