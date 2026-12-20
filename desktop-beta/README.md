# SKYNZ Desktop Beta — packaging branch

**Work in progress: internal build, not a complete tester release.** This branch adds a secure Electron Control Center, automatic detection/launch of an existing local Ollama runtime, genuine model chat, and a Windows packaging pipeline for the existing functional FGM Shield reconstruction. It does not overwrite the platform code.

## Build
Push to \`beta/desktop-suite-2026-12-14\` to run the Windows workflow. The workflow checks out FGM Shield from its existing repository, freezes it with PyInstaller, packages the Electron shell, and uploads an **internal unsigned installer artifact**. An unsigned Windows executable may trigger SmartScreen. Do not give this build to outside beta testers until signed and validated.

## Required apps for complete tester build
The desktop launcher checks packaged files, rather than showing fake functionality.

| App | Expected asset path in \`desktop-beta/build-assets/\` | State |
| --- | --- | --- |
| FGM Shield | Compiled automatically from \`Justelliott6/FGM-Shield\` | Functional local reconstruction; verify on Windows |
| Affiliate Finder | \`affiliate-finder/index.html\` OR \`affiliate-finder/Affiliate-Finder.exe\` | Existing app reported recovered on user's Windows PC, source not available in connected repositories |
| Music Video Studio | \`music-video-studio/OPEN-SKYNZ.html\` plus all supporting files | Existing studio public ZIP reference found; must inspect and vendor the ZIP before tester release |
| AI Creator Designer | \`ai-designer/index.html\` with dependencies | Integrate working local files |
| Mastering/SFX | \`mastering-sfx/index.html\` with dependencies | Integrate working local files; no DAW or standalone visualizer |
| OBS tools | \`obs-tools/index.html\` with dependencies | Integrate working local files |

**Never substitute placeholder pages.** Disabled entries accurately report missing package assets. Do not publish the incomplete installer as the all-apps beta.

## Local AI
The launcher checks Ollama on \`127.0.0.1:11434\`, tries to start an already installed local Ollama executable, then uses an existing installed model (prefers \`qwen2.5:3b\`, then \`qwen3:4b\`). No API keys or external cloud calls are used. **A fresh Windows PC with no Ollama/model does not yet meet the requested one-download experience.** For the complete beta, a licensed local runtime and compatible model must be shipped as installer resources and validated on clean CPU-only hardware; no remote model pull during the user's first run.

## Privacy and compatibility
- FGM Shield is loopback-only. Its database lives in Electron userData (outside Program Files) so it survives upgrades.
- Electron renderer has no Node access, uses context isolation, strict CSP, blocked popups, and no arbitrary file launch path from UI.
- Platform account login and blockchain minting are reserved interfaces, **not working features** in this build.
- Keep the existing real SKYNZ desktop icon; replace installer icon with a verified owned \`.ico\` in the final build (not a guessed rabbit graphic).
- Archive and checksums of original standalone apps must be documented before merging. Do not delete or alter those original files.
- Full test gate: clean Windows 10/11 x64, limited CPU/RAM, no preinstalled Python/Node, offline launch, every tool open/close, local database persistence, installer uninstall preserving user files, and accessibility keyboard/Narrator checks.

## Source provenance
- Control Center foundation: \`Justelliott6/SKYNZ-2.0\`; this desktop shell is a separate entry point and does not replace the platform frontend.
- AI adapters: \`Justelliott6/SKYNZ-Beta3-Backend-Staging\` reviewed, and loopback behavior implemented directly here.
- FGM source: \`Justelliott6/FGM-Shield\`, a functional reconstructed MVP, **not** an original Emergent project export.
- Music Studio resource reference: \`https://skynz-music-video-studio.humanecarol3.chatgpt.site/SKYNZ-Studio.zip\` (not yet verified or bundled).

## Next build gate
Recover the **existing** Affiliate Finder and Music Studio binaries/source and copy them into the expected asset folders. Verify ownership, dependencies, hash, and offline behavior. Then package all approved real apps, include a licensed local model, run Windows tests, and sign the installer.

## OBS Control Center (added with beta.5)
- OBS Studio 28+ includes built-in WebSocket server; the local controller uses obs-websocket-js over `ws://127.0.0.1:4455` only.
- The user opens their own installed OBS, enables its WebSocket server, enters a password (never saved by SKYNZ), and controls real stream/record state and scene selection.
- Start streaming requires an explicit confirmation. No network streaming occurs automatically.
- **Multi-platform output is not automatically configured**: OBS must already be configured for the selected destination(s), such as via a restream provider or multi-output plugin.
- OBS itself is **not bundled** in the unsigned installer; the Control Center is included.

## Offline Video Generator option verification
Recovered React Studio contains six selectable modes: Dancing Logo (user-selected PNG/JPG/WebP), Normal, Comedy, Silhouette, Cartoon + Lights, Comedy Silhouette. It accepts a local song, reacts to Web Audio amplitude, renders 960x540 canvas, and exports WebM with audio where Chromium MediaRecorder is supported. Not an AI text-to-video model. No standalone DAW or music visualizer is included.

## Private tester feedback export
The Control Center includes a Save Beta Report button. A tester can enter optional notes and save a JSON file locally containing app availability, local model connection and coarse OS/hardware details. No usernames, credentials, local file inventories or email are collected; nothing is uploaded or sent automatically. Testers choose whether to share it with the beta team.

## Accent and audio recovery update
- Desktop default accent is neutral Slate, creator can choose Purple, Blue or Green. Setting is saved per PC locally using localStorage. Existing functional status notices are not affected.
- Windows Actions bundles the original AudioMass editor from `pkalogiros/AudioMass` at the `production` branch, with its original MIT LICENSE and third-party attribution. Its EQ, compressor, effects, waveform and export features are the intended mastering/SFX functionality. No new SKYNZ DAW or standalone video visualizer is bundled.
- AudioMass is a real recovered third-party open-source tool; SKYNZ does not claim authorship of its code. Full Windows offline operation still requires tester validation.

## Local Creator Page Designer
A standalone functional editor, located at `build-assets/ai-designer/index.html`, provides editable creator identity, tagline, description, image, 4 accent presets, 3 layouts, section selection, live sandboxed preview, local draft save/load, editable JSON import/export, and standalone HTML export. It does not publish to the SKYNZ platform. Optional Lippy drafting uses the trusted Electron preload and the already installed local model; without Ollama it remains an interactive manual designer, not a fake AI model.

## Automatic offline AI for testers (beta.9 source)
- At startup, use a running Ollama model if available, preferring Qwen2.5:3b and Qwen3:4b. Preserve any existing Ollama installation and models. If an installed Ollama has no model, use SKYNZ's own bundled CPU fallback.
- The complete tester installer must include `optional-apps/local-ai/llama-server.exe` and the ~1.12GB `skynz-qwen2.5-1.5b-q4_k_m.gguf` plus runtime DLLs/licenses. Without those files, an older partial build does NOT have auto AI.
- Portable CPU runtime: llama.cpp Windows x64 CPU release b13269. Model: official Qwen2.5 1.5B Instruct Q4_K_M GGUF (Apache 2.0). Bundling occurs only in the private tester workflow, not as tracked GitHub files.
- Listen on loopback 127.0.0.1:18623 and start CPU-only llama-server automatically. Chat uses its OpenAI-compatible `/v1/chat/completions` API with alias `skynz-qwen2.5-1.5b`. Do not download on first run. Lippy shows loading and polls until the bundled model is ready.
- This is real local inference for text assistance, not text-to-video generation or voice cloning. Requires CPU compatible with Windows x64 runtime and enough memory; ideally 8GB RAM or greater, to be confirmed in a clean-PC smoke test.
- Model/server provenance and licenses must be shipped with installer; verify third-party checksums on the builder.
