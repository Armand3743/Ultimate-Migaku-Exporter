"""Capture actual bundled note-type templates with invented demo content.
Browser preview, not a live Anki/add-on integration test. No network or personal data.
"""
import json
import re
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[2]
source = (root / "builds/Ultimate-Migaku-Exporter.user.js").read_text(encoding="utf-8")
line = next(line for line in source.splitlines() if line.startswith("const OFFICIAL_MIGAKU_MODELS_JSON = "))
model = next(iter(json.loads(json.loads(line.split(" = ", 1)[1].rstrip(";"))).values()))
assert model["name"] == "Migaku Japanese"
template = model["tmpls"][0]
fields = {f["name"]: "" for f in model["flds"]}
fields.update({
    "Sentence": "毎日、日本語を勉強しています。",
    "Translation": "I study Japanese every day.<br><b>[every day]</b> [Japanese] [study]",
    "Target Word": "勉強",
    "Definitions": "べんきょう<br>study; learning",
    "Reading": "べんきょう",
    "Example Sentences": "図書館で勉強する。",
    "Notes": "{勉強する — to study [plain text].<br><br>Normal spaces stay intact.}",
})
token = re.compile(r"\{\{([#^/]?)([^{}]+)\}\}")
def render(text, values):
    stack = []
    output = []
    pos = 0
    active = True
    for match in token.finditer(text):
        if active:
            output.append(text[pos:match.start()])
        mode, name = match.groups()
        if mode in ("#", "^"):
            stack.append((name, active))
            active = active and (bool(values.get(name)) if mode == "#" else not bool(values.get(name)))
        elif mode == "/":
            old_name, active = stack.pop()
            assert old_name == name
        elif active:
            output.append(values.get(name.split(":")[-1], ""))
        pos = match.end()
    assert not stack
    if active:
        output.append(text[pos:])
    return "".join(output)

out = root / "docs/screenshots/anki"
out.mkdir(parents=True, exist_ok=True)
with sync_playwright() as pw:
    browser = pw.chromium.launch(headless=True)
    for mode in ("sentence", "vocabulary"):
        values = {**fields, "Is Vocabulary Card": "1" if mode == "vocabulary" else ""}
        for side, key in (("front", "qfmt"), ("back", "afmt")):
            page = browser.new_page(viewport={"width": 480, "height": 720}, device_scale_factor=1, reduced_motion="reduce")
            page.route("**/*", lambda route: route.abort())
            body = render(template[key], values)
            page.set_content('<!doctype html><html lang="ja"><head><meta charset="utf-8"><style>'+model["css"]+'</style></head><body class="card nightMode"><main class="container"><div id="qa">'+body+'</div></main></body></html>', wait_until="load")
            page.locator(".migaku-card").wait_for(state="visible")
            page.evaluate("document.fonts.ready")
            page.wait_for_timeout(500)
            expected = "毎日" if mode == "sentence" or side == "back" else "勉強"
            assert expected in page.locator(".migaku-card").inner_text()
            if side == "back":
                notes = page.locator(".migaku-card-notes .field")
                assert notes.is_visible()
                assert "勉強する — to study [plain text]." in notes.inner_text()
                assert "Normal spaces stay intact." in notes.inner_text()
                assert "{" not in notes.inner_text() and "}" not in notes.inner_text()
                assert notes.locator("ruby, .word").count() == 0
                translation = page.locator("#migaku-card-translation")
                original = translation.inner_html()
                page.locator(".migaku-translation-toggle").click()
                assert translation.is_visible()
                assert translation.inner_html() == original
                assert translation.locator(".migaku-gloss-gap").count() == 0
                assert "[every day] [Japanese] [study]" in translation.inner_text()
            page.screenshot(path=str(out / f"{mode}-{side}.png"), animations="disabled")
            page.close()
    browser.close()

gallery = """<div align="center">

| Sentence · front | Sentence · back |
| :---: | :---: |
| <img src="docs/screenshots/anki/sentence-front.png" alt="Sentence reading card front" width="300"> | <img src="docs/screenshots/anki/sentence-back.png" alt="Sentence reading card back" width="300"> |
| **Vocabulary · front** | **Vocabulary · back** |
| <img src="docs/screenshots/anki/vocabulary-front.png" alt="Vocabulary reading card front" width="300"> | <img src="docs/screenshots/anki/vocabulary-back.png" alt="Vocabulary reading card back" width="300"> |

</div>

<sub>Browser captures of the actual v1.0.0 bundled Anki template using synthetic Japanese examples, without personal data or media. These are template previews, not live Anki screenshots; rendering and add-on controls may differ by device.</sub>
"""
readme = root / "README.md"
text = readme.read_text(encoding="utf-8")
anchor = "<!-- anki-preview-gallery -->"
if anchor in text:
    readme.write_text(text.replace(anchor, gallery), encoding="utf-8")
