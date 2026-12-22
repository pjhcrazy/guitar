"""弦起 冒煙測試：打開每個頁面、按主要功能，確認沒有 JavaScript 錯誤。

用法（在專案資料夾）：
    pip install playwright && playwright install chromium
    python tests/smoke.py
會自動在本機開一個伺服器，不需要網路（Google 字型會被略過）。
"""
import http.server, threading, functools, os, sys
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VIEWS = ['home', 'practice', 'learn', 'guitar', 'songs', 'chords', 'tools', 'progress', 'prefs', 'help']


def serve():
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass
    h = functools.partial(Quiet, directory=ROOT)
    s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), h)
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return s


def main():
    srv = serve()
    url = f'http://127.0.0.1:{srv.server_port}/'
    errs, fails = [], []

    def check(name, cond):
        print(('  ok   ' if cond else '  FAIL ') + name)
        if not cond:
            fails.append(name)

    with sync_playwright() as p:
        b = p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
        pg = b.new_page(viewport={'width': 1280, 'height': 860})
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
        pg.route('**/fonts.gstatic.com/**', lambda r: r.abort())
        pg.goto(url + '#tools')
        pg.wait_for_timeout(800)

        check('three.js 從自己的網站載入', pg.evaluate('typeof THREE==="object"'))
        for v in VIEWS:
            pg.evaluate(f'location.hash="#{v}"')
            pg.wait_for_timeout(250)
            check(f'頁面 {v} 顯示', pg.evaluate(f'getComputedStyle(document.getElementById("v-{v}")).display!=="none"'))

        # 跟拍換和弦：開麥克風判斷時，「幫我刷」必須被關掉
        pg.evaluate('location.hash="#tools"')
        pg.wait_for_timeout(200)
        pg.evaluate('Chroma.start=async()=>true')
        pg.check('#caCard [data-ca=sound]')
        pg.check('#caCard [data-ca=mic]')
        pg.wait_for_timeout(200)
        check('開麥克風判斷時自動關掉「幫我刷」', pg.evaluate('!document.querySelector("#caCard [data-ca=sound]").checked&&document.querySelector("#caCard [data-ca=sound]").disabled'))
        pg.uncheck('#caCard [data-ca=mic]')
        pg.wait_for_timeout(100)
        check('關掉麥克風後可以再勾「幫我刷」', pg.evaluate('!document.querySelector("#caCard [data-ca=sound]").disabled'))

        # 自動過關：達成條件時只詢問，不直接打勾
        pg.evaluate('''()=>{localStorage.setItem("gq-tuned",JSON.stringify(Date.now()));}''')
        before = pg.evaluate('JSON.parse(localStorage.getItem("gq-done2")||"[]").length')
        pg.evaluate('autoEval()')
        pg.wait_for_timeout(200)
        after = pg.evaluate('JSON.parse(localStorage.getItem("gq-done2")||"[]").length')
        check('自動過關不會直接打勾', before == after)
        check('自動過關會跳出詢問', pg.evaluate('!document.getElementById("nudge").hidden&&!!document.querySelector("[data-autoyes]")'))
        pg.click('[data-autoyes]')
        check('按「會了」才打勾', pg.evaluate('JSON.parse(localStorage.getItem("gq-done2")||"[]").length') == before + 1)

        # 備份：下載後記錄時間
        pg.evaluate('location.hash="#prefs"')
        pg.wait_for_timeout(200)
        with pg.expect_download():
            pg.click('#bkDown')
        check('備份後記住時間', pg.evaluate('!!localStorage.getItem("gq-lastbk")'))

        # 節拍器啟動/停止
        pg.evaluate('Metro.start("t",{bpm:90,beats:4})')
        pg.wait_for_timeout(300)
        check('節拍器能跑', pg.evaluate('Metro.on'))
        pg.evaluate('Metro.stop()')

        # 匯入中文譜
        n = pg.evaluate('''parseSheet("前奏：\\nC   G   Am   F\\n主歌：\\nC        G\\n今天天氣很好\\n", 4, "auto").bars.length''')
        check('中文譜能解析', n >= 4)

        # 切換難度
        pg.evaluate('setLevel("adv")'); pg.wait_for_timeout(150)
        pg.evaluate('setLevel("basic")'); pg.wait_for_timeout(150)
        b.close()

    srv.shutdown()
    print('\nJS 錯誤：', errs or '沒有')
    if errs or fails:
        sys.exit(1)
    print('全部通過')


if __name__ == '__main__':
    main()
