# Beta 9 — generator-only correction (2026-12-15)

Status: **private repair candidate, not installed or accepted on Windows**. Owner confirms the remainder of Beta 9 works. Do not rebuild the launcher, remove working applications, create a new installer, or change the approved desktop icon. This owner correction supersedes the earlier six-mode generator requirement: restore the original Community Edition UI and drop the later replacement generator's extra modes. Preserve the original studio controls, local media workflow, and existing unmodified optional face mesh. No paid APIs.

## Recovery and reproduction

Exact private artifact retained in the owner's Working SKYNZ Library:
- SKYNZ-Beta9-Generator-Correction.zip (4,573,926 bytes; SHA-256 27406916aa7cecce74e551417c07f2e8481d4d8df4f928ca6a65c5b89ec3e726)
- Original archived inputs: SKYNZ-Studio.zip, SHA-256 85fbbbe96874059618db1442c68a1b24f032ffb2aa6636990b56f54e9832c7f3; and SKYNZ-Original-Generator-Design-Preview.html, matching original OPEN-SKYNZ.html SHA-256 ebc7d3fd941a203550207af620c3e8476397f094226aa7823517b553eaa23248.
- Corrected OPEN-SKYNZ.html SHA-256 9e47b206e2d8fdefd4e9388238ddf78425432e1f89e03d1a1b7a0e8b2d2d91bd.

The repository is public; original app bundle, generated replacement HTML and archived media/notices are retained in the owner's private Library instead of publishing the full package. Recover by filename in the Library; do not make the owner resend it. The patch source, precise operator instructions, tests, hashes and verification record are versioned here. Reproduce without new dependencies using:

```sh
python patch_generator.py /path/to/original/OPEN-SKYNZ.html /path/to/output/OPEN-SKYNZ.html
```

The script refuses a mismatched input. Keep the original license notices with the replacement. For helper tests, extract the last inline script to `qa/patched-bundle.js`, run `node --check qa/patched-bundle.js`, then `node timing-tests.cjs` from that directory's parent (this folder).

## Apply

Read APPLY-TO-BETA9.txt. Resolve the installed Beta 9 launcher target and the actual Music Video Studio path before replacing only the generator HTML and notices. Back up and verify the prior files; preserve the existing shortcut and other apps. Do not mistake original browser demo for native installed acceptance.

## Acceptance still required

Actual portrait and song import; face rig; visual mouth alignment including intro gate / offset; exported WebM with audio and video, native launcher opening the corrected studio. Real mixed-track lip timing is an audio-driven approximation, not neural phoneme alignment. No new release or full-installer build requested.
