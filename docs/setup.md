# CreatorFlow AI

Mohammed Izhan · Integrated M.Tech Software Engineering, VIT Vellore

Create blog ideas, LinkedIn posts, product descriptions and emails. Each account has a private history and a PDF library. Upload each file separately, select a primary PDF and check up to three additional documents. Single-file Gemini requests include the last three exchanges for follow-up questions. Multi-file requests stand alone. When embeddings fail, Gemini can still use local keyword matches. When generation fails, the app falls back to labeled English templates or source passages.

## Browser tests

Use an isolated Compose project with an empty GEMINI_API_KEY and port 8080 available. Run docker compose -p creatorflowcheck up -d --build --wait from the root, then run npx playwright test workspace.spec.mjs from client with Chrome installed. The test uses a randomly generated account, two synthetic PDFs and a local template. It checks downloads, multi-file results, history filters, deletion and mobile widths. Run docker compose -p creatorflowcheck down from the root to release the port. Test data remains in the isolated volumes.

## Run the prepared Windows workspace

Double-click Start-CreatorFlow.cmd and visit http://127.0.0.1:8105. Stop the server with Ctrl+C. If a preview is already listening, use that window or stop the preview before restarting. No key is required for uploads, downloads, page-numbered keyword search or draft templates. Enter overview to sample passages. For AI writing and semantic PDF answers, set GEMINI_API_KEY in .env and restart. Check model access in your Gemini account and override GEMINI_MODEL or EMBED_MODEL as needed. The defaults are gemini-2.5-flash and gemini-embedding-001. Re-upload documents if their embedding model becomes unavailable.

## Fresh checkout

Use Python 3.13 and Node 22. Copy .env.example to .env and set JWT_SECRET and POSTGRES_PASSWORD to separate random hex strings. Run python -c "import secrets;print(secrets.token_hex(32))" twice to generate them. Keep .env private.

~~~powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r server/lock.txt
npm.cmd --prefix client ci
npm.cmd --prefix client run build
.\Start-CreatorFlow.cmd
~~~

For hot reload, use the following in separate terminals after the initial migration.

~~~powershell
.\.venv\Scripts\python.exe -m uvicorn server.main:app --reload
npm.cmd --prefix client run dev
~~~

FastAPI provides the interactive API reference at /docs. Run python -m pytest -q in the activated environment. The test runs two accounts against temporary SQLite storage with simulated embeddings and generation. The CI workflow also builds the frontend and containers.

## Storage and AI

Local SQLite uses creatorflow.db. PostgreSQL uses DATABASE_URL with the postgresql+psycopg driver. Alembic manages the schema. Generated text and questions are stored in history. Uploaded files, extracted text and indexes live in uploads under generated IDs. The generated directory is reserved for future exports.

The API hashes passwords with Argon2 and issues eight-hour JWTs stored in browser session storage. Sign-out clears the local token. PDF text is extracted with pypdf, split with LangChain and embedded via Gemini. FAISS retrieves up to five passages using normalized vectors. The first AI question builds the index in memory. Four recent indexes are cached per process. Windows uses NumPy if FAISS fails to load. When configured, Gemini receives prompts, document text and questions. Failed provider calls fall back to labeled local results. Use non-sensitive test files and monitor API spending. Verify answers and page references against the original document.

## Containers and hosting

Run docker compose up --build with Docker Desktop running and open http://127.0.0.1:8080. The stack uses separate persistent volumes for PostgreSQL and uploads. It does not import local SQLite data. See [EC2 deployment notes](deployment.md).

Educational portfolio project.

