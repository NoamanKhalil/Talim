// Run with: node tests/unit.test.mjs
// Tests the pure logic functions extracted live from app.html (see extract-logic.mjs) - never a
// hand-maintained copy, so there is nothing here that can drift from what actually ships.
import { loadAppLogic } from './extract-logic.mjs';
import assert from 'node:assert';

const { looksLikeNonContent, trimToLastCompleteSentence, chunkSegments, cosineSim, selectDiverseAnchors, extractJsonObject, extractQuestionAnswerLoose, getAssistantText, looksDegenerate, looksLikeAQuestion, looksLikeRawArtifact, looksLikeExampleLeakage, formatDuration, estimateRemainingFromProgress, createEtaTracker, createDownloadEtaTracker, classifyGenerationAttempt, normalizeWords, alignWordsToExpected, compareSpokenToExpected } = await loadAppLogic();

let passed = 0, failed = 0;
function test(name, fn) {
  try {
    fn();
    console.log('PASS -', name);
    passed++;
  } catch (e) {
    console.log('FAIL -', name, '->', e.message);
    failed++;
  }
}

// --- looksLikeNonContent ---

test('looksLikeNonContent flags a real obooko-style copyright/license page', () => {
  const text = `Annin Brothers
Evelyn
This is an authorized free edition from www.obooko.com
Although you do not have to pay for this book, the author's intellectual
property rights remain fully protected by international Copyright laws. You are
licensed to use this digital copy strictly for your personal enjoyment only. This
edition must not be hosted or redistributed on other websites without the
author's written permission nor offered for sale in any form. If you paid for this
free edition, or to gain access to it, we suggest you demand a refund and report
the transaction to the author and Obooko.
© Copyright Annin Brothers 2026`;
  assert.strictEqual(looksLikeNonContent(text), true);
});

test('looksLikeNonContent does not flag real narrative content', () => {
  const text = `Evelyn was sitting on the bed, knees to her bosom and hugged by her hands.
Her nightshirt drenched with sweat, she was cold. She hunched up but would
not bundle herself up with her blanket: she needed the cold feeling that swept
her skin, like the air itself.`;
  assert.strictEqual(looksLikeNonContent(text), false);
});

test('looksLikeNonContent does not flag ordinary reference-material text', () => {
  const text = 'The mitochondrion is a double-membrane-bound organelle found in most eukaryotic cells. Its primary role is to generate adenosine triphosphate, or ATP, which the cell uses as chemical energy.';
  assert.strictEqual(looksLikeNonContent(text), false);
});

test('looksLikeNonContent does not flag a single incidental mention of "copyright"', () => {
  const text = 'The chapter discusses how copyright law evolved throughout the twentieth century, covering major statutory changes and landmark court cases that shaped modern intellectual property doctrine.';
  assert.strictEqual(looksLikeNonContent(text), false);
});

test('looksLikeNonContent does not drop a long segment just because a copyright notice appears somewhere in it (the .txt-upload case: no page boundaries, so a short notice glued to the front of a whole book arrives as one long segment - excluding on content match alone would silently discard the entire book)', () => {
  const notice = `This is an authorized free edition from www.obooko.com
Although you do not have to pay for this book, the author's intellectual
property rights remain fully protected by international Copyright laws. You are
licensed to use this digital copy strictly for your personal enjoyment only. This
edition must not be hosted or redistributed on other websites without the
author's written permission nor offered for sale in any form.
© Copyright Annin Brothers 2026`;
  const narrative = 'Evelyn was sitting on the bed, knees to her bosom and hugged by her hands. '.repeat(40);
  assert.strictEqual(looksLikeNonContent(notice + '\n\n' + narrative), false);
});

test('looksLikeNonContent flags a table of contents page (heading match)', () => {
  const text = 'Table of Contents Chapter One The Beginning 1 Chapter Two The Dream 14 Chapter Three The Letter 28 Chapter Four Dream Street 42 Chapter Five Candles 56';
  assert.strictEqual(looksLikeNonContent(text), true);
});

test('looksLikeNonContent flags a table of contents page with real dot leaders', () => {
  const text = 'Chapter One..........................1\nChapter Two..........................14\nChapter Three..........................28\nChapter Four..........................42';
  assert.strictEqual(looksLikeNonContent(text), true);
});

test('looksLikeNonContent does not flag narrative prose that uses ellipses for dramatic pause', () => {
  const text = "She hunched up but would not bundle herself up with her blanket... She thought she had once had that dream as a child... The fleeting shadow of her past had dissipated with time...";
  assert.strictEqual(looksLikeNonContent(text), false);
});

test('looksLikeNonContent flags an index page (heading match plus numeric-heavy lines)', () => {
  const text = 'Index Candles, 8, 56 Dreams, 3, 19, 40 Evelyn, throughout Humphrey Walters, 5, 7, 9, 15 Maurice, 17, 18, 19, 20, 21 Michael, 12, 13, 14, 15';
  assert.strictEqual(looksLikeNonContent(text), true);
});

test('looksLikeNonContent flags an acknowledgments page', () => {
  const text = 'Acknowledgments I would like to thank my editor for her patience and my agent for believing in this book from the very first draft. This novel would not have been possible without the support of my family and friends.';
  assert.strictEqual(looksLikeNonContent(text), true);
});

test('looksLikeNonContent does not flag a character thanking someone in dialogue', () => {
  const text = "'Thanks a lot, dear Uncle, that's some cold comfort,' Evelyn thought. She was grateful for the quiet of the room, at least, even if his words gave her nothing else to hold onto.";
  assert.strictEqual(looksLikeNonContent(text), false);
});

// --- looksLikeAQuestion ---

test('looksLikeAQuestion accepts a real question', () => {
  assert.strictEqual(looksLikeAQuestion('What is the primary function of the mitochondrion?'), true);
});

test('looksLikeAQuestion rejects a reported real-world declarative "question"', () => {
  assert.strictEqual(looksLikeAQuestion("Evelyn remembers the dream very well, but the horror of her dream hasn't affected her anymore."), false);
});

test('looksLikeAQuestion rejects empty/non-string input', () => {
  assert.strictEqual(looksLikeAQuestion(''), false);
  assert.strictEqual(looksLikeAQuestion(undefined), false);
});

// --- looksLikeRawArtifact ---

test('looksLikeRawArtifact flags a reported real case: a nested, garbled second JSON attempt inside the value', () => {
  const question = '{ "$question\\": "What did the letter contain which Evelyn chose not to read?';
  assert.strictEqual(looksLikeRawArtifact(question), true);
});

test('looksLikeRawArtifact flags any literal curly brace', () => {
  assert.strictEqual(looksLikeRawArtifact('What is {x} in this context?'), true);
  assert.strictEqual(looksLikeRawArtifact('The answer is stored in {y}.'), true);
});

test('looksLikeRawArtifact flags a literal backslash', () => {
  assert.strictEqual(looksLikeRawArtifact('The path was written as C:\\Users\\file.'), true);
});

test('looksLikeRawArtifact does not flag ordinary prose with normal punctuation', () => {
  assert.strictEqual(looksLikeRawArtifact("What did Evelyn find in her father's escritoire?"), false);
  assert.strictEqual(looksLikeRawArtifact("She said, 'I don't need anything from you!'"), false);
});

test('looksLikeRawArtifact flags non-string input', () => {
  assert.strictEqual(looksLikeRawArtifact(undefined), true);
});

// --- looksLikeExampleLeakage ---

test('looksLikeExampleLeakage flags reported real cases verbatim', () => {
  assert.strictEqual(looksLikeExampleLeakage('"over five hundred years", a good response is:\nEach...rendered and rendered and rendered and'), true);
  assert.strictEqual(looksLikeExampleLeakage('Here are the examples.\n{"question"-response"}'), true);
});

test('looksLikeExampleLeakage flags the other worked-example nouns', () => {
  assert.strictEqual(looksLikeExampleLeakage('The oak tree produces thousands of acorns.'), true);
});

test('looksLikeExampleLeakage does not flag ordinary content unrelated to the example', () => {
  assert.strictEqual(looksLikeExampleLeakage('What is the primary function of the mitochondrion?'), false);
  assert.strictEqual(looksLikeExampleLeakage('Evelyn found the letter in her father\'s escritoire.'), false);
});

// --- trimToLastCompleteSentence ---

test('trimToLastCompleteSentence trims a real reported case: a page-boundary cut mid-sentence', () => {
  const text = "I get a momentary glimpse of a back with long strands of gray hair down it. It being a back makes it even scarier. The back and the hair suggest an old woman. The back's hidden itself in the darkness—emerged only to hide itself the next moment. The needles are silent—the old woman will next be turning and nearing me. I can feel the air stir. My guess is she's turning. I'm about to see her (I'm all ashiver), she'll see";
  const trimmed = trimToLastCompleteSentence(text);
  assert.strictEqual(trimmed, "I get a momentary glimpse of a back with long strands of gray hair down it. It being a back makes it even scarier. The back and the hair suggest an old woman. The back's hidden itself in the darkness—emerged only to hide itself the next moment. The needles are silent—the old woman will next be turning and nearing me. I can feel the air stir. My guess is she's turning.");
  assert.ok(!trimmed.includes("she'll see"), 'the unfinished trailing fragment should be gone');
});

test('trimToLastCompleteSentence leaves an already-complete chunk unchanged', () => {
  const text = 'The mitochondrion is the powerhouse of the cell. It produces ATP.';
  assert.strictEqual(trimToLastCompleteSentence(text), text);
});

test('trimToLastCompleteSentence leaves text with no sentence boundary at all unchanged (better an incomplete chunk than an empty one)', () => {
  const text = 'a fragment with no terminal punctuation at all';
  assert.strictEqual(trimToLastCompleteSentence(text), text);
});

test('trimToLastCompleteSentence accepts a sentence ending in a closing quote or parenthesis after the punctuation', () => {
  assert.strictEqual(trimToLastCompleteSentence('She said, "I am fine."'), 'She said, "I am fine."');
  assert.strictEqual(trimToLastCompleteSentence('(It was raining.)'), '(It was raining.)');
});

test('chunkSegments applies the sentence-boundary trim before the MIN_CHUNK_LEN filter, using a real reported page-cut passage', () => {
  const cutPassage = "I get a momentary glimpse of a back with long strands of gray hair down it. It being a back makes it even scarier. The back and the hair suggest an old woman. The back's hidden itself in the darkness—emerged only to hide itself the next moment. The needles are silent—the old woman will next be turning and nearing me. I can feel the air stir. My guess is she's turning. I'm about to see her (I'm all ashiver), she'll see";
  const chunks = chunkSegments([{ page: 19, text: cutPassage }]);
  assert.strictEqual(chunks.length, 1);
  assert.ok(chunks[0].text.endsWith('turning.'), `expected the chunk to end at the last complete sentence, got: "${chunks[0].text}"`);
});

// --- chunkSegments ---

test('chunkSegments splits long text into bounded chunks and tags page numbers', () => {
  const longSentence = 'This is a reasonably long sentence about mitochondria and cellular respiration. ';
  const bigText = longSentence.repeat(20);
  const chunks = chunkSegments([{ page: 3, text: bigText }]);
  assert.ok(chunks.length >= 2, `expected multiple chunks, got ${chunks.length}`);
  for (const c of chunks) {
    assert.strictEqual(c.page, 3);
    assert.ok(c.text.length <= 950, `chunk too long: ${c.text.length}`);
  }
});

test('chunkSegments drops chunks shorter than MIN_CHUNK_LEN (noise like page numbers/headers)', () => {
  const chunks = chunkSegments([{ page: 1, text: 'Page 4' }, { page: 2, text: 'x'.repeat(200) }]);
  assert.strictEqual(chunks.length, 1);
  assert.strictEqual(chunks[0].page, 2);
});

test('chunkSegments handles a txt file with page=null', () => {
  const chunks = chunkSegments([{ page: null, text: 'y'.repeat(300) }]);
  assert.strictEqual(chunks.length, 1);
  assert.strictEqual(chunks[0].page, null);
});

test('chunkSegments handles empty/whitespace-only input without throwing', () => {
  const chunks = chunkSegments([{ page: 1, text: '   \n\n  ' }, { page: 2, text: '' }]);
  assert.strictEqual(chunks.length, 0);
});

test('chunkSegments never crosses a page boundary', () => {
  const chunks = chunkSegments([
    { page: 1, text: 'a'.repeat(400) + '. ' },
    { page: 2, text: 'b'.repeat(400) + '. ' },
  ]);
  const pages = new Set(chunks.map((c) => c.page));
  assert.deepStrictEqual([...pages].sort(), [1, 2]);
  for (const c of chunks) {
    assert.ok(!(c.text.includes('a') && c.text.includes('b')), 'chunk mixed content across pages');
  }
});

// --- cosineSim ---

test('cosineSim of identical vectors is ~1', () => {
  const v = [0.1, 0.5, -0.3, 0.8];
  assert.ok(Math.abs(cosineSim(v, v) - 1) < 1e-6);
});

test('cosineSim of orthogonal vectors is ~0', () => {
  assert.ok(Math.abs(cosineSim([1, 0], [0, 1])) < 1e-6);
});

test('cosineSim of opposite vectors is ~-1', () => {
  assert.ok(Math.abs(cosineSim([1, 2, 3], [-1, -2, -3]) + 1) < 1e-6);
});

// --- selectDiverseAnchors ---

test('selectDiverseAnchors returns k sorted, unique indices when k < n', () => {
  const cluster = (base, n) => Array.from({ length: n }, () => base.map((x) => x + (Math.random() - 0.5) * 0.01));
  const embeddings = [
    ...cluster([1, 0, 0], 5),
    ...cluster([0, 1, 0], 5),
    ...cluster([0, 0, 1], 5),
  ];
  const anchors = selectDiverseAnchors(embeddings, 3);
  assert.strictEqual(anchors.length, 3);
  assert.strictEqual(new Set(anchors).size, 3, 'anchors must be unique');
  assert.deepStrictEqual(anchors, [...anchors].sort((a, b) => a - b), 'anchors must be sorted');
  const clustersHit = new Set(anchors.map((i) => Math.floor(i / 5)));
  assert.strictEqual(clustersHit.size, 3, `expected coverage of all 3 clusters, got clusters ${[...clustersHit]}`);
});

test('selectDiverseAnchors caps k at n without throwing', () => {
  const embeddings = [[1, 0], [0, 1], [0.5, 0.5]];
  const anchors = selectDiverseAnchors(embeddings, 10);
  assert.strictEqual(anchors.length, 3);
});

test('selectDiverseAnchors handles k=0', () => {
  assert.deepStrictEqual(selectDiverseAnchors([[1, 0], [0, 1]], 0), []);
});

// --- extractJsonObject ---

test('extractJsonObject parses a clean JSON response', () => {
  const out = extractJsonObject('{"question": "What is X?", "answer": "X is Y."}');
  assert.deepStrictEqual(out, { question: 'What is X?', answer: 'X is Y.' });
});

test('extractJsonObject extracts JSON embedded in chatty model preamble text', () => {
  const out = extractJsonObject('Sure! Here is the question:\n{"question": "Why?", "answer": "Because."} Hope that helps!');
  assert.deepStrictEqual(out, { question: 'Why?', answer: 'Because.' });
});

test('extractJsonObject handles nested braces correctly (depth tracking)', () => {
  const out = extractJsonObject('{"question": "What is {x}?", "answer": "It is {y: 1}."}');
  assert.deepStrictEqual(out, { question: 'What is {x}?', answer: 'It is {y: 1}.' });
});

test('extractJsonObject returns null for text with no JSON object at all', () => {
  assert.strictEqual(extractJsonObject('I cannot answer that.'), null);
});

test('extractJsonObject returns null for malformed/truncated JSON (model cut off mid-generation)', () => {
  assert.strictEqual(extractJsonObject('{"question": "What is X?", "answer": "X is'), null);
});

test('extractJsonObject returns null for a reported degenerate-repetition transcript (not valid JSON at all)', () => {
  const garbage = '{ {"":[{""},{"."":[{".]","open question":[{"[]."closed question":[{"open question":[{"close question"][]."closed question"][]."closed question"][]."closed question [';
  assert.strictEqual(extractJsonObject(garbage), null);
});

// --- extractQuestionAnswerLoose ---

test('extractQuestionAnswerLoose recovers a reported real case: unquoted values, no separating comma', () => {
  const raw = '{\n"question": How did Evelyn react when she heard t Michael\'s plan?\n"answer": She turned away\n}';
  assert.deepStrictEqual(extractQuestionAnswerLoose(raw), {
    question: "How did Evelyn react when she heard t Michael's plan?",
    answer: 'She turned away',
  });
});

test('extractQuestionAnswerLoose still works when values are properly quoted with a comma', () => {
  const raw = '{"question": "What is X?", "answer": "X is Y."}';
  assert.deepStrictEqual(extractQuestionAnswerLoose(raw), { question: 'What is X?', answer: 'X is Y.' });
});

test('extractQuestionAnswerLoose returns null when the output has no question/answer labels at all (word-salad garbage)', () => {
  const garbage = 'TheyassistedateanshareofthepassagewithinterfereEDTHESOLUTIONSAREQUIREDFORDESKAUTHORIZEDANSEREDBY';
  assert.strictEqual(extractQuestionAnswerLoose(garbage), null);
});

test('extractQuestionAnswerLoose returns null when only one of the two labels is present', () => {
  assert.strictEqual(extractQuestionAnswerLoose('"question": What is X?'), null);
});

// --- getAssistantText ---

test('getAssistantText handles string generated_text shape', () => {
  const out = getAssistantText([{ generated_text: 'hello world' }]);
  assert.strictEqual(out, 'hello world');
});

test('getAssistantText handles chat-array generated_text shape (appended assistant turn)', () => {
  const out = getAssistantText([{
    generated_text: [
      { role: 'system', content: 'sys' },
      { role: 'user', content: 'usr' },
      { role: 'assistant', content: 'the answer' },
    ],
  }]);
  assert.strictEqual(out, 'the answer');
});

// --- looksDegenerate ---

test('looksDegenerate flags a reported repetition pattern', () => {
  const garbage = '"closed question"][]."closed question"][]."closed question"][]."closed question"][]."closed question"][]."closed question"][]."closed question"][]."closed question [';
  assert.strictEqual(looksDegenerate(garbage), true);
});

test('looksDegenerate flags a simple repeated short phrase', () => {
  assert.strictEqual(looksDegenerate('the cell the cell the cell the cell the cell the cell'), true);
});

test('looksDegenerate does not flag a normal, non-repetitive question', () => {
  assert.strictEqual(looksDegenerate('What is the primary function of the mitochondrion in a eukaryotic cell?'), false);
});

test('looksDegenerate does not flag a normal answer with some natural repeated words', () => {
  assert.strictEqual(looksDegenerate('The mitochondrion produces ATP. The mitochondrion has its own DNA, separate from the nucleus.'), false);
});

test('looksDegenerate flags empty or near-empty text', () => {
  assert.strictEqual(looksDegenerate(''), true);
  assert.strictEqual(looksDegenerate('ok'), true);
});

// --- formatDuration ---

test('formatDuration renders sub-minute durations as seconds', () => {
  assert.strictEqual(formatDuration(8000), '~8s');
  assert.strictEqual(formatDuration(59000), '~59s');
});

test('formatDuration renders minute-plus durations as minutes and seconds', () => {
  assert.strictEqual(formatDuration(90000), '~1m 30s');
  assert.strictEqual(formatDuration(120000), '~2m');
});

test('formatDuration handles sub-second and invalid input gracefully', () => {
  assert.strictEqual(formatDuration(400), 'a moment');
  assert.strictEqual(formatDuration(-5), '');
  assert.strictEqual(formatDuration(NaN), '');
  assert.strictEqual(formatDuration(Infinity), '');
});

// --- estimateRemainingFromProgress ---

test('estimateRemainingFromProgress projects remaining time from elapsed time and percent complete', () => {
  // 10s elapsed at 50% complete -> another 10s projected
  assert.strictEqual(estimateRemainingFromProgress(10000, 50), '~10s');
});

test('estimateRemainingFromProgress withholds an estimate below the 3% noise floor', () => {
  assert.strictEqual(estimateRemainingFromProgress(500, 1), '');
  assert.strictEqual(estimateRemainingFromProgress(500, 0), '');
});

// --- createEtaTracker ---

test('createEtaTracker gives no estimate before any step has completed', () => {
  const tracker = createEtaTracker();
  assert.strictEqual(tracker.estimate(5), '');
});

test('createEtaTracker projects remaining time from the average of completed steps', () => {
  const tracker = createEtaTracker();
  tracker.record(2000);
  tracker.record(4000);
  // average 3000ms/step * 3 remaining steps = 9000ms
  assert.strictEqual(tracker.estimate(3), '~9s');
});

test('createEtaTracker gives no estimate when there are no remaining steps', () => {
  const tracker = createEtaTracker();
  tracker.record(1000);
  assert.strictEqual(tracker.estimate(0), '');
});

// --- createDownloadEtaTracker ---

test('createDownloadEtaTracker ignores non-progress events', () => {
  const tracker = createDownloadEtaTracker();
  assert.strictEqual(tracker({ status: 'ready', file: 'model.onnx', progress: 100 }), '');
});

test('createDownloadEtaTracker gives a freshly-started file its own timer instead of inheriting an earlier file\'s elapsed time (the reported bug: progress visibly went 100% -> 37% because a second file\'s progress was measured against the first file\'s start time)', async () => {
  const tracker = createDownloadEtaTracker();
  tracker({ status: 'progress', file: 'model.onnx', progress: 50 });
  await new Promise((r) => setTimeout(r, 60));
  tracker({ status: 'progress', file: 'model.onnx', progress: 100 });
  // tokenizer.json has never been seen before - even though ~60ms has passed since model.onnx
  // started, tokenizer.json's own timer should start now (elapsed ~0ms), not inherit that 60ms.
  // At 50% progress with near-zero elapsed time, the projected remaining time is near-zero too -
  // "a moment", never a multi-second estimate (which is what a shared/inherited timer would give).
  const etaForNewFile = tracker({ status: 'progress', file: 'tokenizer.json', progress: 50 });
  assert.strictEqual(etaForNewFile, 'a moment');
});

test('createDownloadEtaTracker keeps accumulating elapsed time for the same file across calls', async () => {
  const tracker = createDownloadEtaTracker();
  tracker({ status: 'progress', file: 'model.onnx', progress: 10 });
  await new Promise((r) => setTimeout(r, 30));
  const eta = tracker({ status: 'progress', file: 'model.onnx', progress: 20 });
  // ~30ms elapsed at 20% -> total estimate ~150ms, ~120ms remaining - i.e. "a moment", not empty
  assert.strictEqual(eta, 'a moment');
});

// --- classifyGenerationAttempt ---
// One test per real failure shape hit and reported over the course of this session - this is the
// function that both decides accept/reject AND produces the reason shown on a fallback card, so
// each of these also pins down the exact wording a user would see for that failure.

test('classifyGenerationAttempt accepts a clean, well-formed response', () => {
  const result = classifyGenerationAttempt('{"question": "What is the powerhouse of the cell?", "answer": "The mitochondrion."}');
  assert.deepStrictEqual(result, { ok: true, question: 'What is the powerhouse of the cell?', answer: 'The mitochondrion.' });
});

test('classifyGenerationAttempt rejects a repetition-loop transcript as unparsable JSON', () => {
  const garbage = '{ {"":[{""},{"."":[{".]","open question":[{"[]."closed question":[{"open question":[{"close question"][]."closed question [';
  const result = classifyGenerationAttempt(garbage);
  assert.strictEqual(result.ok, false);
  assert.match(result.reason, /valid JSON/);
});

test('classifyGenerationAttempt recovers a real unquoted-value/missing-comma case via the loose parser, then accepts it', () => {
  const raw = '{\n"question": How did Evelyn react when she heard t Michael\'s plan?\n"answer": She turned away\n}';
  const result = classifyGenerationAttempt(raw);
  assert.deepStrictEqual(result, {
    ok: true,
    question: "How did Evelyn react when she heard t Michael's plan?",
    answer: 'She turned away',
  });
});

test('classifyGenerationAttempt rejects a declarative non-question as not phrased as a question', () => {
  const raw = '{"question": "Evelyn remembers the dream very well, but the horror of her dream hasn\'t affected her anymore.", "answer": "The fear of the dream has not been present."}';
  const result = classifyGenerationAttempt(raw);
  assert.strictEqual(result.ok, false);
  assert.match(result.reason, /phrased as a question/);
});

test('classifyGenerationAttempt rejects an answer that repeats itself in a loop even when the question is fine', () => {
  const raw = '{"question": "What did Evelyn ask Kathleen?", "answer": "the the the the the the the the the the"}';
  const result = classifyGenerationAttempt(raw);
  assert.strictEqual(result.ok, false);
  assert.match(result.reason, /repeated itself in a loop/);
});

test('classifyGenerationAttempt rejects a real reported case: a garbled second JSON attempt nested inside the question value (not strict JSON - recovered by the loose parser, whose captured value still carries the debris)', () => {
  const raw = '"question": { "$question\\": "What did the letter contain which Evelyn chose not to read?"\n"answer": "At the end of the letter"\n}';
  const result = classifyGenerationAttempt(raw);
  assert.strictEqual(result.ok, false);
  assert.match(result.reason, /raw formatting debris/);
});

test('classifyGenerationAttempt rejects word-salad output with no recognizable structure at all', () => {
  const garbage = 'Theyassistedateanshareofthepassagewithinterfere EDTHESOLUTIONSAREQUIREDFORDESKAUTHORIZEDANSEREDBY';
  const result = classifyGenerationAttempt(garbage);
  assert.strictEqual(result.ok, false);
  assert.match(result.reason, /valid JSON/);
});

test('classifyGenerationAttempt rejects a real reported case: the model echoing the prompt\'s worked example instead of answering', () => {
  const raw = '{"question": "How long can an oak tree live?", "answer": "over five hundred years, rendered and rendered and"}';
  const result = classifyGenerationAttempt(raw);
  assert.strictEqual(result.ok, false);
  assert.match(result.reason, /echoed the prompt's worked example/);
});

// --- normalizeWords ---

test('normalizeWords lowercases, strips punctuation, and splits on whitespace', () => {
  assert.deepStrictEqual(normalizeWords("What did Evelyn's uncle write, exactly?"), ['what', 'did', "evelyn's", 'uncle', 'write', 'exactly']);
});

test('normalizeWords collapses multiple spaces and trims', () => {
  assert.deepStrictEqual(normalizeWords('  What   is   this  '), ['what', 'is', 'this']);
});

// --- alignWordsToExpected ---

test('alignWordsToExpected marks every word matched for an identical sequence', () => {
  const { matchedCount, tags } = alignWordsToExpected(['what', 'is', 'this'], ['what', 'is', 'this']);
  assert.strictEqual(matchedCount, 3);
  assert.deepStrictEqual(tags, ['match', 'match', 'match']);
});

test('alignWordsToExpected does not penalize extra/filler words spoken in between', () => {
  const { matchedCount, tags } = alignWordsToExpected(['what', 'is', 'this'], ['um', 'what', 'is', 'uh', 'this']);
  assert.strictEqual(matchedCount, 3);
  assert.deepStrictEqual(tags, ['match', 'match', 'match']);
});

test('alignWordsToExpected marks a skipped word as missing without breaking alignment of the rest', () => {
  const { matchedCount, tags } = alignWordsToExpected(['what', 'is', 'the', 'answer'], ['what', 'is', 'answer']);
  assert.strictEqual(matchedCount, 3);
  assert.deepStrictEqual(tags, ['match', 'match', 'missing', 'match']);
});

// --- compareSpokenToExpected ---

test('compareSpokenToExpected passes a word-for-word correct reading', () => {
  const result = compareSpokenToExpected('What is the powerhouse of the cell?', 'What is the powerhouse of the cell?');
  assert.strictEqual(result.ratio, 1);
  assert.strictEqual(result.passed, true);
});

test('compareSpokenToExpected tolerates one misheard/dropped word out of several (STT noise)', () => {
  // 6 of 7 words correct = ~0.857, above the 0.8 threshold
  const result = compareSpokenToExpected('What is the powerhouse of the cell', 'What is the of the cell');
  assert.ok(result.ratio > 0.8, `expected ratio above 0.8, got ${result.ratio}`);
  assert.strictEqual(result.passed, true);
});

test('compareSpokenToExpected fails a reading that shares only a few words with the question', () => {
  const result = compareSpokenToExpected('What is the powerhouse of the cell?', 'I have no idea what this says');
  assert.strictEqual(result.passed, false);
});

test('compareSpokenToExpected is case- and punctuation-insensitive', () => {
  const result = compareSpokenToExpected('What is the powerhouse of the cell?', 'what is the powerhouse of the cell');
  assert.strictEqual(result.ratio, 1);
});

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
