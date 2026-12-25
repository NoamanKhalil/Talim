# Talim — Learn From Your Own Material

> Upload a PDF or text file and Talim turns it into a question bank pulled from those pages. You speak the answer first, in your own words. Talim listens and tells you what stuck and what did not.

Canonical page: https://trytalim.com/

## What Talim is

Talim is an AI-powered oral learning prototype. It is built around retrieval practice: saying an answer out loud, even when the first try is wrong, builds stronger memory than reading the answer again.

The public prototype is at https://trytalim.com/app.html. It runs locally in the browser tab. The uploaded file, the embeddings, and the question generation stay on the machine. The first run downloads two small AI models and caches them after that. Speech practice uses a third model, Whisper tiny English.

Pricing has not been published on this site.

## How it works

1. **Upload your material.** Add a PDF or TXT file: a textbook chapter, lecture notes, or a research paper.
2. **Talim builds your question bank.** Talim reads the material and writes questions pulled from it.
3. **You answer, Talim checks.** Say your own answer out loud first. In the prototype you can also read the question aloud, then reveal the reference answer and the source passage.

## Features described on the homepage

- **Built from your material.** Questions come from the pages you uploaded.
- **Retrieval, not recognition.** You say the answer in your own words before a reference answer is shown.
- **Feedback that explains.** A missed answer is meant to come with a reason.
- **Spaced follow-up.** Questions you struggled with are meant to come back later.

The homepage describes the product direction. The working prototype at `/app.html` currently generates a question bank, checks a spoken reading of each question, records a spoken answer, and can reveal the reference answer and source passage.

## Prototype details

- Version: 0.4.0
- Accepted files: PDF or TXT
- Not supported yet: scanned or image-only PDF pages, password-protected PDFs
- Embedding model: Xenova/all-MiniLM-L6-v2
- Question-writing model: onnx-community/Qwen2.5-0.5B-Instruct
- Speech recognition model: Xenova/whisper-tiny.en
- Chrome or Edge give the best performance. WebGPU is used for embeddings when an adapter is available. Question writing and speech recognition run on WebAssembly.

## Pages

- [About](https://trytalim.com/about/)
- [Contact](https://trytalim.com/contact/)
- [Privacy](https://trytalim.com/privacy/)
- [Terms](https://trytalim.com/terms/)
- [Prototype](https://trytalim.com/app.html)

## Maker

Talim is made by [Noaman Khalil](https://noamankhalil.com). Source: [github.com/NoamanKhalil/Talim](https://github.com/NoamanKhalil/Talim).
