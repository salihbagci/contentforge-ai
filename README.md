# ContentForge AI 2.0
Local campaign authoring with Ollama structured outputs, PDF retrieval, SQLite versions and optional ComfyUI generation.

![Workspace](preview.png)

## Start
Python 3.12, from this folder:
~~~sh
python -m pip install -r requirements.txt
python -m uvicorn studio:app --port 8100
~~~
Open http://127.0.0.1:8100. Keep the server local. The demo and Turkish template require no AI service. For generated copy use a local text model on Ollama port 11434. The default is qwen3.5:9b. Choose another installed model from the list. Use a model supporting JSON schema. For private data use local models only.

## Workflow
- Provide three features, brand rules and a color. Language controls new copy. For English calendar entries enter features and CTA in English. The calendar uses templates. Each new generation or saved revision creates a database row. History shows the latest 100 versions in local time.
- Optional PDF: up to 10 MB and 80 text pages. Up to 25,000 characters per page are split into 800-character chunks with 100-character overlap. SQLite stores sparse TF-IDF vectors. Cosine similarity to the brief term counts selects up to three matching chunks. This is lexical retrieval, not neural embeddings. Sources are context, not claim-level citations. Verify facts before publishing.
- Single-field regeneration retains the saved brief and PDF. For changed source or audience generate a new campaign. Token counts refer to the most recent successful model response. The checklist is rule-based.
- Optional images: run ComfyUI locally on 8188 with a compatible SD 1.5 checkpoint. Choose Görsel → Görsel üret and select a checkpoint. Download the PNG before closing the window. The image is also written to ComfyUI output. It is not attached to the saved copy. The example robot is an illustration, the screen is FleetMind.
- Data: studio.db holds extracted text, vectors and campaigns locally without encryption. Detaching a PDF only removes it from the next request. Close the server before backing up or deleting the database. JSON exports include retrieved text. Never commit personal records.
- Tests: python -m unittest -v. External inference is mocked. Run with a real local model to assess content quality.

## Optional local container

```sh
docker build -t contentforge .
docker run --rm -p 127.0.0.1:8100:8100 -v contentforge-data:/app/data contentforge
```

Offline mode needs no model. On Docker Desktop, optional host inference can be configured with `-e OLLAMA_BASE_URL=http://host.docker.internal:11434` and `-e COMFYUI_BASE_URL=http://host.docker.internal:8188` if the host services are reachable. Do not expose those services publicly. The named volume stores unencrypted local data. `/health` reports API liveness only. Container and live inference require independent verification.
