"""Inject real JSON data into template.html -> index.html (offline, double-clickable)."""
import json, os
base = r"D:\Lock In\spreads-lab"
tpl = open(os.path.join(base,"template.html"), encoding="utf-8").read()
data = open(os.path.join(base,"data","spreads_data.json"), encoding="utf-8").read()
# guard: escape </script> if present in data (won't be, but safe)
data = data.replace("</script>", "<\\/script>")
html = tpl.replace("__DATA__", data)
out = os.path.join(base,"index.html")
open(out,"w",encoding="utf-8").write(html)
print("WROTE", out, "size_KB:", round(os.path.getsize(out)/1024,1))
