"""Create a Windows multi-resolution .ico from the owner-approved transparent SKYNZ rabbit artwork.
Requires Pillow on the GitHub Windows builder. No network, API keys, or user data."""
from pathlib import Path
import sys
from PIL import Image
if __name__ == "__main__":
    src = Path(sys.argv[1])
    out = Path(sys.argv[2])
    if not src.is_file(): raise SystemExit("Missing SKYNZ rabbit logo source: "+str(src))
    image = Image.open(src).convert("RGBA")
    if image.width != image.height: raise SystemExit("SKYNZ icon source must be square")
    out.parent.mkdir(parents=True, exist_ok=True)
    image = image.resize((256,256), Image.Resampling.LANCZOS)
    image.save(out,format="ICO",sizes=[(16,16),(24,24),(32,32),(48,48),(64,64),(128,128),(256,256)])
    if not out.is_file() or out.stat().st_size < 1024: raise SystemExit("Icon was not created")
    print("Created SKYNZ rabbit Windows desktop icon:",out)
