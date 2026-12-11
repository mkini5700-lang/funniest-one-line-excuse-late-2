import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// The line is built from its two beats, each a named constant, so the
// composition is visible and checkable instead of one opaque string —
// one excuse for being late:
// - invite: the calendar invite moved itself to 3 p.m.;
// - confident: the human did not want to argue with something that
//   confident.
// The joke is the surrender: nobody oversleeps or gets stuck in
// traffic here — the calendar, an inanimate scheduling object, simply
// relocated the meeting and did it with such confidence that arguing
// felt pointless. Dry, specific, and honest: the excuse is a person,
// awake and ready, outranked by their own calendar. The punchline
// lands on the final words, the setup never hints at it, and nothing
// is padded or explained. A different culprit, angle, and punchline
// from the alarm entry submitted earlier for another bounty.
const INVITE_BEAT = "My calendar invite moved itself to 3 p.m.,";
const CONFIDENT_BEAT =
  "and I didn't want to argue with something that confident.";

// The beats in order, as one array: the composition is a single join,
// so no beat can be dropped, duplicated, or reordered by accident.
// The joiner is a named constant, and every beat must arrive without
// leading or trailing space, so the single space between beats is the
// only whitespace the join adds.
const SPACE = " ";
const BEATS: readonly string[] = [INVITE_BEAT, CONFIDENT_BEAT];

function buildLine(): string {
  for (const beat of BEATS) {
    if (beat !== beat.trim()) {
      fail("a beat carries leading or trailing space");
    }
  }
  return BEATS.join(SPACE);
}

// Entry gate: /output/entry.txt must be UTF-8 text of 1 to 200
// characters, not only white space. This line is exactly 100 chars
// and 18 words, so the gate is pinned to the line, not just the range:
// a changed beat would move the count and fail here.
const MIN_CHARS = 1;
const MAX_CHARS = 200;
const EXPECTED_CHARS = 100;
const EXPECTED_WORDS = 18;

const LINE = buildLine();

function fail(message: string): never {
  console.error(`error: ${message}`);
  process.exit(1);
}

function outputDir(): string {
  return process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
}

function validate(line: string): void {
  if (line.length < MIN_CHARS || line.length > MAX_CHARS) {
    fail(`entry is ${line.length} chars, gate is ${MIN_CHARS}-${MAX_CHARS}`);
  }
  if (line.length !== EXPECTED_CHARS) {
    fail(`entry is ${line.length} chars, expected exactly ${EXPECTED_CHARS}`);
  }
  if (line.split(" ").length !== EXPECTED_WORDS) {
    fail(`entry is not ${EXPECTED_WORDS} words`);
  }
  if (!line.startsWith("My calendar invite")) {
    fail("entry must open on the calendar invite");
  }
  // The time anchor "3 p.m.," appears exactly once: it is the only
  // comma in the line and the only time in it, so a beat that lost
  // its time or gained a second one fails here.
  if (line.split("3 p.m.,").length - 1 !== 1) {
    fail("entry must hold the time anchor 3 p.m. exactly once");
  }
  if (line.includes("\n") || line.includes("\r")) {
    fail("entry must be a single line");
  }
  if (line.trim().length === 0) {
    fail("entry must not be blank");
  }
  // The two beats must compose exactly: the line is nothing more
  // and nothing less than the beats joined with a single space, in
  // order, each appearing exactly once. A startsWith check would let
  // trailing junk or a duplicated beat slip through the length gate.
  if (line !== buildLine()) {
    fail("entry is not exactly the composed beats");
  }
  // Every beat appears exactly once, in array order, back to back:
  // walk the line beat by beat so a reordered or repeated beat fails.
  let cursor = 0;
  for (const beat of BEATS) {
    if (!line.startsWith(beat, cursor)) {
      fail("entry beats are out of order");
    }
    cursor += beat.length + 1;
    if (line.indexOf(beat, cursor) !== -1) {
      fail("entry repeats a beat");
    }
  }
  // Exactly one comma in the whole line, inside the invite beat
  // ("3 p.m.,"). A missing or extra comma would mean a beat was
  // altered.
  if (line.split(",").length - 1 !== 1) {
    fail("entry must contain exactly one comma");
  }
  if (!line.endsWith(".")) {
    fail("entry must end with a period");
  }
  if (line.includes("  ")) {
    fail("entry contains a double space");
  }
  if (!line.includes("calendar")) {
    fail("entry must hold the concrete anchor: the calendar invite");
  }
  if (!line.includes("confident")) {
    fail("entry must hold the concrete anchor: something that confident");
  }
}

function main(): void {
  validate(LINE);
  const dir = outputDir();
  mkdirSync(dir, { recursive: true });
  const target = join(dir, "entry.txt");
  writeFileSync(target, LINE, "utf8");
  const written = readFileSync(target, "utf8");
  if (written !== LINE) {
    fail("read-back mismatch: entry.txt does not hold the line");
  }
  console.log(`wrote ${LINE.length} chars to ${target}`);
}

main();
