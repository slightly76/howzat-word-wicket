import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const root = fileURLToPath(new URL('../', import.meta.url));
const source = dirname(require.resolve('wordlist-english/package.json'));
const tiers = [10, 20, 35, 40, 50, 55, 60, 70];
const dialects = ['english', 'british', 'american', 'australian', 'canadian'];
const readJson = path => JSON.parse(readFileSync(path, 'utf8'));
const accepted = new Set();
for (const dialect of dialects) {
  for (const tier of tiers) {
    for (const word of readJson(join(source, `${dialect}-words-${tier}.json`))) {
      // Filter before uppercasing: exclude capitalised-only entries, spaces,
      // hyphens, apostrophes, accented strings and other non-ASCII forms.
      if (/^[a-z]{4,6}$/.test(word)) accepted.add(word.toUpperCase());
    }
  }
}
const solutions = readJson(join(root, 'src/data/solutions.json'));
const extras = readJson(join(root, 'scripts/accepted-extras.json'));
for (const word of [...solutions, ...extras]) {
  if (!/^[A-Z]{4,6}$/.test(word)) throw new Error(`Invalid curated entry: ${word}`);
  accepted.add(word);
}
const output = [...accepted].sort();
writeFileSync(join(root, 'src/data/accepted-guesses.json'), JSON.stringify(output) + '\n');
mkdirSync(join(root, 'public'), { recursive: true });
const notice = 'Howzat: Word Wicket dictionary notices\n\nDerived and modified from SCOWL (https://wordlist.aspell.net/) via wordlist-english 1.2.1 (https://github.com/jacksonrayhamilton/wordlist-english).\nModifications: selection of English dialects and tiers 10–70, four-to-six-letter lowercase ASCII filtering, uppercase normalisation, deduplication, and a separately curated answer list.\n\n';
writeFileSync(join(root, 'public/dictionary-notices.txt'), notice + readFileSync(join(source, 'Copyright'), 'utf8'));
console.log(`${output.length} accepted guesses; ${solutions.length} solutions.`);
