import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { AwsClient } from "aws4fetch";

// Stored files (icons and the generic-icon list). Production runs serverless with no lasting disk, so with R2_* set they
// go to a Cloudflare R2 bucket (S3 API); unset (local development), to .data/icons as before.
export const LOCAL_DIR = join(/* turbopackIgnore: true */ process.cwd(), ".data", "icons");

const r2 = () => {
  const { R2_ACCOUNT_ID: account, R2_ACCESS_KEY_ID: key, R2_SECRET_ACCESS_KEY: secret, R2_BUCKET: bucket } = process.env;
  return account && key && secret && bucket
    ? { client: new AwsClient({ accessKeyId: key, secretAccessKey: secret, service: "s3", region: "auto" }), base: `https://${account}.r2.cloudflarestorage.com/${bucket}/` }
    : null;
};

// Names are ours (content hashes, fixed names), never user input.
export async function putFile(name: string, body: Uint8Array, contentType: string) {
  const s = r2();
  if (!s) {
    await mkdir(LOCAL_DIR, { recursive: true });
    return writeFile(join(LOCAL_DIR, name), body);
  }
  const res = await s.client.fetch(s.base + name, { method: "PUT", body: new Uint8Array(body), headers: { "content-type": contentType } });
  if (!res.ok) throw new Error(`R2 put ${name}: ${res.status}`);
}

export async function getFile(name: string): Promise<Uint8Array<ArrayBuffer> | null> {
  const s = r2();
  if (!s) return readFile(join(LOCAL_DIR, name)).then((b) => new Uint8Array(b), () => null);
  const res = await s.client.fetch(s.base + name);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`R2 get ${name}: ${res.status}`);
  return new Uint8Array(await res.arrayBuffer());
}
