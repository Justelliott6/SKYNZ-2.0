"""Verify bundled CPU engine can answer without Ollama, API keys, or internet."""
from __future__ import annotations
import json
from pathlib import Path
import subprocess
import sys
import time
import urllib.request
import urllib.error

ROOT = Path(__file__).resolve().parents[1] / "build-assets" / "local-ai"
ENGINE = ROOT / "llama-server.exe"
MODEL = ROOT / "skynz-qwen2.5-1.5b-q4_k_m.gguf"
if not ENGINE.is_file() or not MODEL.is_file():
    raise RuntimeError("Offline runtime or model not included")
args = [
    str(ENGINE),"--model",str(MODEL),"--alias","skynz-qwen2.5-1.5b",
    "--host","127.0.0.1","--port","18623","--ctx-size","2048",
    "--threads","2","--n-gpu-layers","0"
]
flags = getattr(subprocess, "CREATE_NO_WINDOW", 0)
log = open(ROOT / "AI-SMOKE-TEST.log", "w", encoding="utf-8")
proc = subprocess.Popen(args,cwd=ROOT,stdout=log,stderr=subprocess.STDOUT,creationflags=flags)
def read(url, payload=None, timeout=10):
    data = json.dumps(payload).encode() if payload is not None else None
    req = urllib.request.Request(url,data=data,headers={"Content-Type":"application/json"})
    with urllib.request.urlopen(req,timeout=timeout) as response:
        return json.loads(response.read().decode("utf-8"))
try:
    deadline = time.monotonic() + 100
    while True:
        if proc.poll() is not None:
            raise RuntimeError("Offline engine stopped unexpectedly")
        try:
            health = read("http://127.0.0.1:18623/health", timeout=3)
            if health.get("status")=="ok":
                break
        except (urllib.error.URLError, TimeoutError):
            pass
        if time.monotonic() > deadline:
            raise RuntimeError("Bundled CPU model did not become ready in 100 seconds")
        time.sleep(1.5)
    model_list = read("http://127.0.0.1:18623/v1/models")
    if not any(m.get("id")=="skynz-qwen2.5-1.5b" for m in model_list.get("data",[])):
        raise RuntimeError("Model alias missing from local server")
    chat = read("http://127.0.0.1:18623/v1/chat/completions",{
       "model":"skynz-qwen2.5-1.5b","stream":False,"max_tokens":36,
       "messages":[{"role":"user","content":"Respond in one word: ready"}]
    },timeout=100)
    answer=chat.get("choices",[{}])[0].get("message",{}).get("content","")
    if not isinstance(answer,str) or not answer.strip():
        raise RuntimeError("Offline Lippy model did not answer")
    print("PASS: bundled Windows CPU model started on localhost and responded to chat.")
finally:
    proc.terminate()
    try:proc.wait(timeout=12)
    except subprocess.TimeoutExpired:proc.kill()
    log.close()
