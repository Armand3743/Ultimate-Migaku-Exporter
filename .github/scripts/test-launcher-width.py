from pathlib import Path
from playwright.sync_api import sync_playwright
source=Path("builds/Ultimate-Migaku-Exporter.user.js").read_text(encoding="utf-8")
css=source.split("styles.innerHTML = \x60",1)[1].split("\x60;\n    document.head.appendChild(styles);",1)[0]
with sync_playwright() as pw:
    browser=pw.chromium.launch(headless=True)
    for width in (320,390,1100,1600):
        page=browser.new_page(viewport={"width":width,"height":800})
        page.set_content('<html><head><style>'+css+'</style></head><body style="margin:0"><main style="width:min(720px,90vw);margin:auto"><div id="mgkExportInline"><button id="mgkFab"><span>Migaku Exporter</span><span>Hold 0.5s · Quick Export</span></button></div><h1>All Decks</h1></main></body></html>')
        native=page.locator("main").bounding_box()
        for selector in ("#mgkExportInline","#mgkFab"):
            actual=page.locator(selector).bounding_box()
            assert abs(actual["width"]-native["width"])<=1,(width,selector,actual,native)
            assert abs(actual["x"]-native["x"])<=1,(width,selector,actual,native)
        page.locator("#mgkFab").hover()
        page.wait_for_timeout(400)
        assert abs(page.locator("#mgkFab").bounding_box()["width"]-native["width"])<=1
        page.close()
    browser.close()
