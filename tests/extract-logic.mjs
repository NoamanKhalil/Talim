// Pulls the pure logic functions (chunking, diverse-passage selection, output parsing) straight
// out of app.html at test time, between its "TESTABLE LOGIC START/END" markers, and imports
// that exact source as a module. This is deliberate: app.html has to stay a single,
// self-contained file that works when opened directly (a real ES module import between files
// fails under file:// with a CORS error), so instead of hand-copying this logic into a separate
// file for tests to import - which can silently drift from what app.html actually ships - the
// test suite re-extracts the live source fresh on every run. There is exactly one copy of this
// logic; this just borrows it.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const appHtmlPath = path.resolve(__dirname, '../app.html');

const START_MARKER = '// --- TESTABLE LOGIC START ---';
const END_MARKER = '// --- TESTABLE LOGIC END ---';
const EXPORTS = ['looksLikeNonContent', 'trimToLastCompleteSentence', 'chunkSegments', 'cosineSim', 'selectDiverseAnchors', 'extractJsonObject', 'extractQuestionAnswerLoose', 'getAssistantText', 'looksDegenerate', 'looksLikeAQuestion', 'looksLikeRawArtifact', 'looksLikeExampleLeakage', 'formatDuration', 'estimateRemainingFromProgress', 'createEtaTracker', 'createDownloadEtaTracker', 'classifyGenerationAttempt', 'normalizeWords', 'alignWordsToExpected', 'compareSpokenToExpected'];

export async function loadAppLogic() {
  const html = fs.readFileSync(appHtmlPath, 'utf8');
  const start = html.indexOf(START_MARKER);
  const end = html.indexOf(END_MARKER);
  if (start === -1 || end === -1) {
    throw new Error(`Could not find "${START_MARKER}" / "${END_MARKER}" markers in app.html - did they get renamed or removed?`);
  }
  const source = html.slice(start, end) + `\nexport { ${EXPORTS.join(', ')} };\n`;
  const tmpFile = path.join(os.tmpdir(), `talim-extracted-logic-${process.pid}-${Date.now()}.mjs`);
  fs.writeFileSync(tmpFile, source);
  try {
    return await import(pathToFileURL(tmpFile).href);
  } finally {
    fs.unlinkSync(tmpFile);
  }
}
