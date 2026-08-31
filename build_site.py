"""Build shared assets for the multi-page Spreads Lab site.
Generates assets/data.js (window.SPREADS_DATA) from data/spreads_data.json.
Offline-safe: plain script assignment, no fetch/CORS."""
import json, os
base = r"D:\Lock In\spreads-lab"
os.makedirs(os.path.join(base, "assets"), exist_ok=True)
data = open(os.path.join(base, "data", "spreads_data.json"), encoding="utf-8").read()
out = os.path.join(base, "assets", "data.js")
with open(out, "w", encoding="utf-8") as f:
    f.write("/* auto-generated from data/spreads_data.json — do not edit */\n")
    f.write("window.SPREADS_DATA = ")
    f.write(data)
    f.write(";\n")
print("WROTE", out, "size_KB:", round(os.path.getsize(out)/1024,1))
