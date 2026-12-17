"""Combine same-size Edge viewport captures without scaling either image."""
from os import environ
from pathlib import Path

from PIL import Image, ImageDraw

root = Path(environ.get("SNAG_V4_PROOF_DIR", "data/proof/design-v4"))
pairs = root / "pairs"
pairs.mkdir(parents=True, exist_ok=True)
names = []
for reference in sorted((root / "reference").glob("*.png")):
    app = root / "snag" / reference.name
    if not app.exists():
        app = root / reference.name
    if not app.exists():
        continue
    with Image.open(reference) as left, Image.open(app) as right:
        if left.size != right.size:
            raise ValueError(f"Viewport mismatch for {reference.name}: {left.size} and {right.size}")
        width, height = left.size
        image = Image.new("RGB", (width * 2, height + 26), "#111111")
        image.paste(left, (0, 26))
        image.paste(right, (width, 26))
        draw = ImageDraw.Draw(image)
        draw.text((8, 7), f"Reference  |  {reference.stem}", fill="#eeeeee")
        draw.text((width + 8, 7), f"Snag  |  {app.stem}", fill="#eeeeee")
        image.save(pairs / reference.name)
        names.append(reference.name)
print(f"Saved {len(names)} side-by-side pairs.")
