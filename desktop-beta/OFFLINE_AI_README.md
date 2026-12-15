# Bundled local AI for SKYNZ Windows beta testers

The model and engine are downloaded **by the GitHub Actions Windows builder** at packaging time. They are **included inside the .exe installer**. A tester downloads SKYNZ once and runs it; they are not asked to install Ollama, use an API key, or download GGUF weights.

- Lightweight CPU runtime: official llama.cpp Windows CPU b13269 (MIT), pinned to release archive SHA-256.
- Model: original Qwen official Qwen2.5-1.5B-Instruct GGUF Q4_K_M; revision 91cad51170dc346986eccefdc2dd33a9da36ead9 (Apache 2.0). Approx 1.12 GB before installer compression.
- Runtime resources: `resources/optional-apps/local-ai` containing `llama-server.exe`, DLLs, the GGUF file, notices and hashes.
- App checks existing Ollama first. If model available, no new model/runtime runs. If absent, launches included CPU server bound to localhost only on port 18623 with no GPU requirement.
- First start may take longer on a budget PC. The Control Center shows “Starting included AI…” until loaded; it polls automatically.
- Windows builder smoke-tests `/health`, `/v1/models`, and actual `/v1/chat/completions` response.
- Real one-download local text AI only. Generating art or music video by AI requires separate functional models; don't advertise the procedural video mode as generative AI.
- Be candid about RAM and disk needs. Target 8 GB RAM recommended until clean-machine benchmark validates less.
- Windows SmartScreen may still flag an unsigned beta; signing and release checks are separate requirements.

Build code: `tools/bundle-offline-ai.py` and `tools/smoke-offline-ai.py`. Include all third-party licensing files. No installer or binary is committed to the public GitHub repo.
