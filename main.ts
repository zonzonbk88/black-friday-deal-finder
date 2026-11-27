// Bargain Friday — the hand-in program for the Black Friday deal finder bounty.
//
// Node 22, standard library only. It takes the site in app/ and the screenshots in
// screenshots/ from beside this file, copies them into the output directory, and
// writes dossier.json there with the vendored make.fun library. The dossier is the
// summary the judge reads: the screenshots, the first load's files and bytes, and
// the site's source. vendor/makefun-frontend.ts must stay exactly as the kit ships
// it, because the scorer rebuilds the dossier with its own copy and compares bytes.
//
// Run it outside the grader like this:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Inside the grader, MAKEFUN_OUTPUT_DIR is unset and /output is used instead.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';
import { CHECKED_AT, deals } from './app/data.js';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Validate every deal before anything is written: a bad price or a missing
// field must fail the build loudly, with the deal id, instead of silently
// shipping a dossier that shows a wrong price to the judge.
const REQUIRED_FIELDS = ['id', 'title', 'store', 'category', 'price', 'was', 'url', 'checked', 'source', 'verdict', 'evidence'];
const VERDICTS = new Set(['New low', 'Strong price', 'Routine sale']);
const seenIds = new Set();
const problems = [];
for (const deal of deals) {
  const id = deal?.id ?? '(missing id)';
  for (const field of REQUIRED_FIELDS) {
    if (deal?.[field] === undefined || deal?.[field] === null || deal?.[field] === '') {
      problems.push(`${id}: missing required field "${field}"`);
    }
  }
  if (seenIds.has(deal?.id)) problems.push(`${id}: duplicate deal id`);
  seenIds.add(deal?.id);
  if (typeof deal?.price !== 'number' || !Number.isFinite(deal.price) || deal.price <= 0) {
    problems.push(`${id}: sale price must be a positive number, got ${JSON.stringify(deal?.price)}`);
  }
  if (typeof deal?.was !== 'number' || !Number.isFinite(deal.was) || deal.was <= 0) {
    problems.push(`${id}: usual price must be a positive number, got ${JSON.stringify(deal?.was)}`);
  }
  if (typeof deal?.price === 'number' && typeof deal?.was === 'number' && deal.price >= deal.was) {
    problems.push(`${id}: sale price ${deal.price} is not below usual price ${deal.was}`);
  }
  if (typeof deal?.checked !== 'string' || Number.isNaN(Date.parse(deal.checked))) {
    problems.push(`${id}: checked timestamp missing or not a valid date, got ${JSON.stringify(deal?.checked)}`);
  }
  if (typeof deal?.url !== 'string' || !deal.url.startsWith('https://')) {
    problems.push(`${id}: url must be an https link, got ${JSON.stringify(deal?.url)}`);
  }
  if (deal?.verdict !== undefined && !VERDICTS.has(deal.verdict)) {
    problems.push(`${id}: unknown verdict ${JSON.stringify(deal.verdict)}`);
  }
}
if (deals.length === 0) problems.push('no deals in app/data.js');
if (CHECKED_AT !== deals[0]?.checked) {
  problems.push(`CHECKED_AT (${CHECKED_AT}) does not match the first deal's checked timestamp (${deals[0]?.checked})`);
}
if (problems.length > 0) {
  throw new Error(`Deal validation failed (${problems.length} problem${problems.length === 1 ? '' : 's'}):\n- ${problems.join('\n- ')}`);
}
console.log(`Validated ${deals.length} deals — all prices, timestamps and fields check out.`);

mkdirSync(out, { recursive: true });
cpSync(join(here, 'app'), join(out, 'app'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// The caps mirror the scorer's gate: at most 4 screenshots, each at most 256 KiB;
// app/ at most 993 files and directories and 16 MiB in all; the dossier text at
// most 160 KiB. An entry past any of these is refused, so the program refuses it
// here first, with the library's own error.
writeFileSync(
  join(out, 'dossier.json'),
  buildDossier(out, { text_max_bytes: 163840, screenshots: { max: 4, max_bytes: 262144 }, app_max_files: 993, app_max_bytes: 16777216 }),
);
