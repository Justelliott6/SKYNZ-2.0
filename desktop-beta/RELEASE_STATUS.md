# SKYNZ Desktop Beta — Release Readiness (December 14, 2026)

This file records the **truthful** state of the beta for the 50 invited testers and the 250-person waiting list. The owner should not have to re-assemble project history.

## Installer and branding
- Windows x64 Electron/NSIS installer is compiled by GitHub Actions on branch `beta/desktop-suite-2026-12-14`.
- `createDesktopShortcut=true`, `createStartMenuShortcut=true`, `shortcutName=SKYNZ`.
- The original branded rabbit artwork was recovered from owner-owned SKYNZ files; the generated multi-size Windows .ico is used by the application, the installer and both shortcuts.
- Beta .7 icon build is pending proof from a successful Windows CI run; **do not claim installed icon until tested**.

## Current application matrix
| Component | Current implementation | Outside-tester readiness |
|---|---|---|
| Control Center | Electron desktop window, actual SKYNZ interface | Requires clean Windows UI/shortcut launch test |
| FGM Shield | Local FastAPI reconstruction frozen by PyInstaller, private SQLite database | Built, needs install/runtime tests; not original Emergent complete platform |
| Music Video Studio | Recovered React source compiled as standalone, offline media | Built; confirm all six modes and full audio/WebM export on Windows |
| Music modes | Dancing Logo, Normal, Comedy, Silhouette, Cartoon + Lights, Comedy Silhouette | Found in source; test on device; not text-to-video AI |
| Affiliate Finder | Original owner-supplied v0.1 ZIP recovered; source tested; launch wiring exists | **Not in public GitHub-built installer**; compile and inject privately. Keep original source private |
| OBS Control | Local OBS WebSocket v5 connector for scenes, record and stream start/stop | Bundled controller only; OBS Studio is NOT bundled, output/stream destinations require local configuration |
| Lippy | Local Ollama autodetection and real chat with installed model | Works only if Ollama + model already available; **one-download no-model setup not complete** |
| AI Designer, AudioMass/mastering and SFX, other approved SKYNZ apps | Planned, some sources/legacy concepts identified | **Not compiled or verified into current installer** |
| Platform login/minting | Future integration reserved | Not active in offline beta |

Excluded: unwanted DAW and standalone music visualizer.

## Distribution gate
Do not hand out the internal unsigned installer as the full all-apps beta.

Before inviting the full 50:
1. Prove SKYNZ rabbit icon and desktop shortcut work on a clean Windows 10/11 x64 machine.
2. Verify launcher startup, upgrade/uninstall safety, offline behavior and persistence.
3. Test FGM Shield, Affiliate Finder, Music Video Studio full audio + export and OBS locally. Show honest disabled status for unbundled apps.
4. Determine actual clean-PC model setup strategy, or explicitly publish that a preinstalled model is required.
5. Check accessibility with Narrator, keyboard navigation and screen scale.
6. Check binary hash, reputation/signing, and a trusted distribution channel.
7. Conduct a small installation sanity check before sending to the 50 invited testers; retain the 250-person waiting list until the beta is stable.

Tester data handling: optional feedback JSON is saved locally; no automatic uploads or collection of passwords. Never put model/private credentials into public GitHub or the package. Keep owner originals/backups unchanged.

Development status: [GitHub draft PR #6](https://github.com/Justelliott6/SKYNZ-2.0/pull/6).