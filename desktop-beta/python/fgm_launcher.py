"""Local-only FGM Shield entry point for PyInstaller. The existing FGM source is copied at build time."""
import uvicorn
from server import app
if __name__ == "__main__":
    uvicorn.run(app, host="127.0.0.1", port=8090, log_level="warning")
