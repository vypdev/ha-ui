"""Read-only per-pixel check of the archived Home Assistant Demo artwork residual."""

import hashlib
import json
import subprocess
import sys
from pathlib import Path

evidence = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parents[1] / "develop-registry-lab-202612"
evidence = evidence.resolve()
receipt = json.loads((evidence / "receipt.json").read_text())
expected = {entry["path"]: entry["sha256"] for entry in receipt["screenshots"]}


def decode(name):
    path = evidence / "samples" / (name + ".png")
    assert hashlib.sha256(path.read_bytes()).hexdigest() == expected["samples/" + path.name]
    width, height = map(int, subprocess.check_output(
        ["magick", "identify", "-format", "%w %h", str(path)], text=True).split())
    rgba = subprocess.check_output(["magick", str(path), "-depth", "8", "RGBA:-"])
    assert len(rgba) == width * height * 4
    return width, height, rgba


for name in ("chrome-gpu-es-390-dark-detail", "chrome-gpu-es-390-light-detail", "chrome-software-es-390-dark-detail"):
    width, height, native = decode(name + "-native")
    other_width, other_height, installed = decode(name + "-installed")
    assert (width, height) == (other_width, other_height)
    changed = high = artwork_changed = artwork_high = 0
    high_x, high_y = [], []
    for offset in range(0, len(native), 4):
        x, y = (offset // 4) % width, (offset // 4) // width
        delta = max(abs(native[offset + channel] - installed[offset + channel]) for channel in range(4))
        artwork = 335 <= x < 380 and 55 <= y < 105
        changed += delta > 0
        high += delta > 6
        artwork_changed += artwork and delta > 0
        artwork_high += artwork and delta > 6
        if delta > 6:
            high_x.append(x)
            high_y.append(y)
    print(json.dumps({
        "pair": name, "viewport": [width, height], "changed": changed,
        "aboveDelta6": high, "artworkChanged": artwork_changed,
        "artworkAboveDelta6": artwork_high,
        "aboveDelta6Bounds": [min(high_x), min(high_y), max(high_x), max(high_y)] if high else None,
    }))
