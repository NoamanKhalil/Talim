# Talim — Product Doc

A local-first oral learning prototype. Upload a PDF or text file, Talim builds a question bank from that material, and you answer out loud. Made by Noaman Khalil.

- **Platform:** In-browser prototype (Chrome or Edge recommended)
- **Status:** Prototype version 0.4.0. Pricing not published
- **Live URL:** https://trytalim.com
- **Repositories:** [NoamanKhalil/Talim](https://github.com/NoamanKhalil/Talim)

## Core

- Upload a PDF or TXT file, such as a textbook chapter, lecture notes or a research paper.
- Builds a question bank with questions written from the uploaded material.
- Oral retrieval practice: read the question aloud, record a spoken answer, then reveal the reference answer and the source passage.
- Local-first: the file, embeddings and question generation stay on the machine.
- Homepage direction, not yet in the prototype: feedback that explains a missed answer, and spaced follow-up for questions you struggled with.

## Platform and tech

- Runs in the browser with WebAssembly, and WebGPU for embeddings when available. Models: Xenova/all-MiniLM-L6-v2, onnx-community/Qwen2.5-0.5B-Instruct and Xenova/whisper-tiny.en, downloaded on first run and cached.
- Not supported yet: scanned or image-only PDF pages and password-protected PDFs.

## Agent readiness

- llms.txt, Markdown alternates, robots.txt Content-Signal: search=yes, ai-input=yes, ai-train=no.
- Read-only MCP server card and /mcp/ endpoint with tools get_product, list_pages, get_prototype and get_contact; WebMCP tools in js/webmcp.js.
