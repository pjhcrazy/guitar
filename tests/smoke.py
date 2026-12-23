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


        # ===== 換和弦單字卡 =====
        pg.evaluate('location.hash="#progress"'); pg.wait_for_timeout(200)
        pg.evaluate('done.splice(0,done.length,...LS.map((l,i)=>i).filter(i=>i<16));store.set("gq-done2",done)')
        pool = pg.evaluate('cardPool().length')
        check('學過和弦後有單字卡可練', pool >= 2)
        pg.evaluate('coachTR("C","G",10)')
        check('一分鐘只換 10 次 → 0 級、今天再練', pg.evaluate('CARDS["C|G"].b===0&&CARDS["C|G"].due===today()'))
        pg.evaluate('coachTR("Am","Em",45)')
        check('換 45 次 → 升 2 級', pg.evaluate('CARDS["Am|Em"].b===2'))
        pg.evaluate('coachTR("Am","Em",45)')
        check('同一天不會重複升級', pg.evaluate('CARDS["Am|Em"].b===2'))
        plan = pg.evaluate('coachPlan(4)')
        check('今日練習挑 1～3 組、時間加起來 4 分鐘', 1 <= len(plan) <= 3 and abs(sum(x['min'] for x in plan) - 4) < 1e-6)
        check('最弱的 C↔G 被挑到', any(x['k'] == 'C|G' for x in plan))
        pg.evaluate('renderProgress()')
        check('紀錄頁有熟練度表', pg.evaluate('document.querySelectorAll("#cardTable tbody tr").length') >= 2)
        # 跟拍換和弦：麥克風自動評分
        r = pg.evaluate("""coachCA({mic:true,seq:['D','G'],bpm:60,every:4,res:[{ok:true},{ok:true},{ok:false},{ok:false},{ok:false},{ok:false}]})""")
        check('跟拍換和弦用麥克風結果評分', r and pg.evaluate('CARDS["D|G"].b===0'))

        # ===== 目標歌 =====
        pg.evaluate('setTarget("twinkle");curSong="twinkle";location.hash="#songs"'); pg.wait_for_timeout(300)
        pg.evaluate('renderSongs()'); pg.wait_for_timeout(200)
        check('歌曲頁顯示目標歌路線', pg.evaluate('!!document.querySelector(".tgt .route")'))
        check('第一關預設 60% 速度、全部伴奏', pg.evaluate('document.querySelector("[data-sp=speed]").value==="0.6"&&document.querySelector("[data-sp=acc]").value==="full"'))
        pg.evaluate('tgtAsk(document.getElementById("songPanel"),allSongs().find(s=>s.id==="twinkle"),{loop:null,speed:.6,acc:"full"})')
        pg.click('[data-tgtpass="1"]'); pg.wait_for_timeout(300)
        check('跟得上 → 進第二關（80%、只彈低音）', pg.evaluate('TGT.stage===1&&document.querySelector("[data-sp=acc]").value==="bass"'))
        pg.evaluate('document.querySelector("[data-sp=acc]").value="click";document.querySelector("[data-sp=acc]").dispatchEvent(new Event("change"))')
        pg.click('[data-sp=play]'); pg.wait_for_timeout(1500)
        check('只給拍子時能播放', pg.evaluate('SP.on&&SP.acc==="click"'))
        pg.click('[data-sp=play]')
        sp = pg.evaluate('sessPlan().map(g=>g.d)')
        check('今日練習跟著目標歌排', any('目標歌' in d for d in sp))

        # ===== 今日練習：換和弦分組自動切換 =====
        pg.evaluate('location.hash="#practice"'); pg.wait_for_timeout(300)
        pg.evaluate('renderSessIdle()'); pg.click('#sessGo'); pg.wait_for_timeout(200)
        k = pg.evaluate('Sess.segs.findIndex(g=>g.k==="change")')
        pg.evaluate(f'sessEnter({k})'); pg.wait_for_timeout(200)
        n = pg.evaluate('Sess.segs[Sess.i].pairs.length')
        check('換和弦那段顯示今天的組合', pg.evaluate('document.querySelectorAll("#sessPairs>span").length') == n)
        if n > 1:
            pg.evaluate('Sess.left=Sess.segs[Sess.i].pairs.slice(1).reduce((a,p)=>a+p.min*60,0)-1'); pg.wait_for_timeout(500)
            check('時間到自動換下一組', pg.evaluate('document.querySelector("#sessPairs>span.on")===document.querySelectorAll("#sessPairs>span")[1]'))

        # ===== 吉他遙控：用模擬的聲音測 =====
        pg.evaluate("""()=>{const c=ctx();window.FAKE=c.createGain();Mic.src=FAKE;
          window.tone=(fs,dur)=>{const t=c.currentTime;fs.forEach(f=>{const o=c.createOscillator(),g=c.createGain();o.type='sawtooth';o.frequency.value=f;
            const lp=c.createBiquadFilter();lp.frequency.value=1500;g.gain.setValueAtTime(.25/fs.length,t);g.gain.linearRampToValueAtTime(.12/fs.length,t+dur);g.gain.linearRampToValueAtTime(0,t+dur+.05);
            o.connect(lp).connect(g).connect(FAKE);o.start(t);o.stop(t+dur+.1)})}}""")
        pg.evaluate('Remote.start()'); pg.wait_for_timeout(200)
        i0 = pg.evaluate('Sess.i')
        pg.evaluate('tone([130.81,164.81,196,261.63],3)'); pg.wait_for_timeout(3300)
        check('刷 C 和弦不會觸發', pg.evaluate('Sess.i') == i0)
        pg.evaluate('tone([82.41,123.47,164.81,196,246.94,329.63],3)'); pg.wait_for_timeout(3300)
        check('刷 Em（含低音 E 和高音 e）不會觸發', pg.evaluate('Sess.i') == i0 and not pg.evaluate('Remote.arm'))
        pg.evaluate('SP.on=true;SP.acc="full"')
        check('網站放伴奏時遙控暫停', '伴奏' in pg.evaluate('Remote.blocked()'))
        pg.evaluate('SP.on=false')
        pg.evaluate('tone([82.41],3.2)'); pg.wait_for_timeout(1300)
        check('彈低音 E → 出現倒數', pg.evaluate('!!Remote.arm&&Remote.arm.k==="next"'))
        pg.wait_for_timeout(1800)
        check('倒數完 → 下一段', pg.evaluate('Sess.i') == i0 + 1)
        pg.wait_for_timeout(2600)
        pg.evaluate('tone([329.63],2.6)'); pg.wait_for_timeout(2900)
        check('彈高音 e → 暫停', pg.evaluate('Sess.on&&Sess.paused'))
        pg.evaluate('sessPause()'); pg.wait_for_timeout(1500)
        i1 = pg.evaluate('Sess.i')
        pg.evaluate('tone([82.41],1.1)'); pg.wait_for_timeout(1000)
        pg.evaluate('tone([110,164.81,220,277.18],1.5)'); pg.wait_for_timeout(2200)
        check('倒數中刷別的和弦 → 取消', pg.evaluate('Sess.on') and pg.evaluate('Sess.i') == i1)
        pg.evaluate('sessFinish(false)')
        check('結束練習時關掉遙控', not pg.evaluate('Remote.on'))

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
