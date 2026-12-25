# Talim — Question Bank Prototype

Canonical page: https://trytalim.com/app.html

Turn a PDF or text file into a question bank.

Everything on this page runs locally in the browser tab. The file, the embeddings, and the question generation stay on the machine. The first run downloads two small AI models (cached after that).

## What you can do

- Choose a PDF or TXT file, or drag one onto the page.
- Pick how many questions to generate (3 to 15; default 8).
- Generate a question bank from passages in the file.
- For each question, read it aloud, then speak an answer.
- Reveal the reference answer and the source passage.

## Limits stated in the prototype

- Password-protected PDFs are rejected.
- Scanned or image-only PDF pages are not supported yet.
- A file needs enough readable text (at least about 200 characters) before questions can be built.
- Microphone access is optional. Reveal answer and source still works without it.

## Models

- Embeddings: Xenova/all-MiniLM-L6-v2
- Question writing: onnx-community/Qwen2.5-0.5B-Instruct
- Speech recognition: Xenova/whisper-tiny.en

Version shown in the prototype footer: 0.4.0.

[Back to the Talim homepage](https://trytalim.com/)
