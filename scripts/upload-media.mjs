#!/usr/bin/env node
/**
 * Sends the files of a local media folder to a running site through the admin upload API.
 *
 * Use it when the database already has the media records (after `npm run seed`) but the files
 * themselves are not on the server: no bucket is configured and you cannot copy them over SSH.
 * The server stores each file in its own media folder and rebuilds the resized copies.
 *
 *   node scripts/upload-media.mjs https://your-domain.com you@your-domain.com
 *   node scripts/upload-media.mjs https://your-domain.com you@your-domain.com --dir media --limit 5
 *
 * It asks for the admin password (not shown while typing, never stored). Safe to run again: files
 * the server already has are skipped.
 *
 * Why every file is sent twice: Payload refuses to store an upload under a name that a record
 * already uses, so the first upload is saved as "name-1.ext". Sending it again under the original
 * name then succeeds (nothing uses that name any more) and Payload removes the "-1" copy.
 */
import fs from "node:fs/promises";
import path from "node:path";
import readline from "node:readline";

const args = process.argv.slice(2);
const flag = (name, fallback) => {
  const index = args.indexOf(`--${name}`);
  return index === -1 ? fallback : args.splice(index, 2)[1];
};
const dir = path.resolve(flag("dir", "media"));
const limit = Number(flag("limit", "0"));
const [siteArg, email] = args;

if (!siteArg || !email) {
  console.error("Usage: node scripts/upload-media.mjs <site url> <admin email> [--dir media] [--limit n]");
  process.exit(1);
}
const site = siteArg.replace(/\/+$/, "");

/** Reads a line from the terminal without echoing it. */
function askHidden(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    process.stdout.write(question);
    rl._writeToOutput = () => {};
    rl.question("", (answer) => {
      rl.close();
      process.stdout.write("\n");
      resolve(answer);
    });
  });
}

async function api(pathname, options = {}) {
  const response = await fetch(`${site}${pathname}`, options);
  const text = await response.text();
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    body = undefined;
  }
  if (!response.ok) {
    const reason = body?.errors?.[0]?.message ?? text.slice(0, 200);
    throw new Error(`${options.method ?? "GET"} ${pathname}: ${response.status} ${reason}`);
  }
  return body;
}

/** Whether the server already has the file. (The file route does not answer HEAD requests.) */
async function onServer(filename) {
  const response = await fetch(`${site}/api/media/file/${encodeURIComponent(filename)}`);
  await response.body?.cancel();
  return response.ok;
}

async function send(id, filename, mimeType, data, headers) {
  const form = new FormData();
  form.set("_payload", "{}");
  form.set("file", new Blob([data], { type: mimeType || "application/octet-stream" }), filename);
  const result = await api(`/api/media/${id}`, { method: "PATCH", headers, body: form });
  return result.doc.filename;
}

const password = process.env.MEDIA_UPLOAD_PASSWORD ?? (await askHidden(`Password for ${email}: `));

const login = await api("/api/users/login", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ email, password }),
}).catch((error) => {
  console.error(`Could not sign in. ${error instanceof Error ? error.message : error}`);
  process.exit(1);
});
const headers = { Authorization: `JWT ${login.token}` };
console.log(`Signed in to ${site}`);

const { docs } = await api("/api/media?limit=2000&depth=0&pagination=false", { headers });
console.log(`${docs.length} media records on the site; reading files from ${dir}`);

const counts = { uploaded: 0, present: 0, missing: 0, failed: 0, renamed: 0 };
let done = 0;

for (const doc of docs) {
  if (limit && counts.uploaded >= limit) break;
  done += 1;
  const label = `[${done}/${docs.length}] ${doc.filename}`;
  try {
    if (await onServer(doc.filename)) {
      counts.present += 1;
      continue;
    }
    // A record left as "name-1.ext" by an interrupted run still needs the file called "name.ext".
    const original = doc.filename.replace(/-1(\.[^.]+)$/, "$1");
    let data;
    let localName = doc.filename;
    try {
      data = await fs.readFile(path.join(dir, doc.filename));
    } catch {
      try {
        data = await fs.readFile(path.join(dir, original));
        localName = original;
      } catch {
        counts.missing += 1;
        console.warn(`${label}: not found in ${dir}, skipped`);
        continue;
      }
    }

    let stored = await send(doc.id, localName, doc.mimeType, data, headers);
    if (stored !== localName) stored = await send(doc.id, localName, doc.mimeType, data, headers);
    if (stored !== localName) {
      counts.renamed += 1;
      console.warn(`${label}: stored as ${stored}`);
    }
    counts.uploaded += 1;
    console.log(`${label}: uploaded`);
  } catch (error) {
    counts.failed += 1;
    console.error(`${label}: FAILED. ${error instanceof Error ? error.message : error}`);
  }
}

console.log(
  `\nDone. Uploaded ${counts.uploaded}, already on the server ${counts.present}, ` +
    `not found locally ${counts.missing}, failed ${counts.failed}` +
    (counts.renamed ? `, stored under a different name ${counts.renamed}` : "") +
    ".",
);
if (counts.failed || counts.missing) process.exit(1);
