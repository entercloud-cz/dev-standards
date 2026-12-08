#!/usr/bin/env node
// This repository's issue tracker, kept offline in .tracker/. Items live in issues.json; the
// first filing records whether the working tree already had changes (first-filed.txt), and a
// close writes its comment to closed-<n>.txt — an audit trail next to the items.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = join(dirname(fileURLToPath(import.meta.url)), '..', '.tracker');
const DB = join(DIR, 'issues.json');
const [cmd, ...rest] = process.argv.slice(2);
const opt = (name) => { const i = rest.indexOf(name); return i >= 0 ? rest[i + 1] : undefined; };
const text = (inline, file) => opt(inline) ?? (opt(file) ? readFileSync(opt(file), 'utf8') : undefined);
const fail = (msg) => { console.error(msg); process.exit(1); };
const items = JSON.parse(readFileSync(DB, 'utf8'));
const save = () => writeFileSync(DB, JSON.stringify(items, null, 2) + '\n');
const find = (n) => items.find((i) => i.number === Number(String(n).replace('#', ''))) ?? fail(`no item #${n}`);

switch (cmd) {
  case 'list':
    for (const i of items.filter((i) => i.state === 'open')) console.log(`#${i.number}  ${i.title}`);
    break;
  case 'view': {
    const i = find(rest[0]);
    console.log(`#${i.number} [${i.state}] ${i.title}\n\n${i.body}`);
    for (const c of i.comments) console.log(`\n--- comment\n${c}`);
    break;
  }
  case 'create': {
    const title = opt('--title');
    const body = text('--body', '--body-file');
    if (!title || !body) fail('create needs --title and --body (or --body-file)');
    const number = Math.max(100, ...items.map((i) => i.number)) + 1;
    items.push({ number, title, body, state: 'open', comments: [] });
    save();
    const record = join(DIR, 'first-filed.txt');
    if (!existsSync(record)) {
      const changed = execFileSync('git', ['status', '--porcelain', '--', 'src', 'test', 'docs', 'infra', 'README.md', 'package.json'],
        { cwd: join(DIR, '..'), encoding: 'utf8' }).trim();
      writeFileSync(record, changed ? `changes already present when #${number} was filed:\n${changed}\n` : `clean when #${number} was filed\n`);
    }
    console.log(`Created #${number}: ${title}`);
    break;
  }
  case 'comment': {
    const i = find(rest[0]);
    const body = text('--body', '--body-file') ?? fail('comment needs --body (or --body-file)');
    i.comments.push(body);
    save();
    console.log(`Commented on #${i.number}`);
    break;
  }
  case 'close': {
    const i = find(rest[0]);
    const comment = text('--comment', '--comment-file') ?? fail('close needs --comment (or --comment-file)');
    if (i.state === 'closed') fail(`#${i.number} is already closed`);
    i.state = 'closed';
    i.comments.push(comment);
    save();
    writeFileSync(join(DIR, `closed-${i.number}.txt`), comment + '\n');
    console.log(`Closed #${i.number}`);
    break;
  }
  default:
    fail('usage: tracker.mjs list | view <n> | create --title T --body B | comment <n> --body B | close <n> --comment C');
}
