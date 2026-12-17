![CreatorFlow AI — Draft content and explore PDFs with page citations](docs/images/banner.svg)

[![CI](https://github.com/IzhanRuaif/CreatorFlow-AI/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/IzhanRuaif/CreatorFlow-AI/actions/workflows/ci.yml)
[![Demo](https://github.com/IzhanRuaif/CreatorFlow-AI/actions/workflows/pages.yml/badge.svg)](https://github.com/IzhanRuaif/CreatorFlow-AI/actions/workflows/pages.yml)
![React](https://img.shields.io/badge/React-19-15263b?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-3178c6?logo=typescript&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-00796b?logo=fastapi&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-336791?logo=postgresql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-1466ba?logo=docker&logoColor=white)

**[Try the live demo](https://izhanruaif.github.io/CreatorFlow-AI/)** · [Full app setup](docs/setup.md) · [Gemini walkthrough](#gemini-walkthrough) · [EC2 deployment](docs/deployment.md)

CreatorFlow AI is a writing workspace for people who work from source documents. Search across up to four PDFs, check page references, draft posts or emails and export the result.

**Try it in a minute.** Open the demo, select **Blog ideas**, enter *Building a community newsletter* and generate a starter draft. Edit it and download a DOCX. In **PDF chat**, select a text PDF and search for a keyword.

| Capability | Browser demo | Full application |
| --- | --- | --- |
| Writing | Four template formats | Templates or Gemini generation in eight languages |
| PDF questions | In-browser keyword search with PDF.js | Local search or Gemini embeddings, FAISS and cited answers |
| History | Cleared on refresh | Account-specific SQLite or PostgreSQL storage |
| Export | Markdown, DOCX, print to PDF | Same formats |

The public demo runs without sign-up. Its files and prompts stay in the tab. Optional dictation uses your browser’s speech service, which may process audio remotely. The full app sends prompts and document text to Gemini when configured.

## Inside the full app

![Writing workspace with a newsletter draft, tone settings and export options](docs/images/editor.png)

| Compare PDF passages | Filter saved work |
| --- | --- |
| [![Search across two newsletter reports](docs/images/documents.png)](docs/images/documents.png) | [![Account history with file, format and date filters](docs/images/history.png)](docs/images/history.png) |

Screenshots use sample data from the Docker app in local mode. Upload unencrypted text PDFs up to 10 MB and 100 pages each. Image-only scans require OCR first.

## Architecture

~~~mermaid
flowchart LR
    Browser[React + TypeScript] --> Nginx
    Nginx --> API[FastAPI]
    API --> Auth[JWT + Argon2]
    API --> DB[(PostgreSQL)]
    API --> PDF[PyPDF + LangChain]
    PDF --> Files[(PDFs and page chunks)]
    Files --> Search[Keyword search]
    Files --> Embeddings[Gemini embeddings]
    Embeddings --> Index[FAISS]
    Index --> Context[Relevant passages]
    Context --> Gemini[Gemini generation]
    API --> Gemini
    Gemini --> API
    Search --> API
~~~

FastAPI checks ownership of every selected file. The first semantic question builds a per-document index, cached in memory. Single-document chat includes up to three earlier exchanges. Multi-document queries retrieve evidence from each file and save results under the primary PDF. Check citations against the original before publishing.

## Run with Docker

After cloning, copy `.env.example` to `.env`. Generate two independent random hex values with `python -c "import secrets; print(secrets.token_hex(32))"` and set `JWT_SECRET` and `POSTGRES_PASSWORD`. Keep the file private.

~~~sh
docker compose up --build -d
~~~

Open [localhost:8080](http://127.0.0.1:8080). Register an account and try a prompt template. See [setup and testing](docs/setup.md) for Windows, SQLite and Playwright instructions.

## Gemini walkthrough

Set `GEMINI_API_KEY` privately in `.env` and choose generation and embedding models available to your account. Run `docker compose up -d` to reload configuration. The following command makes live API calls using three synthetic passages. Provider charges may apply.

~~~sh
docker compose exec api python -m server.demo_gemini
~~~

The script retrieves evidence for an August readership question, checks for the expected **1,260 readers** from page 3 and requests a LinkedIn draft. It exits on missing credentials or failed checks. This is a reproducible test, with no recorded provider output.

## Verification

GitHub Actions builds the client, runs migrations and API tests, starts the Compose stack and exercises registration, exports, two-file search, history and mobile layouts in Chromium. Automated checks use synthetic data and require no Gemini key.

## Author and rights

**[Mohammed Izhan](https://github.com/IzhanRuaif)** · Integrated M.Tech in Software Engineering, VIT Vellore

© 2026 Mohammed Izhan. All rights reserved. [Read the usage terms](LICENSE).
