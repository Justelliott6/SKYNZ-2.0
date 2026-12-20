# SKYNZ Beta 9 — collaborator integration and private testing protocol

Owner direction: 2026-12-15. Preserve the existing working Beta 9 installation. No unnecessary rebuilds, redesigns, credit use, or new public packages.

## Integration contract (locked)
- Treat the original creator-owned Music Video Studio and each collaborator-supplied candidate as an independent application module.
- Preserve the exact submitted source and build separately. Record origin, version, SHA-256, runtime dependencies, licensing and instructions. Obtain collaborator permission for distribution before wider testing. Never commit private source/media to this public repo without specific authorization.
- Do not replace the original UI, simplify artwork, discard functionality, rewrite collaborator code, or introduce extra modes without owner authorization. Integration may modify only the launcher adapter, resource packaging and documented interfaces necessary to connect the unchanged module. If an internal change is genuinely necessary, explain it and obtain owner approval first.
- Test standalone before integrating. Compare candidate and original against the same authorized image and song, using the same vocal-onset reference. Confirm photo import, original workflow, mouth/lip accuracy and no double mouth, neutral lips during intros, seek alignment, export with real audio/video, CPU performance and offline behavior. Document any external services, model downloads, GPU needs or costs; no paid calls without approval.
- The existing generator-only patch is a recovery candidate, not a replacement mandate for a superior approved implementation. If a collaborator's implementation is accepted, package the unchanged module and test just that integration. Do not automatically publish or create a new desktop installer.
- Keep a rollback copy of the installed generator. Apply only an explicitly approved candidate; no edits to unrelated apps, settings or shortcuts.

## Roles and test flow
1. Owner chooses scope and accepted version; protect existing Beta 9.
2. Generator collaborator supplies candidate, demonstration and exact source/build instructions. Owner reports a promising alternate lip-sync demonstration; independent verification pending.
3. Volunteer staff tester independently runs the same agreed test cases on a separate copy, records actual results and the exact artifact hash; no requirement to rebuild.
4. Private tester coordinator maintains an opt-in waiting list and selects a small first wave only after owner approval. No bulk distribution; do not share contact details in this repository.
5. Record all actual results in the private tracker and summarize redacted evidence and next actions in PROJECT_CONTROL.md. Report failures with steps, expected/actual, system, and artifact version. No claim of acceptance from a demo alone.

## Tester feedback template
- Tester ID (private roster), OS, hardware (optional), artifact version/hash.
- Test case: launch, song import, photo import, rig, intro, lip sync/double mouth, seek, replay, export, or separate app launch.
- Expected / actual result; PASS, FAIL, or NOT RUN.
- Short description and reproduction steps. Optional short screen recording with permission; do not include private media, tokens, personal details, or credentials in the public repo.
- Severity: blocker (cannot complete), major (incorrect output), minor (visual/UX).
- Follow-up: fix only reproducible issues; retest affected behavior and record result.

## Budget
Use existing local copies, free tools, existing user credits only for targeted essential work, and volunteer testing. No subscriptions, paid calls, or purchases without specific owner approval. Do not promise a full professional-grade release until it has been accepted. Community Edition is intentionally limited; Control Center quality remains a target, not a verified claim.
