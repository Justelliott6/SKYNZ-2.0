# SKYNZ Beta — Locked production checks (2026-12-15)

This document records the owner's approved constraints. It is a release gate, not authorization to redesign.

## Scope and priorities
1. The packaged Creator Control Center must show FGM Shield, the **existing** Affiliate Finder, Music Video Studio, Creator Designer, AudioMass/mastering, and OBS as runnable tools when their actual files are installed. Do not substitute static demos or simply change a "Pending" label to "Ready".
2. Verify each component in an actual Windows packaged build and record a launch/result, not only an existence check.
3. Mastering must import, process, and export audio without losing output.
4. **Latest owner correction (December 15, 2026, supersedes the earlier six-mode generator instruction):** restore the exact original image-based Community Edition Music Video Studio previously shared with the group; remove the later stick-figure replacement and its extra modes. Preserve original photo/audio import, face rig, stage, timed lyrics and recording controls. Add only intro/vocal-start timing and mouth synchronization correction. Keep the rest of the working Beta 9 installation unchanged. See `desktop-beta/generator-correction/README.md`. This is not authorization to build a new installer or publish a release.
5. Preserve the current simple Beta dashboard until core tools work. The Creator Designer should eventually be capable of visually rich pages; that is a separate upgrade after functionality is verified.
6. Do not include the unwanted DAW or standalone visualizer.
7. OBS must not launch a second instance if an existing one is detected; preserve the user's OBS configuration, streams and recordings.

## STRICT rabbit visual asset rule
- The exact rabbit image explicitly supplied and approved by the owner on December 15, 2026 is the **sole authorized rabbit design** for all SKYNZ visual surfaces.
- No alternate, generic, AI-recreated, simplified, emoji, line-drawn, or placeholder rabbit is authorized.
- Do not assume the repository's small `assets/skynz-rabbit.png` is the owner's approved image. It has NOT been matched against the owner's latest supplied reference.
- Until the authorized artwork is imported and visually verified, use **no rabbit graphic** in any changed/loading/buffering UI. Do not replace an existing valid owner-provided rabbit icon with an unverified source.
- Future loading/buffering animations should use this exact artwork and maintain reduced-motion and accessible-text fallbacks; do not implement fake animation with a different rabbit.
- Include the locked Easter eggs only once verified, never as replacements for functioning features.

## Security and testing
- Preserve existing private accounts, local files, app installations and credentials. Do not automatically uninstall or overwrite them.
- Keep source and original owner files intact. Work in isolated branches; no automatic 50-person release and no public upload.
- For every new package: inspect the final packaged resources, run a Windows install/uninstall smoke test, verify app launches, verify export/import, check loading art visually, and compare the visual design with the currently approved generator.
- Never claim production-ready from CI "success" alone. Owner acceptance is required before expanding to 50 testers.

## Latest integration rule — preserve contributor code
- Owner directs that collaborator-supplied generator implementations remain intact. Work on a separate copy, never rewrite or redesign as part of integration. Modify only necessary launcher/packaging interfaces; obtain explicit approval before changes inside the independent app.
- Follow `desktop-beta/BETA-TEST-PROTOCOL.md` for candidate comparison, volunteer testing, opt-in tester intake, budget restraint, rollback and owner acceptance. Preserve Beta 9 and do not distribute automatically.
