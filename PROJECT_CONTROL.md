# PROJECT_CONTROL — durable project memory and decision ledger

Last updated: 2026-12-15 (America/Chicago).
Repository: Justelliott6/SKYNZ-2.0. Ledger location: repository root.
Purpose: preserve project state, decisions, evidence, uncertainties, and the next action across sessions.

## Evidence rules

- **Code verified** means observed in the inspected repository source; it does not mean runtime tested.
- **Session reported** means recorded in the referenced conversation or explicitly supplied by the owner; it was not independently reproduced during this documentation task.
- **Intended** means architecture/product direction, not a delivered feature.
- **Pending** means acceptance evidence is still needed.
- Preserve earlier work and branch boundaries. Record dates, exact refs, test conditions, outcomes, and unresolved questions. Never promote a README claim, model suggestion, or DONE label alone into proof.
- Never record secret values, tokens, private keys, credentials, private customer data, or unredacted sensitive logs.

## Inspection baseline and branch map

Inspected 2026-10-28 using the connected GitHub repository:
- main: 6f8639a762958d22d196b41a1ee8d146479f181a, "Fix local MVP creator flow and database setup."
- SKYNZ-MVP-17: a3997fb44b9c65ed659c9242f1d577704ebc47b4. Tree includes modular creator-page components, theme configuration, and AIDesigner. Runtime behavior not verified here.
- feature/ollama-connector-prototype: 08acca42b28c6b390f0d09f70d736aa8a8d58a3a. Separate AI connector prototype; do not assume merged into main.
- feature/personal-creator-apps: b7ca3b58987fff2d5c5535206ee3511925a6b1b9. Branch existence verified; implementation not reviewed in this pass.
- prototype-repairs: e566afe572cbc7b7aca9e3b692fa54f9444c602e. PROTOTYPE_TESTING.md explicitly calls this a development prototype, with build, integration, and end-to-end verification pending.
- feature/waitlist-signup points to the same inspected commit as main; its name alone is not evidence of signup implementation.

No PROJECT_CONTROL.md was present in the inspected main tree. No application code, existing docs, branches, or backups were changed in this task.

## Verified source implementation on main — runtime unverified

Sources: README.md, SKYNZ_2.0_README.md, backend/server.js, backend/database.sql, backend/package.json, frontend/package.json, frontend/src/App.jsx, frontend/src/store/authStore.js, and page components.

| Area | Observed implementation | Limits / evidence still needed |
| --- | --- | --- |
| Stack | Express/Node, PostgreSQL schema, Socket.IO; React 18, Router, Zustand, Tailwind, Chart.js | Install, build, database initialization, and runtime checks not run in this pass |
| Accounts | Registration/login, bcrypt hashing, JWT issuance/verification; frontend token stored in localStorage | Production hardening and session/authorization tests pending |
| Profiles/pages | Profile GET/PUT; page create/list/public read/update/delete; ownership condition on page update/delete | Full creator flow and cross-account checks pending |
| Public creator page | Media iframe, platform labels, support link, chat UI, page-view request | Platform links in inspected public component use placeholder href; not proof of platform API integrations |
| Chat | Page room join, database message insert, broadcast, join/leave notifications | No demonstrated moderation, rate limiting, chat history replay, or abuse resistance |
| Analytics | Page-view insert route, creator-filtered read route, dashboard/chart UI, schema indexes | Insert omits schema-required creator_id: expected failure on supplied schema, not reproduced here; watch-time and demographic collection not established |
| Badges | List and mint-named route writing a placeholder database mint address | Actual Solana minting is a TODO; no verified NFT or on-chain ownership |
| Health | /api/health returns status/timestamp | Does not establish database health or end-to-end readiness |

## Intended architecture and product direction

The existing READMEs describe creator-owned command pages, multiple platforms, monetization, blockchain ownership/badges, streaming, and analytics. These describe direction beyond verified delivery. Their old roadmap dates and "Production Ready" labels are not acceptance evidence.

Not established as implemented on main: real minting/ownership anchoring, publish gating, marketplace/payment processing/revenue distribution, Restream/platform API orchestration, controlled ad playback, advanced analytics, and drag-and-drop design.

AI prototype evidence: feature/ollama-connector-prototype/backend/ai/README.md describes authenticated, stateless local Ollama chat; backend/ai/ollama.js calls /api/chat with a configured model and timeout. This does not establish successful live integration. README scope statements may lag other files on that branch (its tree also includes LippyChat.jsx); inspect code and test before making UI claims.

Network decision: 127.0.0.1 refers to the machine running the caller/backend. A hosted backend cannot use that address to reach an owner's different computer. Remote deployment needs a separately designed, authenticated connection. Keep Ollama's unauthenticated listener private.

Owner visual concepts in docs/OWNER_SPECIAL_FEATURES.md on the AI branch are explicitly design-only: manually repositioned Lippy lips, future speech synchronization, and a separate optional rabbit visual. No implicit AI authority or creator permissions.

## 2026-10-28 Floater / Ollama session checkpoint

Evidence: owner instruction and available recent turns of "All SKYNZ codeng and setup" (conversation 6ae0e0e0-6960-83ea-9670-a6a4e8446151). The available history is bounded; it is not a full transcript.

- **Session reported:** CPU-only Ollama server successfully listening at 127.0.0.1:11434; prior conversation described inference compute and library as cpu.
- **Session reported:** Floater was running.
- **Pending:** Floater integration with this CPU-only Ollama server has not yet been retested. No successful Floater → Ollama → SKYNZ end-to-end result is established.
- **Session reported:** Standalone CPU Ollama had worked previously, but an error appeared when connecting it into Floater/SKYNZ. These are separate test boundaries.
- **Hypothesis only:** An existing Windows auto-start Ollama process may have blocked a new CPU-only server and contributed to CUDA failures. This does not prove the cause of the integration error.
- **Not applied:** security patch 01. Its exact artifact, contents, target, and acceptance tests were not available in the retrieved history; do not infer that unrelated prototype repairs applied it.
- **No Floater code changed today**, per session report and owner instruction. This ledger task changes no Floater code.
- Runtime state above describes the session checkpoint, not a claim that those processes remain running now.

## Backups and recovery

- Preserve the existing backups referenced by the owner. Their exact names, locations, timestamps, coverage, and restore validity were not exposed in the available conversation or inspected main tree. Inventory and verify them before any repair; do not overwrite or delete them.
- Verified Git recovery references: main baseline 6f8639a762958d22d196b41a1ee8d146479f181a and initial commit c25ca53458803d5f2c25adf8408e663d142a9f09; preserve the development branch heads listed above.
- Git history is not proof of a database, local Floater workspace, model, environment, or uncommitted-file backup. No backup was created or restore-tested by this documentation task.
- Pending inventory fields: artifact name/location (safe identifier only), creation time, source ref, included/excluded data, checksum if available, and latest restore-test result.

## Open issues and pending validation

1. Floater integration failure remains unexplained; capture exact redacted error, model, caller location, endpoint, process state, and timing on the next test.
2. Security patch 01 remains unapplied; locate and review its exact scope before a separate application task.
3. main analytics insert/schema mismatch requires runtime confirmation and a separately scoped fix.
4. PageBuilder loads /api/pages/:pageId, while the inspected GET route resolves a handle; editing by UUID needs verification. Create route does not persist the submitted embed/support fields; verify create/edit behavior separately.
5. main contains permissive HTTP CORS, an insecure fallback JWT configuration, unauthenticated chat, and no observed rate limiter. README security checkmarks do not prove hardening or production HTTPS.
6. backend migrate script references migrations/run.js, absent from inspected main tree. database.sql supplies tables but does not create the database despite setup instructions invoking it against postgres. Confirm setup procedure.
7. Frontend/backend defaults both use port 3000; configure distinct ports and matching API/socket origins for local acceptance tests.
8. prototype-repairs/PROTOTYPE_TESTING.md is a checklist, not a passed test report. Its changes must not be assumed present on main.
9. Inventory existing backups; verify restoration before risky repairs.

## Decision ledger

| Date | Decision | Status / reason |
| --- | --- | --- |
| 2026-10-28 | Use this root ledger for durable project memory | Owner requested; document-only change |
| 2026-10-28 | Separate standalone Ollama health from Floater integration success | CPU-only startup does not prove the integration works |
| 2026-10-28 | Preserve source and branch work; commit only this ledger | No application repair or patch application authorized as part of the ledger task |
| 2026-10-28 | Maintain a research record for a possible future white paper | Owner requested recording findings useful to others; no novelty or generality claim without evidence |
| 2026-10-28 | Build a subscription-free local Windows screen recorder with microphone audio, designed for possible future SKYNZ app integration | New owner request; intended, not implemented. Computer-audio capture not yet specified. Keep recording consent, local file control, and a future integration boundary explicit |

## Research / future white-paper record

Keep dated entries for both successes and failures. Record: question, hypothesis, hardware/software versions, branch/commit, safe configuration, reproduction steps, expected versus actual behavior, sanitized evidence, interpretation, limitations, and next experiment. Record who observed a result and whether it was independently reproduced. Preserve raw evidence privately when sensitive; publish only reviewed/redacted extracts.

Initial observation (2026-10-28): session reported CPU-only Ollama startup at loopback port 11434 after GPU/process troubleshooting; Floater integration remains untested against that confirmed server. Potentially useful investigation, but not yet a proven general remedy or novel discovery. Missing evidence: exact runtime/model versions, hardware details, launch configuration, full sanitized logs, and repeated integration results.

Future white-paper candidates: CPU/GPU process-selection troubleshooting; distinguishing model-server health from application integration; local-first creator tools; subscription-free screen capture as a future SKYNZ app. These are research topics, not established conclusions. Do not claim a complete historical archive: older conversations and backup records still need reconciliation.

## Next action / resume point

**Floater next:** confirm the CPU-only Ollama listener is active, then rerun the same small Floater task against it. Accept success only with DONE plus an actual expected answer and corresponding request evidence. Record exact sanitized failure if it fails. Then test the SKYNZ connection separately. Do not rebuild or declare success based solely on standalone Ollama startup.

**Recorder next:** implement a separate local Windows screen-and-microphone recording prototype without changing existing SKYNZ application code in this ledger task; preserve a clean future SKYNZ integration boundary. Verify recording, microphone sound, stop/save, and playback before claiming completion.

After each experiment: append outcome/evidence here, update open issues and next action, and identify any resulting code commit separately from this documentation commit.

## 2026-12-15 — Current desktop beta checkpoint (takes precedence for beta work)

- **Owner-confirmed:** Beta 9 is working. Preserve the working installer and source.
- **Owner-confirmed completed correction:** Three apps showed pending because the launcher did not include them. Launcher inclusion was corrected. Do not redo this fix.
- **Owner-confirmed completed correction:** Graphics were changed. Preserve the approved graphics; no redesign.
- **Pending verification:** Confirm corrected launcher opens all three apps on Windows and graphics appear as intended. Exact corrected branch/commit and runtime evidence have not been independently verified in this ledger update.
- **Next action:** Locate the existing corrected source, verify only outstanding acceptance checks, then finish packaging the Windows beta. Do not rebuild Beta 9 or repeat completed fixes. Preserve existing backups and installer.
- **Locked scope:** Existing Control Center bundle, including music video generator, OBS, FGM Shield and existing Affiliate Finder; exclude unwanted DAW and standalone visualizer; preserve desktop icon and future platform login/minting compatibility.
- **Cross-thread operating rule:** Every agent must read this ledger before resuming work, preserve completed decisions, and update the ledger with evidence and the next action before stopping. This checkpoint supersedes older resume points for desktop beta packaging, not unrelated research tasks.


## 2026-12-15 — Latest Beta 9 generator correction (supersedes preceding desktop checkpoint only where noted)

- **Owner confirmed:** existing Beta 9 works except the generator: later replacement is a stick figure and its image import is absent. Retain all other functioning applications, launcher, settings, existing desktop shortcut, backups and installer. No new Beta 10 or full installer.
- **Owner decision:** restore the exact previously distributed Community Edition Music Video Studio appearance and image workflow; drop later generator-specific extra modes. Earlier six-mode requirement and generator graphics acceptance are superseded. Improve mouth animation and add intro/vocal timestamp and adjustable lip timing; no paid APIs.
- **Source verified:** original standalone Studio HTML byte-for-byte matches saved design preview. Recovered replacement source drew a simple figure and hid image upload outside logo mode. Original is restored with targeted local audio, intro gate, timing offset, mouth texture warp and portrait rig mapping corrections.
- **Durable Git recovery:** existing branch `fix/beta9-launcher-and-packaging-audit-2026-12-15`, `desktop-beta/generator-correction/` — patch source, checksums, work order, test source, verification and recovery README; correction files commit `565d9bc9211ba684f6083a8d832cb913e166c023`. Locked standards updated on same branch; do not merge/deploy automatically.
- **Private Library:** exact `SKYNZ-Beta9-Generator-Correction.zip`, 4,573,926 bytes; SHA-256 `27406916aa7cecce74e551417c07f2e8481d4d8df4f928ca6a65c5b89ec3e726`. Original `SKYNZ-Studio.zip` and `SKYNZ-Original-Generator-Design-Preview.html` also saved. Locate by these filenames; do not require the owner to re-send. Full app/archive remains private; this repository is public. Corrected HTML SHA-256 `9e47b206e2d8fdefd4e9388238ddf78425432e1f89e03d1a1b7a0e8b2d2d91bd`.
- **Verified:** JS syntax and isolated timing/intro/offset/band/rig/warp path tests passed. Browser preview showed original UI, demo loading, an editable intro timestamp, neutral mouth before marker, playback and pause; preceding candidate was subsequently tightened for low frequency rejection and invalid timestamp checking. Final helper tests passed. Mixed-song lip sync is approximate, not neural phoneme alignment.
- **Pending:** actual Windows install path and application of patch, user portrait/song import, realistic mouth motion, preview/export audio+video, owner acceptance. Do not label it installed, accepted, or production ready.
- **Next action:** local Windows agent follows `desktop-beta/generator-correction/APPLY-TO-BETA9.txt`. Back up original generator resources and verify hashes, replace only the generator HTML/notices in the real Beta 9 installation, launch from existing shortcut, check requested functionality, and record result. If failure, roll back generator only. Do not repeat Beta 9 install/launcher repair. No automatic distribution.


## 2026-12-15 — Collaborative generator development and volunteer beta testers

- **Owner decision:** preserve Beta 9; do not rewrite another developer's approved generator or redesign it during integration. Integrate the exact independently tested module using only the necessary adapter/packaging changes. Keep prior source and rollback copies. No paid calls or unnecessary builds.
- **Owner-reported:** a collaborator demonstrated a version matching the song closely; another staff member has volunteered independent testing. Neither candidate source nor independent test results have been supplied here; no acceptance claim. The improved version may supersede the recovery candidate only with owner approval.
- **Protocol committed:** `desktop-beta/BETA-TEST-PROTOCOL.md` on existing `fix/beta9-launcher-and-packaging-audit-2026-12-15`, commit `64f4f17ea93492ea3e838763d0b5b0d77993988c`; owner standards append commit `d42e4b30b5f55174c75f7bff20c835560ca3f88f`. Includes frozen contributor source, exact version/hash, feedback and repeatable test checklist, consented waitlist and staged rollout.
- **Private tester roster:** `SKYNZ-Beta-Tester-Roster.md` saved in Working SKYNZ Library. Named collaborator and staff roles, blank opt-in waitlist, test checklist, feedback template and suggested signup post. No invitations or sharing performed; no user details published.
- **Next action:** receive the collaborator's exact candidate and build notes privately; record checksum and ownership/distribution permission; send approved candidate to volunteer tester on separate copy; review real results before touching the working installation or inviting the first small beta group. Do not rebuild the whole package.


## 2026-12-15 — Installed generator correction checkpoint (Windows agent report)

- **Session reported:** The generator-only correction was installed in the existing Beta 9 installation. Previous generator backed up and verified; only generator HTML and accompanying notices were changed.
- **Session reported passed:** Installed Studio opened in browser, imported song and illustrated test image, opened face rig, accepted vocal-start and lip-timing controls. WebM export played with video and audible audio. Mouth closed before marked vocal onset and opened afterward in illustrated-image test.
- **Pending:** Owner review of realistic lip sync with a real portrait; launching Studio from the existing Control Center Music Video Studio button was not confirmed. No claim of complete launch acceptance or professional-quality lip sync. Preserve the verified previous generator backup.
- **Expected scope:** original Community Edition interface restored, later six extra modes deliberately excluded per owner decision. This is not a regression requiring those modes to be restored.
- **Separate issue:** Historical archive remains incompletely verified because copy stopped with errors. Do not delete any original data based on that archive. Do not restart archival or reinstallation work without necessity.
- **Resume point:** Only when owner is ready, click Music Video Studio in the existing Control Center and review photo/video quality. Do not rebuild or reinstall Beta 9, repeat completed import/export tests unnecessarily, or touch other apps. Report is supplied by the owner from their Windows agent; not independently reproduced in this session.


## 2026-12-17 — Music Video Studio owner testing and optional local image engine pilot

- **Owner testing (reported, not independently reproduced):** lyrics copy/paste is unreliable; cartoon/mascot face detection and mouth fit/naturalness need improvement. Existing mouth adjustment controls are present; refine rather than replace them. Test one app at a time. Preserve installed working Beta 9 and its launcher, graphics, other applications, and backup. Do not restart completed work.
- **Owner-requested additions (not implemented):** automatic local lyric/caption synchronization from supplied lyrics and/or transcription; Lippy-directed story scenes from natural-language descriptions, including silhouettes/shadows, props, backgrounds and effects without requiring uploaded images. Retain existing working generator features; no paid API, subscription, credits or mandatory cloud service.
- **Design decision for pilot:** connect replaceable local image engine through a loopback API alongside existing Ollama rather than embedding weights in SKYNZ. Candidate stable-diffusion.cpp server (SD 1.x first, CPU baseline; GPU/quantization only after measurement). Use the model's documented license and verify redistribution rights before bundling any weights. No model pulls or automatic paid fallback.
- **Artifact (private saved files):** `SKYNZ-Local-Image-Pilot.zip`, 4,577,606 bytes, SHA-256 `8d92654cd1e6b13a66498b9cab3d60eebd53ff01a16375e6a62043f365ab410f`. Based on exact archived generator-correction HTML verified against prior ledger SHA-256; isolated Studio copy adds Generate Scene panel and local Python bridge; optional existing Ollama prompt rewrite, SD image request, PNG preview/save and explicit original performer importer pathway. This is a test artifact, not a new beta installer. Full source/archive stays private.
- **Evidence:** Python compilation, ten local API fixture tests, both executable JS syntax checks and ZIP integrity passed. Fixtures are synthetic, not actual AI generation. Browser acceptance blocked by unavailable Chromium binary. No real image service/model was available, no Windows test, no installed Lippy integration, no automatic scene sequencing or caption sync yet. No installed software or launcher changed in this session; no public release.
- **Next action:** on actual Windows computer, locate/reuse existing image engine or install reviewed CPU-compatible engine/checkpoint only if approved, bound to localhost. Start existing Ollama unchanged, run isolated pilot and generate one 384x384 image; record model/revision, real elapsed time, RAM/VRAM, output quality and save/import/export results. Confirm owner acceptance and only then consider adding shared image-engine adapter to actual Lippy and scene/caption workflow. Do not make this optional feature an unverified Beta 9 release dependency.

### 2026-12-17 — Local image benchmark handoff

- Owner approved proceeding with performance measurements. Actual Windows hardware is not accessible from the current Linux workspace; do not claim installed engine or performance data.
- Private artifact `SKYNZ-Image-Benchmark.zip` (7,131 bytes; SHA-256 `c6823fa4675327dc2d28557dc169d4352e255c9164a1e21e3fc16506e397c1fe`) contains one-click Windows launcher, read-only hardware preflight and fixed local API request (384×384, requested seed 2026, 20 steps). If engine/model is ready, saves actual PNG and timing/available resource data; otherwise writes blocker report. No installation, cloud, model download, or backend switch.
- Verified Python syntax, four synthetic local protocol tests (success, offline, unloaded, truncated PNG), ZIP integrity. Actual Windows launcher/metric sampling and real inference are unverified.
- Next: run benchmark on Windows. If engine is absent, review/setup CPU engine and licensed checkpoint separately; if present, capture first report and real image. Compare same model/settings across confirmed CPU/GPU backends only after baseline. Keep Beta 9 untouched.

## 2026-12-17 — Owner's local image generation success and shared integration source candidate

- **Owner-observed Windows test:** CPU release of stable-diffusion.cpp downloaded/extracted and server running at `127.0.0.1:1234`; SD 1.x recipe loaded the existing `v1-5-pruned-emaonly.safetensors` checkpoint. User shared the resulting generated image, approximately 5m19s reported for 512×512, 20 steps, CFG 7. Hardware reported from benchmark screenshot: i7-8700, 6 cores/12 threads, 16 GB RAM, GTX 1060 3 GB. This proves the user-session standalone CPU image generation, not independent API or integration acceptance. No measured optimized CPU/GPU comparison yet.
- **Owner request:** share one local image engine among Lippy, Creator Designer and Music Video Studio; retain working Beta 9, no paid APIs or rebuilding/reinstalling. Recovered exact repository Beta 9 source at `f7ef133bd20626b50d0194c048b65dc79ceb3c3e` (package version 0.1.0-beta.9); later branch package is beta.10 and was not used as a replacement. Archived Dec 15 Studio HTML baseline hash verified. Actual installed binary/source hash still not observed.
- **Private source candidate:** `SKYNZ-Shared-Image-Integration.zip` (4,504,440 bytes; SHA-256 `eefcd7fb43c7d4d75d23434c8822b01b20f041cfdd6f69e7299c76d75f760b17`). Additive Electron main process adapter, trust-scoped IPC and image-only video preload, explicit local image generation from Lippy prompt, Designer generated-cover path into existing preview/export, Studio panel and explicit original performer importer. Local PNG/metadata stored under per-app unique IDs; no overwrite of prior assets. Existing Lippy chat remains unchanged. No agent-autonomous generation, full story sequencing or auto caption sync yet. Separate explicit test-data path. Source overlay only, not full app/installer; includes hash-guarded patch generator, tests, local model API probe and Windows handoff.
- **Lifecycle:** reuse ready external loopback server, no duplicate launch, one active image job across clients; if stopped after one-time owner-confirmed executable/checkpoint selection, validate documented launch flags using selected binary help and start on demand bound to loopback with auto-download disabled; stop only managed process on exit. No changes to Windows startup tasks, existing models or external process. Server with no loaded model requires existing web UI; foreign service fails closed. No fallback/paid APIs; license/redistribution review still pending.
- **Verified here:** current upstream documented API contract checked; 10 Node fixture tests passed (actual loopback HTTP fixture, all 3 callers, saved PNG and metadata, process lifecycle, blocked foreign/unloaded server, concurrency, validation, timeout guard, trusted IPC). JS syntax incl two Studio scripts and Python compile passed; baseline mismatch refused output, original Studio CSP unchanged, ZIP integrity passed. Fixtures were synthetic, not real inference. Current Linux workspace is not user's Windows; originating browser connection unavailable. No installed software/launcher changed, no new release or full rebuild.
- **Next:** owner can run VERIFY-LOCAL-API.cmd from private candidate for a non-generating live readiness check, then local Windows agent must inspect actual installed/source hashes and test candidate in a separate copy using explicit test-data flag. Verify actual POST generation, Lippy preview/saved image, Creator Designer draft/export, Studio performer import/export, safe on-demand start/shutdown and unchanged other apps. Only after owner acceptance approve targeted installed integration. Do not turn optional image engine into a release-blocking dependency; do not redownload existing checkpoint.

### 2026-12-17 — Live Windows image API readiness PASS

- Owner ran the packaged live readiness probe on the existing Windows CPU image server and supplied a screenshot: GET `127.0.0.1:1234/v1/models` returned HTTP 200, `ready: true`, model ID `sd-cpp-local`, and “Expected local model API confirmed. No generation requested.” Local report filename: `SKYNZ-Image-API-20261217-112454.txt`.
- Live model discovery/readiness is verified by the owner-provided evidence. This does not yet verify the generation POST, local asset output from the shared adapter, automatic server lifecycle on Windows, or three-app acceptance. No installed Beta 9 changes are confirmed. Preserve the running server and existing checkpoint; next use the existing benchmark's real generation request, then test the candidate in an isolated Windows copy as previously planned. No additional download required for this next test.

### 2026-12-17 — Live Windows image generation API benchmark PASS

- Owner ran the existing SKYNZ image benchmark against the ready local model server and supplied a result screenshot: status SUCCESS, model `sd-cpp-local`, requested 384×384, seed 2026, 20 steps; elapsed 178.3 seconds (2m58.3s). Generated image reported as `SKYNZ-Benchmark-20261217-112835-795815.png`; text report `SKYNZ-Benchmark-20261217-112835-795815.txt`.
- 89 telemetry samples: peak sampled server working set 3608.4 MiB (~3.52 GiB), peak sampled server CPU 52.9% of machine, peak sampled total NVIDIA GPU utilization 12%, peak sampled total NVIDIA GPU memory 1161 MiB. GPU figures are machine-wide, not process-specific; backend not independently identified. Requested parameters not independently confirmed by server; single request includes applicable loading/API overhead, not a controlled comparative benchmark. Owner reported other terminal and five File Explorer tabs open. Screenshot establishes successful API response and reported saved image; image itself not yet visually inspected.
- Both live API readiness and real generation benchmark now PASS by owner evidence. Isolated shared adapter acceptance, app-level image reuse, lifecycle on Windows, and regression verification remain pending. Preserve working Beta 9 and existing installed model; next inspect benchmark PNG and test the isolated candidate against the actual local source/binary. No rebuild or paid API required.

### 2026-12-17 — Installed Windows app located (read-only inspection)

- Owner followed START SKYNZ shortcut to existing `%LOCALAPPDATA%\Programs\SKYNZ Desktop Beta\`. Screenshots show the installed Electron executable and `resources\app.asar` (~1.83 MB), `resources\optional-apps\`, `resources\FGM-Shield\`, and `elevate.exe`. No files were modified. Installed archive version, contents and hashes are not verified yet; request a copy of the archive for read-only comparison before any isolated candidate test. Do not replace the original archive or installed launcher.

### 2026-12-17 — Actual installed Beta 9 archive inspected; baseline mismatch detected

- Owner provided a read-only copy of installed `resources/app.asar` (1,925,914 bytes; SHA-256 `c8f27beefb651331f74cad8614e75a79ba3c5a14a987865ba12ee0ba726c334a`). Parsed archive directly without executing installed code. Packaged package.json identifies `skynz-desktop-beta` version `0.1.0-beta.9`, entry main.cjs. Includes bundled node_modules, assets, main/preload/renderer/index/styles. No embedded Designer or Studio HTML in this archive; they are external optional-apps resources.
- Normalizing CRLF to LF: installed preload.cjs and index.html match recovered source commit baseline; main.cjs and renderer.js differ substantively. Main has different resources/optional-apps resolution and launch/status/OBS handling; renderer has different OBS launch handler. Packaged package.json is stripped of development/build metadata. Prior source candidate cannot be applied verbatim. Do not treat repository version number as identical installed code.
- Next obtain copies of actual installed ai-designer and music-video-studio resources, then rebase only image integration on verified installed code, retain existing dependencies, graphics, launcher and other app files. Test separate copy with isolated data before any installed change. No production modification or rebuild performed.

### 2026-12-17 — Installed Creator Designer baseline confirmed

- Owner supplied actual installed `optional-apps/ai-designer/index.html`, `designer.js`, and `designer.css` for read-only inspection. After CRLF normalization, HTML and JS exactly match the recovered source baseline. SHA-256 of actual originals: HTML `c4d32ba0a496bc238ce6d1ee7d3d10540769fd28899a5cb6f73f84049f856c13`; JS `c561c23045d5cca5694885e515c49c5f61a3dc5a7a1dab6d24bca9cfcbf0167e`; CSS `3faf200d4c9bd5f7367e00e877a9f55365e08c2b7bbf849046366019b758c06e` (no CSS reference in candidate baseline; preserve unchanged). No installed changes. Next request the actual Studio HTML and compare before rebasing the integration on installed main/renderer.

### 2026-12-17 — Installed-version image integration test candidate prepared

- Owner supplied actual Studio OPEN-SKYNZ.html; SHA-256 `9e47b206e2d8fdefd4e9388238ddf78425432e1f89e03d1a1b7a0e8b2d2d91bd` exactly matches archived corrected Studio. Existing Designer HTML/JS previously confirmed (normalized line endings). No static folder upload required because launcher uses self-contained OPEN-SKYNZ.html; static files remain untouched.
- Rebased image-only changes onto actual installed Beta 9 main.cjs and renderer.js, preserving installed resource paths, app launch/OBS behavior, preload/index baseline, CSS, graphics and packaged dependencies. Private candidate `SKYNZ-Beta9-Image-Test.zip` (4,943,308 bytes; SHA-256 `100cda938ee3097e935bbce3f084fb9705cfb0fd88cc20877628317c07dc0d5f`). ASAR candidate parsed and verified: original 215 files, candidate 218; all 211 unchanged original entries byte-identical; four modified + three new modules. All ten existing fixture tests and relevant JavaScript syntax checks passed, ZIP integrity passed.
- Windows launcher checks actual original hashes for archive + Creator Designer/Studio resources, refuses active SKYNZ Desktop process or insufficient disk space/reparse points, makes full separate local app/resource copy, overlays four files solely in the new copy, checks original hashes again, and launches with isolated test userData/sessionData. No installer rebuild, new checkpoint download or production modification. Existing image server stays running. If Electron archive integrity prevents test launch, stop; no security bypass. Normal desktop shortcut remains original. Real Windows launch, three-client generation/assets, managed startup and unrelated app regression still pending; local Windows inaccessible directly. Owner should test Lippy first, then Designer and Studio; do not use unrelated tools or production data in test.

### 2026-12-17 — Isolated Windows candidate launched; Lippy image test in progress

- Owner ran START-IMAGE-TEST.cmd and provided screenshots showing working desktop window, Beta 0.1.0-beta.9, 6 of 6 apps included, local qwen2.5:3b detected. Lippy chat produced a text description in response to an image prompt; ordinary chat still responds. New Generate image from prompt, Connect image engine and Open saved images buttons are visible. After clicking generation, UI reports “Generating locally. This may take several minutes.” Prompt is a purple rabbit wearing headphones and sunglasses.
- Candidate launch and new UI presence are verified by screenshot. Six-of-six indicates detection, not individual app functional regression. Generation results, saved image, Designer/Studio and managed server lifecycle pending. Text LLM still says it cannot generate images because explicit image action is separate; note need natural-language routing/accurate capability messaging in a future targeted change, not yet implemented. Do not launch another job while current test runs.

### 2026-12-17 — Lippy live image generation PASS in isolated Beta 9

- Owner screenshots show CPU stable-diffusion.cpp server processing 20/20 steps in 174.24 seconds sampling, then Lippy UI “Image saved locally (189 seconds)” and visible generated purple rabbit with sunglasses. Explicit Lippy Generate image from prompt action succeeded using existing local server; 384×384 requested size. Image displayed in app; adapter reported successful local asset write. Earlier Open saved images screenshot showed isolated path `%APPDATA%/SKYNZ Image Integration Test/local-images/image-assets/lippy` (empty while request was still running). Post-generation PNG/metadata files have not yet been independently inspected. Owner need not run this request again.
- Test launcher screenshot confirms original installed files verified unchanged; separate local copy required 1.43 GiB. Qwen2.5:3b chat also responded before image generation; no paid API use. Lippy's text response still incorrectly implies the overall app cannot generate images; capability messaging and intent routing remain targeted future work.
- Next: verify newly saved asset folder and PNG/metadata, then test Designer generated cover and Studio scene generation/import in same isolated copy, followed by safe local engine lifecycle. Production Beta 9 remains untouched; no release or full rebuild.

### 2026-12-17 — Shared clipboard accessibility repair candidate

- Owner reports copy/paste problem across apps; prioritize before beta release. Actual installed and isolated main.cjs removed menus from both main and secondary Electron windows. Likely missing native edit accelerators/context actions, not yet proven sole cause. Studio has no explicit paste handler found. Implemented standard native Edit menu in both window constructors, plus contextual cut/copy/paste/select-all/undo/redo based on edit flags (read-only selection copy only). No renderer clipboard API, extra permission or network call. Visible Edit menu deliberately retained for accessibility. Independent native external apps may still need separate inspection.
- Private `SKYNZ-Clipboard-Test-Fix.zip` (481,942 bytes; SHA256 `a87607523c12882cc359377689782ef91ab61d62f789ecb5c43694805182b147`) updates only the existing isolated image test archive after checking known test and production SHA hashes, refusing running SKYNZ or ambiguous copies, retaining a pre-clipboard backup and verifying original production archive unchanged. No full duplicate or new model. Candidate ASAR 218 entries, only main.cjs changed; remaining 217 exact byte matches. JS/Python syntax, synthetic native menu fixture and ZIP integrity passed. Actual Windows copy/paste testing pending; finish active inference before restart. Test Lippy, Designer, Studio lyrics, embedded tools. Repeat Lippy image preview user screenshot also observed; latest claimed 115s not independently measured. User wants initial five private testers; no new feature scope beyond release fixes. Designer/Studio live generation and lifecycle still pending.

### 2026-12-17 — Studio hands-on beta feedback

- Owner reports captions are present but not synchronized with the song; eye animation/appearance seems worse during informal playback. Owner considers eye issue non-blocking for now. Do not infer a regression cause or a completed caption-alignment feature. Automatic lyric sync and character/eye improvements remain follow-up work, not a reason to rebuild Beta 9.
- Owner was trying clipboard functionality before exploring Studio. Actual clipboard result and whether the repair was successfully applied have not been explicitly confirmed yet. Ask for confirmation; do not rerun tests unnecessarily. Designer/Studio actual shared image generation and engine lifecycle acceptance remain pending.

### 2026-12-17 — Remove Studio synthetic demo for beta

- Owner explicitly requests removing existing sample face and synthetic demo music/lyrics completely; original Gemini-generated initial version did not need a demo. Creator's own uploads or Lippy-generated characters and owner-owned music may be used separately for optional demonstrations, not mandatory bundled assets. No replacement requested now after owner questioned why any demo is needed.
- Staged private `SKYNZ-Studio-No-Demo.zip` (4,457,090 bytes, SHA256 `99476d923b40184b4e3c78cd92427aa677d083ee3a7bce234c42bf737ecc7b78`). Derived from image-integration Studio HTML SHA256 `544eafbd876d53a3f1b66d11a7cf906bbdcf996b9b348048a3c41344dc0d7e57`; candidate SHA256 `a56521e301eefcdb7834fa394d4748c526e7783e300183f70371c87a1201ff65`. Removed Try Demo button, handler, 24-second synthetic WAV generator, Nova canvas singer generator and demo lyrics. Kept normal upload, image generation, playback, captions, recording/export paths and existing legacy demo-character cleanup guard unchanged. Executable Studio scripts syntax checked; ZIP integrity passed. Not installed or runtime-tested on Windows. Include in next consolidated isolated update, no extra manual install during current test.

### 2026-12-17 — Clipboard acceptance PASS (owner confirmation)

- Owner explicitly confirms copy and paste work in the current SKYNZ test session after the clipboard repair handoff and Studio hands-on testing. Record as user-confirmed live copy/paste PASS for the tested workflow. Exact individual app coverage, other shortcuts and independently launched native tools not specified; do not claim all-app acceptance. Retain shared repair for consolidated update; no need to repeat the confirmed test. Resume remaining Creator Designer/Studio image integration, lifecycle and final packaging checks after break. Production Beta 9 remains preserved.

### 2026-12-17 — Owner's remaining beta acceptance and repair list

- **Studio lyrics/captions:** align lyrics to actual vocal timing (not merely evenly distributed lines); owner reports timing display appeared briefly then disappeared. Reproduce with owner-supplied song/lyrics, investigate persistent timing controls/view and verify playback/export synchronization. Do not claim automatic alignment is implemented.
- **Studio image integration:** owner attempted a generation but could not find the requested image. Not PASS; troubleshoot whether request completed or failed, visible status, generated preview, saved PNG/metadata and performer import. Ensure clear progress/result and accessible rediscovery; test actual use in video/export.
- **Creator Designer:** owner has not yet tested making a custom creator page. Test full creator page workflow including local generated cover, preview, draft save/reopen and export. Do not claim completed.
- Retain user-confirmed clipboard PASS. Staged no-demo correction still needs consolidated isolated Windows verification. Eye animation follow-up is non-blocking per owner. Verify optional image server lifecycle before packaging; five private testers initially. No full rebuild, no paid API, no installed production changes without acceptance. Preserve prior tests and assets; resume from this list.

### 2026-12-17 — Post-beta accessibility backlog: personal email attention assistant

- Owner requests a SKYNZ email-tracking feature because scrolling/speech accessibility can miss important messages. Prioritize a read-only, opt-in inbox attention assistant that surfaces actionable messages (earned rewards, payouts, refund notices, deadlines, account warnings, essential correspondence), distinguishes actual benefits from promotional claims and links to original messages. Accessible concise spoken/text digest; deduplicate and track unresolved items/expiry until user marks handled; avoid silently deleting, archiving, redeeming or sending. Use authorized minimal email access and privacy-preserving local storage where possible, not credential capture; no paid API dependency. No personal email details or financial data recorded in public ledger.
- Backlog only after current Beta 9 release tests; not implemented. Owner's immediate release scope remains unchanged.


### 2026-12-17 — Consolidated isolated beta acceptance candidate

- Recovered existing installed-baseline, image test, working clipboard ASAR and no-demo Studio artifacts from the same workspace; did not rebuild Beta 9. Owner reported rabbit shortcut still opens the original Beta 9 as intended; original installation not patched. Existing Lippy generation and clipboard acceptance retained.
- Private saved artifact `SKYNZ-Beta9-Final-Test.zip` (4,946,158 bytes; SHA-256 `d218230f5270856c8114daddfcd0f73db8f2abdae4b18e79bbe5cacd5680797c`). One-click RUN-FINAL-TEST.cmd updates only the existing matching isolated test copy, supports pre/post-clipboard archive, backs up changed files, checks actual original hashes, refuses ambiguous or mismatched copy, launches isolated userData/sessionData. Production untouched; no new model, full copy, paid API or release. Candidate Studio SHA-256 `4a7b5eb888e3f841822d7a2a701090c4e9f58b05646d95d025b9198884d3978e`.
- Caption candidate replaces even-line timing with audio vocal-band-weighted estimated timing for supplied plain lyrics, supports LRC timestamps, repeated tags, offsets and explicit blank gaps, persistent timed-lyrics view and editable timestamps/offset; removes scene-wide caption fallback and preserves generated scenes when lyrics are reapplied. This is NOT true word/phoneme forced alignment or transcription; real mixed-song accuracy remains pending. Existing eyes/face rig unchanged; demo assets removed as previously requested.
- Studio image panel candidate always exposes saved-image directory, clears stale preview during new job, reports completion seconds, and adds explicit Use in selected scene (static image with existing scene camera motion) as well as original performer import. No automatic story or true text-to-video generation. Creator Designer and server lifecycle code from the existing tested-image candidate retained.
- **Verified in workspace:** JS/Python syntax, caption helper unit tests (LRC offsets, repeated timestamps, blank gaps, estimated vocal-band timing, offset), dialog synthetic IPC fixture (preview, selected scene callback, folder, no-scene guard), existing 10 image service tests, exact-original hash fixture for two-file patch, backup, idempotence, mismatched revision refusal, ZIP integrity. Browser preview blocked because local Chromium binary is missing; no native Windows access, actual scene rendering/export, creator cover draft/export, or managed process acceptance in this turn. No claim of release readiness.
- **Next:** owner closes current SKYNZ test window and leaves image server running; extract private final-test ZIP and run RUN-FINAL-TEST.cmd. Test Studio song/lyrics/timing, generated selected scene on canvas and preview/export, then Designer cover/draft/export, then optional managed lifecycle, then approve narrowly scoped production promotion/install and five-person rollout. Do not distribute the isolated patch to beta testers as an installer. No unrelated features until validation.


### 2026-12-18 — Portrait Motion Lab local lip-sync trial (owner report)

- Owner reports the model synchronized speech reasonably, did not handle music usefully, produced broken-sounding English in the tested voice path, and added awkward/twitchy head motion. This is a component trial only, not an accepted replacement or improvement to the existing Music Video Studio. Do not promote this demo into Beta 9.
- Possible reusable pieces are the local portrait setup, face tracking/crop, audio-to-mouth synchronization, and adjustable motion controls. Separate the speech/audio source from lip-sync quality when investigating the broken English; test the face/mouth result against creator-provided vocals and reduce or disable head motion. Review the model's Apache-2.0 license and NOTICE plus each dependency before reuse.
- Next: inspect only the potentially reusable local lip-sync path and compare it against actual singing. Preserve the existing Beta 9 generator, icon, and folders; no new installer or production change based on this trial.
