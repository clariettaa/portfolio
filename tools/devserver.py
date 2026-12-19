"""
Server locale per provare il sito e rigenerare css/tailwind.css.

Uso (dalla cartella del sito):
    python tools/devserver.py
poi apri http://localhost:8123

Rigenerare il CSS di Tailwind (solo se hai aggiunto classi Tailwind nuove):
    apri http://localhost:8123/__tw_build e premi "Salva tailwind.css".
La pagina raccoglie tutte le classi usate nei file HTML/JS, le fa compilare
al CDN di Tailwind e salva il risultato in css/tailwind.css.
"""
import http.server, re, sys, html
from pathlib import Path

ROOT = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent
PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8123

HEADER = (
    "/* Generato da Tailwind (v3.4) con tools/devserver.py: NON modificarlo a mano.\n"
    "   Se aggiungi classi Tailwind nuove nell'HTML: python tools/devserver.py,\n"
    "   apri http://localhost:8123/__tw_build e premi 'Salva tailwind.css'. */\n"
)

SAVE_SCRIPT = """
<button id="save" style="font:16px sans-serif;padding:12px 20px;margin:20px">Salva tailwind.css</button>
<pre id="out" style="font:14px monospace;margin:20px"></pre>
<script>
document.getElementById('save').onclick = async () => {
  const st = [...document.querySelectorAll('style')].find(s => s.textContent.includes('tailwindcss'));
  const out = document.getElementById('out');
  if (!st) { out.textContent = 'CSS non ancora generato, riprova tra un secondo.'; return; }
  out.textContent = await fetch('/__save_tailwind', { method: 'POST', body: st.textContent }).then(r => r.text());
};
</script>"""


def build_page():
    tokens = set()
    for f in ROOT.glob("*.html"):
        for m in re.finditer(r'class="([^"]*)"', f.read_text(encoding="utf-8")):
            tokens.update(m.group(1).split())
    for f in (ROOT / "js").glob("*.js"):
        for m in re.finditer(r"className\s*=\s*'([^']*)'", f.read_text(encoding="utf-8")):
            tokens.update(m.group(1).split())
    tokens |= {"hidden", "flex"}
    divs = "\n".join(f'<div class="{html.escape(t)}"></div>' for t in sorted(tokens))
    return f"""<!DOCTYPE html><html><head><meta charset="utf-8">
<script src="https://cdn.tailwindcss.com"></script></head>
<body><div style="display:none">{divs}</div><p style="font:14px sans-serif;margin:20px">{len(tokens)} classi trovate.</p>{SAVE_SCRIPT}</body></html>"""


class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=str(ROOT), **kw)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def do_GET(self):
        if self.path == "/__tw_build":
            body = build_page().encode()
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        super().do_GET()

    def do_POST(self):
        if self.path != "/__save_tailwind":
            self.send_error(404); return
        n = int(self.headers.get("Content-Length", 0))
        css = self.rfile.read(n)
        (ROOT / "css" / "tailwind.css").write_bytes(HEADER.encode() + css)
        self.send_response(200); self.end_headers()
        self.wfile.write(f"Salvato css/tailwind.css ({len(css) // 1024} KB)".encode())


http.server.ThreadingHTTPServer(("127.0.0.1", PORT), H).serve_forever()
