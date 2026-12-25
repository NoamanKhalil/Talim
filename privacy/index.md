# Talim Privacy

Canonical page: https://trytalim.com/privacy/

This page describes what the Talim website and the in-browser prototype actually do. It does not invent a company privacy program that the repository does not contain.

## The website

trytalim.com is a static site plus a read-only MCP endpoint that returns public facts already printed on these pages. The contact form opens the visitor's email app. It does not post the message to a Talim server.

## The prototype

On https://trytalim.com/app.html, the uploaded PDF or TXT file is read in the browser tab. The page states that the file, the embeddings, and the question generation never leave the machine. The first run downloads models from the jsDelivr CDN: Transformers.js, PDF.js, and the named model files. Those downloads are cached by the browser after that.

## Microphone

Spoken practice asks the browser for microphone access. If the visitor declines, they can still reveal the reference answer and source passage. Recorded audio is transcribed in the browser with the Whisper tiny English model.

## Accounts and analytics

The repository does not include an account system, a Talim analytics script, or a server that stores uploaded study files.

## Questions

Privacy questions can go to hi@noamankhalil.com or https://trytalim.com/contact/.
