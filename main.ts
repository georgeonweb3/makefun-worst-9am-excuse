// Worst Excuse for Missing the 9AM Standup — make.fun program/v1 entry.
// The brief asks for a single deadpan Slack sentence: believable first,
// funny only on the pause. The shipped line keeps the apology plain and
// lets one mundane detail do the work — a laptop update parked at 99%.
// It runs 118 characters, comfortably inside the sealed 1-280 gate.
//
// Behaviour: validate the line, write it atomically to entry.txt in
// MAKEFUN_OUTPUT_DIR (falling back to /output), then read it back and
// validate again so a bad write can never pass silently. Deterministic,
// no network, no randomness — the same bytes on every run.

import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const EXCUSE =
  "Sorry, missed standup — I was at my desk at 8:55, but my laptop started updates at 8:59 and sat at 99% for 22 minutes.";

const GATE_MIN = 1;
const GATE_MAX = 280;

function assertGate(text: string, stage: string): void {
  if (text.trim().length === 0) {
    throw new Error(`${stage}: entry is only whitespace`);
  }
  if (text.length < GATE_MIN || text.length > GATE_MAX) {
    throw new Error(
      `${stage}: entry is ${text.length} chars, gate allows ${GATE_MIN}-${GATE_MAX}`,
    );
  }
  if (text.includes("\n") || text.includes("\r")) {
    throw new Error(`${stage}: entry must be a single line`);
  }
  // The brief allows exactly one sentence: a single terminal full stop,
  // with no earlier sentence break hiding inside the excuse.
  const stops = [...text].filter((ch) => ch === ".").length;
  if (stops !== 1 || !text.endsWith(".")) {
    throw new Error(`${stage}: entry must be exactly one sentence`);
  }
}

function outputDir(): string {
  const fromEnv = process.env.MAKEFUN_OUTPUT_DIR;
  return fromEnv && fromEnv.length > 0 ? fromEnv : "/output";
}

function emitExcuse(): void {
  assertGate(EXCUSE, "pre-write");
  const dir = outputDir();
  mkdirSync(dir, { recursive: true });
  const target = join(dir, "entry.txt");
  const staging = join(dir, ".entry.txt.partial");
  writeFileSync(staging, EXCUSE, "utf8");
  renameSync(staging, target);
  const landed = readFileSync(target, "utf8");
  if (landed !== EXCUSE) {
    throw new Error("post-write: entry.txt does not match the shipped line");
  }
  assertGate(landed, "post-write");
}

emitExcuse();
