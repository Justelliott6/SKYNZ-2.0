"""Run the existing timing checks on the exact helper string without a recovered HTML file."""
import ast
from pathlib import Path
import subprocess
import tempfile

source = Path(__file__).resolve().parents[1] / "generator-correction"
tree = ast.parse((source / "patch_generator.py").read_text(encoding="utf8"))
helpers = next(ast.literal_eval(node.value) for node in tree.body
               if isinstance(node, ast.Assign) and getattr(node.targets[0], "id", "") == "helpers")
with tempfile.TemporaryDirectory() as work:
    qa = Path(work) / "qa"
    qa.mkdir()
    # The upstream test slices up to this marker in the full bundle.
    (qa / "patched-bundle.js").write_text(helpers + "\nasync function P9(a){}", encoding="utf8")
    subprocess.run(["node", str(source / "timing-tests.cjs")], cwd=work, check=True)
