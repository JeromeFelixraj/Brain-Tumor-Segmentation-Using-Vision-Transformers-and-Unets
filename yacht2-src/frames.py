from playwright.sync_api import sync_playwright
from PIL import Image
import io,time
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox","--no-proxy-server","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
    g=b.new_page(viewport={"width":1280,"height":720});g.set_default_timeout(300000);g.goto("http://127.0.0.1:9961/?still&dpr=1&hi");g.wait_for_function("document.documentElement.classList.contains('ready')");g.wait_for_timeout(4000)
    g.add_style_tag(content="header,main,footer,#rail,.pin{visibility:hidden!important}")
    g.evaluate("for(const k of ['hero','map','cove']){__SH[k].o=[0,0];__SH[k].m=[0,0]}")
    sv=lambda n:Image.open(io.BytesIO(g.screenshot(type="png"))).convert("RGB").save(f"/home/claude/live/pub/f/{n}.webp",quality=74,method=5)
    t=time.time()
    for i in range(60):
        g.evaluate(f"__shot({0.5*i/59},{3+i*.06})");sv(f"d{i:02d}")
    print(time.time()-t)
    for i in range(64):
        g.evaluate(f"Object.assign(__map,{{la:22,lo:{-72+i*2.6},d:2.45}});__shot(9,3)");sv(f"m{i:02d}")
    print(time.time()-t);b.close()
