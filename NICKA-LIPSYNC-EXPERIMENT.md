# Nicka — SKYNZ Music Video Studio lip-sync experiment

This branch was created **from the original offline Music Video Studio** specifically for Nicka's optional lip-sync improvements. It is deliberately separate from the free-giveaway baseline:

- Original unchanged: [feature/offline-video-studio-dancing-logo](https://github.com/Justelliott6/SKYNZ-2.0/tree/feature/offline-video-studio-dancing-logo)
- Experiment branch: `feature/nicka-lipsync-experiment`
- Main component: `frontend/src/pages/OfflineVideoStudio.jsx`
- Preserved modes: Dancing Logo, Normal, Comedy, Silhouette, Cartoon + Lights, Comedy Silhouette.

## What the code currently does
The cartoon mouth is rendered using a canvas ellipse whose width/height follow the audio `beat` amplitude. That's a visual audio-reaction effect, **not phoneme-based lip sync**. Separate potential issues: sound-to-visual timing offset, drift in WebM export, and lack of phoneme/viseme mapping.

## Requested evaluation
1. Reproduce lip movement with owned speech and singing test clips, including exported WebM audio.
2. Measure timestamp offset and any drift at 0, 30, and 60 seconds.
3. Improve audio-timeline timing and smooth amplitude response **without** changing the baseline free version.
4. True phoneme/viseme alignment is optional and must be CPU-friendly, local/offline, and proven; never promise it without evidence.
5. Return before/after clips plus steps, test results, and a pull request/diff. Keep all existing video modes and export functionality.

**No cloud uploads, paid APIs, subscriptions, or new data collection. Do not copy SKYNZ's private Affiliate Finder source into this public branch.** The user will decide whether any new behavior belongs in a later release.
