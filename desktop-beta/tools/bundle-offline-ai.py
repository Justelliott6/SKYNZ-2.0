"""Stage a pinned offline Qwen model + CPU llama.cpp engine for the SKYNZ Windows installer.
This runs on the trusted Windows CI builder, NEVER on the tester's first launch.
No GPU, account, model pull, subscription or network call is required on tester PCs.
"""
from __future__ import annotations
import hashlib
import json
import os
from pathlib import Path
import shutil
import tempfile
import time
import urllib.request
import zipfile

from huggingface_hub import hf_hub_download

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "build-assets" / "local-ai"
OUT.mkdir(parents=True, exist_ok=True)
LLAMA_VERSION = "b13269"
LLAMA_URL = ("https://github.com/ggml-org/llama.cpp/releases/download/"
             "b13269/llama-b13269-bin-win-cpu-x64.zip")
LLAMA_SHA256 = "a3e2427a5b3ad338328836e5a1567b3b93a0ac03a80551a3dc129255c45e5a8a"
QWEN_REPO = "Qwen/Qwen2.5-1.5B-Instruct-GGUF"
QWEN_REVISION = "91cad51170dc346986eccefdc2dd33a9da36ead9"
QWEN_FILENAME = "qwen2.5-1.5b-instruct-q4_k_m.gguf"
MODEL_TARGET = OUT / "skynz-qwen2.5-1.5b-q4_k_m.gguf"

def sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as inp:
        for block in iter(lambda: inp.read(8 * 1024 * 1024), b""):
            h.update(block)
    return h.hexdigest()

def download(url: str, dest: Path):
    for attempt in range(3):
        try:
            request = urllib.request.Request(url, headers={"User-Agent":"SKYNZ-Beta-Packager/1.0"})
            with urllib.request.urlopen(request, timeout=180) as stream, open(dest, "wb") as file:
                shutil.copyfileobj(stream, file, 4 * 1024 * 1024)
            return
        except Exception:
            dest.unlink(missing_ok=True)
            if attempt == 2:
                raise
            time.sleep(4 * (attempt + 1))

with tempfile.TemporaryDirectory(prefix="skynz-llama-") as td:
    zip_path = Path(td) / "llama-cpu.zip"
    download(LLAMA_URL, zip_path)
    actual = sha256(zip_path)
    if actual != LLAMA_SHA256:
        raise RuntimeError("llama.cpp CPU download checksum mismatch: " + actual)
    # Pinned checksum verifies this archive's binary contents.
    unpack = Path(td) / "unpacked"
    with zipfile.ZipFile(zip_path) as archive:
        for member in archive.infolist():
            candidate = (unpack / member.filename).resolve()
            if not candidate.is_relative_to(unpack.resolve()):
                raise RuntimeError("Unsafe ZIP path detected")
        archive.extractall(unpack)
    servers = list(unpack.rglob("llama-server.exe"))
    if len(servers) != 1:
        raise RuntimeError(f"Expected 1 llama-server.exe, found {len(servers)}")
    for binary in servers[0].parent.iterdir():
        if binary.is_file():
            shutil.copy2(binary, OUT / binary.name)
    if not (OUT / "llama-server.exe").is_file():
        raise RuntimeError("Portable CPU inference server was not staged")

model_path = Path(hf_hub_download(
    repo_id=QWEN_REPO,
    filename=QWEN_FILENAME,
    revision=QWEN_REVISION,
    local_dir=str(OUT),
    token=False
))
if model_path.stat().st_size < 700 * 1024 * 1024:
    raise RuntimeError("Qwen model download unexpectedly small")
with open(model_path, "rb") as model:
    if model.read(4) != b"GGUF":
        raise RuntimeError("Qwen model is not a GGUF file")
model_path.replace(MODEL_TARGET)
license_source = Path(hf_hub_download(
    repo_id=QWEN_REPO,
    filename="LICENSE",
    revision=QWEN_REVISION,
    local_dir=str(OUT),
    token=False
))
license_source.replace(OUT / "QWEN-APACHE-2-LICENSE.txt")
download("https://raw.githubusercontent.com/ggml-org/llama.cpp/b13269/LICENSE",
         OUT / "LLAMA-CPP-MIT-LICENSE.txt")
(OUT / "SOURCE-NOTICES.txt").write_text(
    "SKYNZ bundled offline AI\n"
    "CPU engine: llama.cpp " + LLAMA_VERSION + " (MIT)\n"
    "https://github.com/ggml-org/llama.cpp/releases/tag/" + LLAMA_VERSION + "\n"
    "Model: " + QWEN_REPO + "@" + QWEN_REVISION + " (Apache 2.0)\n"
    "https://huggingface.co/" + QWEN_REPO + "\n"
    "Model file: " + QWEN_FILENAME + " (Q4_K_M)\n"
    "No external API keys or first-launch downloads.\n",
    encoding="utf-8"
)
manifest = {
    "runtime": LLAMA_VERSION,
    "runtime_archive_sha256": LLAMA_SHA256,
    "model_repo": QWEN_REPO,
    "model_revision": QWEN_REVISION,
    "model": MODEL_TARGET.name,
    "model_bytes": MODEL_TARGET.stat().st_size,
    "model_sha256": sha256(MODEL_TARGET),
}
(OUT / "AI-SOURCE-MANIFEST.json").write_text(
    json.dumps(manifest, indent=2) + "\n", encoding="utf-8"
)
print(f"SKYNZ one-download offline AI staged; model size {MODEL_TARGET.stat().st_size:,} bytes")
print("Model SHA256:",manifest["model_sha256"])
