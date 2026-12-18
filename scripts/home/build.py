#!/usr/bin/env python3
"""Writes the landing pages: home.html (English) and home-zh.html (Cantonese) from one template.

Edit the template or the strings here, then run:  python3 scripts/home/build.py
The hero map (scripts/home/map.html) is the Island Line map drawing from the design mockups.
No build step for the site itself: the two HTML files are committed and served as they are.
"""
import json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
HERE = os.path.dirname(os.path.abspath(__file__))
MAP = open(os.path.join(HERE, 'map.html'), encoding='utf8').read()
FONTS = '\n'.join(l for l in open(os.path.join(ROOT, 'index.html'), encoding='utf8').read().split('\n') if l.startswith('@font-face{font-family:Inter'))
STORE = 'https://apps.apple.com/us/app/spotted-in-places-to-go/id6828702049'

def mark(px, bg='#FFFFFF'):
    return (f'<svg class="mk" width="{px}" height="{px}" viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" rx="23" fill="{bg}"/>'
            '<path d="M70 26H43a12 12 0 0 0 0 24h14a12 12 0 0 1 0 24H30" stroke="#1B3DB8" stroke-width="11" fill="none" stroke-linecap="round"/>'
            '<circle cx="70" cy="26" r="9" fill="#FFC425" stroke="#10183F" stroke-width="3.5"/><circle cx="30" cy="74" r="9" fill="#FFFFFF" stroke="#10183F" stroke-width="4.5"/></svg>')

ARROW = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'
CHECK = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>'
SHARE = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12v7h16v-7M12 3v13M7 8l5-5 5 5"/></svg>'
APPLE = '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16 3c0 2-1.6 3.6-3.4 3.6C12.4 4.7 14 3 16 3zM12.3 7.6c1 0 2-.7 3.3-.7 2.4 0 3.4 1.7 3.4 1.7s-1.9 1-1.9 3.4c0 2.8 2.5 3.7 2.5 3.7s-1.7 4.9-4.1 4.9c-1.3 0-1.7-.8-3.2-.8s-2 .8-3.2.8C6.8 20.6 4 16 4 12.4 4 9 6.2 7.3 8.3 7.3c1.4 0 2.6.9 3.3.9z"/></svg>'

EN = dict(
    lang='en', path='/', other='/zh', other_lang='zh-HK', other_label='中文',
    title='Spotted In · Your saved posts, turned into plans',
    desc='Share a TikTok, Reel or Threads post. Spotted In finds the place, pins it on your map with the nearest station and saves what to order. Free on iPhone and the web.',
    og='Every spot from your feed on one map, with the nearest station and what to order. Plan the day and go with friends.',
    nav=['How It Works', 'Cities', 'Friends', 'Support'], open_web='Open The Web App', home_label='Spotted In home', main_nav='Main',
    kicker='Live In 11 Cities · English And 廣東話',
    h1='Your Saved Posts, Turned Into Plans.',
    lede='Share a TikTok, a reel or a Threads post.<br>Spotted In pins every place in it, with the nearest station, when it’s open and what your friends thought.',
    appstore='Download On The App Store', play='Google Play is coming soon.',
    how_h='From Your Feed To Your Table.', how_s='Three taps. No copying addresses.',
    c1='Share It', c1s='Tap share on any post and pick Spotted In.', post_cap='“new la cabra location in chelsea”',
    c2='Spot It', c2s='AI reads the caption and watches the video, then pins every place.',
    c3='Go', c3s='Get there by subway, or plan a whole day with friends.',
    sign='F Train · 22 Min', leave='Leave 4:35 PM', in_='<b>Sonia, Mei &amp; Ava</b> are in',
    story_h='Everything You Need To Go.',
    st=[('Your Map, Every Spot', 'Everything you saved from your feed, on one map with your city’s lines. Filter by what’s open now.'),
        ('Know How To Get There', 'Every spot opens with its nearest station, the walk, the price and what the post said to order.'),
        ('Plan The Day', 'Line your spots up like stops on a route, with the time between each one. Then share the list with friends.')],
    shots=['/media/screen-map.jpg', '/media/screen-place.jpg', '/media/screen-plan.jpg'],
    clips=['/media/clip-map', '/media/clip-place', '/media/clip-plan'],
    hero_alt='',
    cities_h='Now Spotting In.', cities_s='Each map knows its own trains and stations.',
    cities=[('NYC', 'New York City', 'Subway'), ('LDN', 'London', 'The Tube'), ('HKG', 'Hong Kong', 'MTR'), ('SG', 'Singapore', 'MRT'),
            ('TO', 'Toronto', 'TTC'), ('BOS', 'Boston', 'The T'), ('DC', 'Washington, DC', 'Metro'), ('SF', 'San Francisco Bay', 'BART &amp; Muni')],
    cities_more='Plus New Jersey, Hamilton and Burlington. More cities on the way.',
    fr_h='Better With Friends.', fr_s='See where your friends go and what they thought. Save their finds, then plan a list together.',
    verdicts=['Loved It', 'It Was Fine', 'Skip It'], me_too='Me Too',
    fr_rows=[('S', '#F45FA0', 'Sonia', 'went to <b>Lucali</b>', 0), ('M', '#FF6B1A', 'Mei', 'went to <b>Thai Diner</b>', 1), ('A', '#1F9D6B', 'Ava', 'went to <b>Win Son Bakery</b>', 0)],
    cta_h='Your Next Plan Is Already Saved.', cta_s='Free to start. Your friends join with one link.',
    more_cities='+7 More', city_chip='New York City', creators_nav='Creators', cr_path='/creators',
    cr_title='Make Guides On Spotted In', cr_desc='Turn your city knowledge into guides people can follow stop by stop. Free or paid, you keep 75%.',
    cr_kicker='For Creators',
    cr_h1='Your City, As A Guide People Can Follow.',
    cr_lede='Put your favorite spots in order, add a tip for each, and publish. People add the whole guide to their map in one tap and go.',
    cr_apply='Apply To Be A Creator', cr_apply_s='Sign in on the web or in the app and the form opens. It takes a minute.', cr_how_h='How Guides Work.',
    cr_steps=[('Apply', 'Tap Apply To Be A Creator here, or in the app open Plans, then Guides, and tap Become A Creator. Pick a handle and tell us what you cover.'),
              ('Make Your Guide', 'Pick a cover photo and at least three spots. Add a tip for each if you like, and split it into days if it helps.'),
              ('Pick A Price', 'Keep it free, or charge $0.99 to $49.99. The first three spots are always a free preview.'),
              ('Publish And Share', 'Your guide goes live in Explore. Share it as a story picture with one tap.')],
    cr_pay_h='What You Earn.',
    cr_pay=[('75%', 'Of every sale, after Apple’s or Google’s fee.'), ('Monthly', 'Paid around the 15th, for sales the stores have paid us for.'), ('$10', 'Minimum payout. A smaller balance rolls into next month.')],
    cr_pay_note='Paid guides open January 1, 2027. Payouts go to your bank through Stripe. You set it up once in the app.',
    cr_faq_h='Questions.',
    cr_faq=[('Who can make guides?', 'Creators we approve. Apply here or in the app and we’ll get back to you. If we’re not ready for your city yet, you’ll be on the waitlist.'),
            ('Do I have to write a tip for every spot?', 'No. Tips are optional, and you can add or change them anytime.'),
            ('Can I change a guide after people buy it?', 'Yes. People who bought it always get the latest version for free.'),
            ('How much can I charge?', 'Free, or any price from $0.99 to $49.99. You pick it when you publish and can change it later.'),
            ('When do I get paid?', 'Once a month, around the 15th, after Apple and Google have paid us for those sales. If your balance is under $10, it rolls into the next month.'),
            ('What about refunds?', 'If Apple or Google refunds a purchase, that amount comes out of your next payout.'),
            ('Where do I see my sales?', 'In the app, under Plans, then Guides, then Your Guides. It shows each sale, your share and the next payout date.'),
            ('What can’t go in a guide?', 'Anything that isn’t yours to share, spam, or places that don’t exist. People can report a guide, and we take down ones that break the rules.')],
    cr_help='More questions? Write to us from the Support page.',
    gd_h='Guides From People You Trust.', gd_s='Follow a creator’s day in the city, stop by stop. Add the whole guide to your map in one tap.',
    shot_alt=['Your map in Spotted In', 'Explore in Spotted In', 'Plan a day in Spotted In', 'Friends in Spotted In', 'A guide in Spotted In', 'Adding a spot in Spotted In'],
    foot=['Privacy', 'Terms', 'Support', 'Web App'], footer_label='Footer', made='© Spotted In · Made in Brooklyn',
)
ZH = dict(EN,
    lang='zh-HK', path='/zh', other='/', other_lang='en', other_label='English',
    title='Spotted In · 你 save 嘅 post 變成行程',
    desc='Share 一條 TikTok、Reel 或者 Threads post Spotted In 幫你搵到間舖 pin 喺地圖 連最近車站同要叫咩都 save 埋。iPhone 同網頁版免費用。',
    og='你 feed 入面每個 spot 都喺同一個地圖 連最近車站同要叫咩都有。排好成日行程 同朋友一齊去。',
    nav=['點樣用', '城市', '朋友', '支援'], open_web='打開網頁版', home_label='Spotted In 主頁', main_nav='主選單',
    kicker='11 個城市有得用 · English 同廣東話',
    h1='你 save 嘅 post<br>變成真正嘅行程。',
    lede='Share 一條 TikTok、reel 或者 Threads post。<br>Spotted In 會 pin 低入面每個地方 連埋最近嘅車站、幾時開 同朋友覺得點。',
    appstore='喺 App Store 下載', play='Google Play 即將推出。',
    how_h='由你個 feed 去到你張枱。', how_s='撳三下 唔使抄地址。',
    c1='Share 佢', c1s='喺任何 post 撳 share 揀 Spotted In。', post_cap='「La Cabra 喺 Chelsea 開咗新分店」',
    c2='Spot 佢', c2s='AI 會睇 caption 同條片 再 pin 低每個地方。',
    c3='出發', c3s='搭地鐵去 或者同朋友排好成日行程。',
    sign='F 線 · 22 分鐘', leave='4:35 PM 出發', in_='<b>Sonia、Mei 同 Ava</b> 都去',
    story_h='出發前要知嘅 全部都有。',
    st=[('你個地圖 每個 spot 都喺度', '你喺 feed save 嘅全部地方 都喺同一個地圖 有埋你個城市嘅路線。仲可以揀住睇而家開緊嘅。'),
        ('點去一目了然', '每個 spot 一打開就見到最近嘅車站、要行幾耐、價錢 同埋條 post 話要叫咩。'),
        ('排好成日行程', '將啲 spot 好似地鐵站咁排成一條線 每個站之間要幾耐都計埋。再同朋友 share 張 list。')],
    shots=['/media/screen-map-zh.jpg', '/media/screen-place-zh.jpg', '/media/screen-plan-zh.jpg'],
    clips=['/media/clip-map-zh', '/media/clip-place-zh', '/media/clip-plan-zh'],
    cities_h='而家有得用。', cities_s='每個地圖都識自己城市嘅鐵路同車站。',
    cities=[('NYC', '紐約', '地鐵'), ('LDN', '倫敦', '地鐵'), ('HKG', '香港', '港鐵'), ('SG', '新加坡', 'MRT'),
            ('TO', '多倫多', 'TTC'), ('BOS', '波士頓', 'The T'), ('DC', '華盛頓', 'Metro'), ('SF', '三藩市灣區', 'BART 同 Muni')],
    cities_more='仲有新澤西、咸美頓同伯靈頓。陸續有更多城市。',
    fr_h='同朋友一齊 更好玩。', fr_s='睇吓朋友去咗邊、覺得點。Save 埋佢哋搵到嘅好地方 再一齊整張 list。',
    verdicts=['好鍾意', '都OK', '唔使去'], me_too='我都想去',
    fr_rows=[('S', '#F45FA0', 'Sonia', '去咗 <b>Lucali</b>', 0), ('M', '#FF6B1A', 'Mei', '去咗 <b>Thai Diner</b>', 1), ('A', '#1F9D6B', 'Ava', '去咗 <b>Win Son Bakery</b>', 0)],
    cta_h='你下一個行程<br>早就 save 咗。', cta_s='免費開始。朋友用一條 link 就加入到。',
    more_cities='仲有 7 個', city_chip='紐約', creators_nav='創作者', cr_path='/zh/creators',
    cr_title='喺 Spotted In 整攻略', cr_desc='將你對城市嘅認識變成一個個站跟住去嘅攻略。免費或者收費 你攞 75%。',
    cr_kicker='創作者',
    cr_h1='你嘅城市 變成人人跟得到嘅攻略。',
    cr_lede='將你最鍾意嘅地方排好次序 每個加個貼士 就可以發佈。人哋撳一下就將成個攻略加入自己個地圖 即刻出發。',
    cr_apply='申請成為創作者', cr_apply_s='喺網頁或者 App 登入 表格就會打開。一分鐘搞掂。', cr_how_h='攻略點運作。',
    cr_steps=[('申請', '喺呢度撳「申請成為創作者」 或者喺 App 打開行程 > 攻略 撳「成為創作者」。揀個名 話我哋知你寫邊方面。'),
              ('整你嘅攻略', '揀張封面相 加最少三個地方。想嘅話每個加個貼士 有需要可以分開幾日。'),
              ('定價', '可以免費 或者收 $0.99 至 $49.99。頭三個地方一定係免費試睇。'),
              ('發佈同分享', '攻略會喺搜尋出現。撳一下就可以 share 做 story 圖。')],
    cr_pay_h='你賺幾多。',
    cr_pay=[('75%', '每單銷售 扣除 Apple 或 Google 收費之後。'), ('每月', '大約每月 15 號 結算商店已經俾咗我哋嘅銷售。'), ('$10', '最低提款額。唔夠就留到下個月。')],
    cr_pay_note='收費攻略 2027 年 1 月 1 日開始。錢會經 Stripe 轉入你銀行戶口 喺 App 設定一次就得。',
    cr_faq_h='常見問題。',
    cr_faq=[('邊個可以整攻略？', '經我哋批核嘅創作者。喺 App 申請 我哋會覆你。如果你個城市未開 你會喺輪候名單度。'),
            ('每個地方都要寫貼士？', '唔使。貼士係自選嘅 幾時加或者改都得。'),
            ('人哋買咗之後我仲改唔改得？', '得。買咗嘅人永遠免費睇到最新版本。'),
            ('可以收幾多錢？', '免費 或者 $0.99 至 $49.99 任何價錢。發佈時揀 之後都可以改。'),
            ('幾時收錢？', '每月一次 大約 15 號 喺 Apple 同 Google 俾咗我哋嗰啲銷售之後。唔夠 $10 就留到下個月。'),
            ('退款點計？', '如果 Apple 或 Google 退款 嗰筆錢會喺你下次提款扣除。'),
            ('喺邊度睇銷售？', '喺 App 行程 > 攻略 > 你嘅攻略。會見到每單銷售、你嗰份同下次提款日期。'),
            ('攻略唔可以有咩？', '唔屬於你嘅內容、垃圾訊息、或者唔存在嘅地方。大家可以舉報攻略 違規嘅我哋會落架。')],
    cr_help='仲有問題？喺支援頁同我哋講。',
    gd_h='信得過嘅人整嘅攻略。', gd_s='跟住創作者喺城市入面嘅一日 一個站一個站咁去。撳一下就將成個攻略加入你個地圖。',
    shot_alt=['Spotted In 地圖', 'Spotted In 搜尋', 'Spotted In 行程', 'Spotted In 朋友', 'Spotted In 攻略', 'Spotted In 加地方'],
    foot=['私隱', '條款', '支援', '網頁版'], footer_label='頁尾', made='© Spotted In · Brooklyn 製造',
)

VCOL = ['#E8242C', '#FFC425', '#8A8FA8']
VICON = ['<svg width="12" height="12" viewBox="0 0 24 24" fill="#fff" aria-hidden="true"><path d="M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.8-8 11-8 11z"/></svg>',
         '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#10183F" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8.5 15h7M9 10h.01M15 10h.01"/></svg>',
         '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>']

CSS = r'''
:root{--navy:#10183F;--blue:#1B3DB8;--yellow:#FFC425;--ink2:#3A3E52;--ink3:#5A6079;--bg:#F2F2F7;--line:rgba(16,24,63,.1)}
*{box-sizing:border-box}html{scroll-behavior:smooth}
body{margin:0;background:var(--bg);color:var(--navy);font-family:Inter,"PingFang HK","Noto Sans HK","Microsoft JhengHei",system-ui,-apple-system,sans-serif;-webkit-font-smoothing:antialiased;overflow-x:hidden}
a{color:inherit}a:focus-visible,button:focus-visible{outline:3px solid var(--blue);outline-offset:3px}
.wrap{max-width:1312px;margin:0 auto;padding:0 32px}
h1,h2,h3,p{margin:0}
/* Glass nav: floats over the map, firms up once you scroll. */
.nav{position:fixed;z-index:50;left:max(24px,calc(50% - 664px));right:max(24px,calc(50% - 664px));top:20px;height:62px;border-radius:999px;display:flex;align-items:center;gap:12px;padding:0 10px 0 12px;
  background:rgba(255,255,255,.62);-webkit-backdrop-filter:blur(22px) saturate(180%);backdrop-filter:blur(22px) saturate(180%);border:1px solid rgba(255,255,255,.7);box-shadow:0 10px 30px -12px rgba(16,24,63,.25);transition:background .3s,box-shadow .3s,top .3s}
.nav.solid{background:rgba(255,255,255,.88);box-shadow:0 10px 30px -10px rgba(16,24,63,.3)}
.brand{white-space:nowrap;flex:none;display:flex;align-items:center;gap:10px;text-decoration:none;font-weight:700;font-size:19px;letter-spacing:-.02em}
.nav nav{margin-left:auto;display:flex;align-items:center;gap:26px;font-size:15px;font-weight:600;color:var(--ink2)}
.nav nav a{text-decoration:none}.nav nav a:hover{color:var(--blue)}
.lang{border:1px solid var(--line);border-radius:999px;padding:6px 12px;background:rgba(255,255,255,.6)}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:12px;height:52px;padding:0 22px;border-radius:999px;font-weight:700;font-size:16px;text-decoration:none;white-space:nowrap;border:0;cursor:pointer;transition:transform .2s cubic-bezier(.2,.7,.2,1),background .2s,box-shadow .2s}
.btn:hover{transform:translateY(-2px)}.btn:active{transform:scale(.97)}
.btn-blue{background:var(--blue);color:#fff;height:44px;font-size:15px;padding:0 18px}
.btn-navy{background:var(--navy);color:#fff;padding:0 8px 0 22px}
.btn-navy .ar{width:38px;height:38px;border-radius:50%;background:var(--yellow);color:var(--navy);display:flex;align-items:center;justify-content:center;transition:transform .3s cubic-bezier(.2,.7,.2,1)}
.btn-navy:hover .ar{transform:translateX(3px)}
.btn-white{background:#fff;color:var(--navy);box-shadow:0 0 0 1px var(--line)}
.btn-yellow{background:var(--yellow);color:var(--navy)}
.btn-ghost{background:rgba(255,255,255,.12);color:#fff}

/* Hero: the map fills the screen; one glass card on top. */
.hero{position:relative;height:min(860px,100vh);min-height:680px;overflow:hidden;background:#A9D3F5}
.mapbox{position:absolute;left:50%;top:50%;width:max(100%,calc(min(860px,100vh) * 16 / 9),1210px);aspect-ratio:16/9;transform:translate(var(--tx,-38%),calc(-50% + var(--py,0px))) scale(var(--sc,1));transform-origin:62% 50%}
.hmap{position:absolute;inset:0;width:100%;height:100%;display:block}
.pin{position:absolute;width:0;height:0}
.pinE{position:absolute;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center}
.pinE .d{width:30px;height:30px;border-radius:50%;background:var(--pc);color:#fff;display:flex;align-items:center;justify-content:center;box-shadow:0 0 0 2px #fff,0 3px 8px rgba(0,0,0,.25);position:relative}
.pinE .f{position:absolute;right:-10px;top:-9px}
.pinE .n{font-size:12px;font-weight:600;color:#1d1d1f;white-space:nowrap;margin-top:4px;text-shadow:0 0 3px #fff,0 0 3px #fff,0 0 3px #fff}
.ki{display:block}.kf{display:inline-flex;align-items:center;justify-content:center;border-radius:50%;color:#fff;font-weight:700;line-height:1}
.hero-card{position:absolute;z-index:5;left:max(32px,calc(50% - 648px));top:128px;width:min(640px,calc(100% - 64px));border-radius:44px;padding:40px;
  background:rgba(255,255,255,.72);-webkit-backdrop-filter:blur(26px) saturate(180%);backdrop-filter:blur(26px) saturate(180%);border:1px solid rgba(255,255,255,.8);box-shadow:0 30px 60px -30px rgba(16,24,63,.35)}
.kicker{font-size:15px;font-weight:700;color:var(--blue)}
.hero h1{font-size:clamp(42px,4.5vw,64px);font-weight:700;letter-spacing:-.05em;line-height:1;margin-top:12px}
.lede{font-size:19px;color:var(--ink2);margin-top:18px;line-height:1.5}
.ctas{display:flex;gap:12px;margin-top:28px;flex-wrap:wrap}
.play{font-size:13px;color:var(--ink3);margin-top:14px}

.sec{padding:120px 0 0}
.sec-h{font-size:clamp(36px,4vw,52px);font-weight:700;letter-spacing:-.045em;line-height:1.05}
.sec-s{font-size:19px;color:var(--ink3);margin-top:12px}
.cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:24px;margin-top:40px}
.card{background:#E6EAF5;border-radius:32px;overflow:hidden;display:flex;flex-direction:column;transition:transform .4s cubic-bezier(.2,.7,.2,1),box-shadow .4s}
.card:hover{transform:translateY(-6px);box-shadow:0 30px 50px -30px rgba(16,24,63,.35)}
.vis{height:260px;padding:22px;display:flex;flex-direction:column;justify-content:center;gap:10px;position:relative;overflow:hidden}
.card .txt{background:#fff;padding:22px 24px 26px;flex:1}
.card h3{font-size:23px;font-weight:700;letter-spacing:-.02em}
.card p{font-size:16px;color:var(--ink3);margin-top:6px;line-height:1.5}
.post{border-radius:20px;background:var(--navy);color:#C9CFEA;padding:14px;display:flex;flex-direction:column;gap:10px}
.post .vid{height:92px;border-radius:12px;background:linear-gradient(#2A3366,#1E2752);display:flex;align-items:center;justify-content:center}
.post span{font-size:13px}
.sharebar{border-radius:20px;background:#fff;padding:12px;display:flex;align-items:center;gap:10px;font-weight:700;box-shadow:0 10px 24px -14px rgba(16,24,63,.4)}
.sharebar .s{margin-left:auto;color:var(--blue)}
.row{display:flex;gap:10px;align-items:center;background:#fff;border-radius:16px;padding:10px 12px}
.row .dot{width:34px;height:34px;border-radius:10px;flex:none}
.row b{font-size:14.5px;display:block}.row small{font-size:12px;color:var(--ink3);display:flex;gap:5px;align-items:center;margin-top:2px}
.bul{display:inline-flex;align-items:center;justify-content:center;border-radius:50%;color:#fff;font-weight:800;font-size:9px;width:15px;height:15px}
.tick{margin-left:auto;width:26px;height:26px;border-radius:50%;flex:none;display:flex;align-items:center;justify-content:center;background:var(--blue);color:#fff}
.tick.no{background:#fff;box-shadow:inset 0 0 0 2px #8C91A6;color:transparent}
.sign{border-radius:20px;background:var(--navy);color:#fff;padding:14px;display:flex;align-items:center;gap:12px}
.sign .bul{width:30px;height:30px;font-size:15px}
.sign b{display:block}.sign small{font-size:13px;opacity:.7}
.sign .ar{margin-left:auto;width:38px;height:38px;border-radius:50%;background:var(--yellow);color:var(--navy);display:flex;align-items:center;justify-content:center}
.faces{display:flex}.faces span{width:28px;height:28px;border-radius:50%;color:#fff;font-weight:700;font-size:12px;display:flex;align-items:center;justify-content:center;box-shadow:0 0 0 2px #fff;margin-left:-7px}.faces span:first-child{margin-left:0}

/* Pinned story: the phone stays, the screens change as you pass each stop. */
.story{position:relative;height:330vh;margin-top:120px}
.story-pin{position:sticky;top:0;height:100vh;display:flex;align-items:center;overflow:hidden}
.story-grid{width:100%;display:grid;grid-template-columns:minmax(0,1fr) 380px;gap:64px;align-items:center}
.stops{list-style:none;margin:40px 0 0;padding:0 0 0 36px;position:relative;display:flex;flex-direction:column;gap:30px}
.stops::before{content:"";position:absolute;left:9px;top:8px;bottom:8px;width:5px;border-radius:3px;background:rgba(16,24,63,.1)}
.stops::after{content:"";position:absolute;left:9px;top:8px;width:5px;border-radius:3px;background:var(--blue);height:calc((100% - 16px) * var(--p,0))}
.stop{position:relative;opacity:.32;transition:opacity .5s}
.stop::before{content:"";position:absolute;left:-36px;top:3px;width:23px;height:23px;box-sizing:border-box;border-radius:50%;background:#fff;border:4px solid rgba(16,24,63,.18);transition:border-color .4s,background .4s,transform .4s;z-index:1}
.stop.on,.stop.done{opacity:1}.stop.on::before{border-color:var(--navy);background:var(--yellow);transform:scale(1.15)}.stop.done::before{border-color:var(--blue)}
.stop h3{font-size:27px;font-weight:700;letter-spacing:-.025em;margin-bottom:6px}
.stop p{font-size:17px;line-height:1.55;color:var(--ink3);max-width:470px}
.stop img{display:none}
.phone{width:360px;height:780px;border-radius:58px;background:#0B0F24;padding:11px;box-shadow:0 50px 90px -40px rgba(16,24,63,.55);transform:translateY(calc((1 - var(--e,1)) * 80px)) rotate(calc((1 - var(--e,1)) * -4deg)) scale(calc(.9 + var(--e,1) * .1))}
.scr{position:relative;width:100%;height:100%;border-radius:47px;overflow:hidden;background:#E9ECF2}
.sc{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:top;opacity:0;transform:scale(1.05);transition:opacity .7s,transform .9s cubic-bezier(.2,.7,.2,1)}
.sc.on{opacity:1;transform:none}
@media (max-height:860px){.phone{width:300px;height:650px;border-radius:50px}.scr{border-radius:40px}.story-grid{grid-template-columns:minmax(0,1fr) 320px}}

.cities{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;margin-top:32px}
.city{display:flex;align-items:center;gap:14px;background:#fff;border-radius:22px;padding:14px 16px;transition:transform .3s cubic-bezier(.2,.7,.2,1),box-shadow .3s}
.city:hover{transform:translateY(-4px);box-shadow:0 20px 30px -20px rgba(16,24,63,.35)}
.code{width:54px;height:54px;border-radius:15px;background:var(--navy);color:var(--yellow);font-weight:700;font-size:14px;letter-spacing:.03em;display:flex;align-items:center;justify-content:center;flex:none}
.city b{display:block;font-size:16.5px}.city small{font-size:13.5px;color:var(--ink3)}
.more{font-size:15px;color:var(--ink3);margin-top:16px}

.friends{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,520px);gap:64px;align-items:center}
.feed{display:flex;flex-direction:column;gap:12px}
.act{background:#fff;border-radius:22px;padding:14px 16px;display:flex;align-items:center;gap:12px;box-shadow:0 14px 30px -22px rgba(16,24,63,.35)}
.act .av{width:40px;height:40px;border-radius:50%;color:#fff;font-weight:700;display:flex;align-items:center;justify-content:center;flex:none}
.act .t{flex:1;min-width:0;font-size:15.5px;line-height:1.35}
.vd{display:inline-flex;align-items:center;gap:6px;height:26px;padding:0 10px 0 4px;border-radius:999px;background:#fff;box-shadow:0 0 0 1.5px var(--navy);font-size:11.5px;font-weight:800;letter-spacing:.02em;text-transform:uppercase;margin-top:6px}
.vd i{width:18px;height:18px;border-radius:50%;display:flex;align-items:center;justify-content:center}
.metoo{flex:none;height:36px;padding:0 14px;border-radius:999px;background:var(--blue);color:#fff;font-weight:700;font-size:13.5px;display:flex;align-items:center}

.cta{margin:140px auto 0;max-width:1248px;border-radius:44px;background:var(--navy);color:#fff;position:relative;overflow:hidden;min-height:360px;display:flex;align-items:center}
.cta svg.lines{position:absolute;inset:0;width:100%;height:100%}
.cta-in{position:relative;padding:64px;max-width:680px}
.cta h2{font-size:clamp(38px,4.2vw,54px);font-weight:700;letter-spacing:-.045em;line-height:1.05}
.cta p{font-size:19px;opacity:.75;margin-top:14px}
.cta .bigmark{position:absolute;right:80px;top:50%;transform:translateY(-50%) rotate(calc(var(--r,0) * 1deg)) scale(var(--k,1));filter:drop-shadow(0 30px 40px rgba(0,0,0,.35))}
footer{display:flex;align-items:center;gap:12px;padding:44px 32px 52px;max-width:1312px;margin:0 auto;font-size:14px;color:var(--ink3)}
footer b{color:var(--navy)}footer nav{margin-left:auto;display:flex;gap:22px}footer a{text-decoration:none}footer a:hover{color:var(--blue)}

@media (max-width:1060px){.cards{grid-template-columns:minmax(0,1fr)}.cities{grid-template-columns:repeat(2,minmax(0,1fr))}.friends{grid-template-columns:minmax(0,1fr)}.cta .bigmark{display:none}}
@media (max-width:900px){
  .story{height:auto}.story-pin{position:static;height:auto}.story-grid{grid-template-columns:minmax(0,1fr)}.story .phone-col{display:none}
  .stops::after{display:none}.stop{opacity:1}.stop::before{border-color:var(--blue)}
  .stop img{display:block;width:min(100%,300px);height:auto;margin-top:18px;border-radius:36px;border:9px solid #0B0F24}
}
@media (max-width:760px){
  .nav nav a:not(.btn){display:none}.nav{left:12px;right:12px;top:12px;height:56px}.nav .btn-blue{height:40px;padding:0 14px;font-size:14px}
  .mapbox{--tx:-58%;top:auto;bottom:-60px;width:1900px}
  html[lang="zh-HK"] .hero h1{font-size:36px}
  .hero{height:auto;min-height:0;padding:96px 0 280px}.hero-card{position:relative;left:auto;top:auto;margin:0 16px;width:auto;padding:28px;border-radius:34px}
  .hero h1{font-size:42px}.lede{font-size:17px}.wrap{padding:0 20px}.cities{grid-template-columns:minmax(0,1fr)}
  .cta{margin:100px 16px 0;border-radius:34px}.cta-in{padding:40px 28px}footer{flex-wrap:wrap}
}
html[lang="zh-HK"] .hero h1,html[lang="zh-HK"] .sec-h,html[lang="zh-HK"] .cta h2,html[lang="zh-HK"] .stop h3,html[lang="zh-HK"] .card h3{letter-spacing:0;line-height:1.15}
html[lang="zh-HK"] .vd{text-transform:none;letter-spacing:0}

/* Motion. Every element rests on its finished frame; .js sets the start frames. */
.js .ln{stroke-dasharray:1;stroke-dashoffset:1;transition:stroke-dashoffset 2.6s cubic-bezier(.6,.1,.2,1);transition-delay:calc(var(--i,0) * 120ms + 200ms)}
.js.ready .ln{stroke-dashoffset:0}
.js .pin .pinE{opacity:0;transform:translate(-50%,-30%) scale(.4);transition:opacity .5s,transform .7s cubic-bezier(.3,1.6,.5,1);transition-delay:calc(var(--i) * 90ms + 900ms)}
.js.ready .pin .pinE{opacity:1;transform:translate(-50%,-50%)}
.js .pin .f{opacity:0;transform:scale(.3);transition:opacity .4s,transform .5s cubic-bezier(.3,1.6,.5,1);transition-delay:calc(var(--i) * 90ms + 2100ms)}
.js.ready .pin .f{opacity:1;transform:none}
.js .hero-card{opacity:0;transform:translateY(30px) scale(.98);transition:opacity 1s cubic-bezier(.2,.7,.2,1) .15s,transform 1.1s cubic-bezier(.2,.7,.2,1) .15s}
.js.ready .hero-card{opacity:1;transform:none}
.js .hero h1 .w{display:inline-block;opacity:0;transform:translateY(.4em);transition:opacity .8s cubic-bezier(.2,.7,.2,1),transform .8s cubic-bezier(.2,.7,.2,1);transition-delay:calc(var(--i) * 60ms + 350ms)}
.js.ready .hero h1 .w{opacity:1;transform:none}
.js .reveal{opacity:0;transform:translateY(32px);transition:opacity .9s cubic-bezier(.2,.7,.2,1),transform .9s cubic-bezier(.2,.7,.2,1);transition-delay:calc(var(--d,0) * 1ms)}
.js .reveal.in{opacity:1;transform:none}
.js .card .row,.js .card .sign,.js .card .act2,.js .card .sharebar{opacity:0;transform:translateX(-14px);transition:opacity .6s,transform .6s cubic-bezier(.2,.7,.2,1);transition-delay:calc(var(--k,0) * 160ms + 300ms)}
.js .card.in .row,.js .card.in .sign,.js .card.in .act2,.js .card.in .sharebar{opacity:1;transform:none}
.js .card .tick:not(.no){transform:scale(0);transition:transform .5s cubic-bezier(.3,1.6,.5,1);transition-delay:calc(var(--k,0) * 160ms + 800ms)}
.js .card.in .tick:not(.no){transform:none}
.js .city{opacity:0;transform:translateY(20px)}
.js .cities.in .city{opacity:1;transform:none;transition:opacity .6s,transform .6s cubic-bezier(.2,.7,.2,1),box-shadow .3s;transition-delay:calc(var(--i) * 60ms)}
.js .cities.in .city:hover{transform:translateY(-4px);transition-delay:0s}
.js .act{opacity:0;transform:translateY(24px) scale(.97)}
.js .feed.in .act{opacity:1;transform:none;transition:opacity .7s,transform .8s cubic-bezier(.2,.7,.2,1);transition-delay:calc(var(--i) * 180ms)}
.js .cta .lines path{stroke-dasharray:1;stroke-dashoffset:calc(1 - var(--s,0))}
@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}}
'''

# Dec 2026 redesign ("Map and glass"): the app's map hero with a liquid-glass card, then the app's squared paper.
# The map dissolves into the paper (and back again before the closing card) with a soft fade instead of a hard edge,
# and the hero map also fades as you scroll.
KEEP = '\n'.join(l for l in CSS.split('\n') if l.startswith(('.hmap', '.pin', '.js .pin', '.js.ready .pin')))
CSS2 = r"""
:root{--navy:#10183F;--blue:#1B3DB8;--yellow:#FFC425;--ink2:#3C4466;--ink3:#4A5275}
*{box-sizing:border-box}html{scroll-behavior:smooth}
body{margin:0;color:var(--navy);font-family:Inter,"PingFang HK","Noto Sans HK","Microsoft JhengHei",system-ui,-apple-system,sans-serif;-webkit-font-smoothing:antialiased;overflow-x:hidden;
  background-color:#F7F7F8;background-image:linear-gradient(rgba(16,24,63,.06) 1px,transparent 1px),linear-gradient(90deg,rgba(16,24,63,.06) 1px,transparent 1px);background-size:24px 24px}
a{color:inherit}a:focus-visible,button:focus-visible{outline:3px solid var(--blue);outline-offset:3px}
h1,h2,h3,p{margin:0}
.wrap{max-width:1312px;margin:0 auto;padding:0 40px}
.lg{background:rgba(255,255,255,.56);-webkit-backdrop-filter:blur(22px) saturate(170%);backdrop-filter:blur(22px) saturate(170%);border:1px solid rgba(255,255,255,.82);box-shadow:0 18px 40px -8px rgba(16,24,63,.16),inset 0 2px 1px #fff}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:10px;height:56px;padding:0 26px;border-radius:999px;font-weight:800;font-size:17px;text-decoration:none;white-space:nowrap;transition:transform .2s}
.btn:hover{transform:translateY(-2px)}
.b-navy{background:var(--navy);color:#fff}.b-white{background:#fff;color:var(--navy);box-shadow:0 6px 18px rgba(16,24,63,.1)}.b-blue{background:var(--blue);color:#fff;box-shadow:0 10px 24px rgba(27,61,184,.32)}.b-yellow{background:var(--yellow);color:var(--navy)}
.tag{display:inline-flex;align-items:center;height:34px;padding:0 16px;border-radius:999px;background:var(--navy);color:var(--yellow);font-weight:800;font-size:13px;letter-spacing:.12em;text-transform:uppercase}
/* Top bar: a glass pill with the logo and links, the blue web app button on the right. */
.top{position:fixed;z-index:50;left:24px;right:24px;top:20px;display:flex;align-items:center;justify-content:space-between;gap:12px;pointer-events:none}
.top>*{pointer-events:auto}
.nav{display:flex;align-items:center;gap:2px;height:58px;padding:0 8px 0 10px;border-radius:999px;transition:background .3s}
.brand{display:flex;align-items:center;gap:10px;text-decoration:none;font-weight:900;font-size:19px;padding-right:12px;white-space:nowrap}
.nav a:not(.brand){padding:10px 16px;border-radius:999px;font-weight:700;font-size:15px;text-decoration:none;color:var(--ink2)}
.nav a:not(.brand):hover{background:rgba(16,24,63,.06);color:var(--navy)}
.top .btn{height:50px}
/* Hero: the map, a row of city chips, the glass card and a phone. */
.hero{position:relative;height:max(760px,100vh);overflow:hidden}
.mapwrap{position:absolute;inset:0;-webkit-mask-image:linear-gradient(to bottom,#000 0,#000 62%,rgba(0,0,0,.35) 84%,transparent 100%);mask-image:linear-gradient(to bottom,#000 0,#000 62%,rgba(0,0,0,.35) 84%,transparent 100%);opacity:var(--mo,1);transition:opacity .1s linear}
.mapbox{position:absolute;left:50%;top:50%;width:max(100%,calc(max(760px,100vh) * 16 / 9));aspect-ratio:16/9;transform:translate(-44%,calc(-50% + var(--py,0px))) scale(var(--sc,1));transform-origin:60% 50%}
.chips{position:absolute;z-index:4;left:max(40px,calc(50% - 616px));top:104px;display:flex;gap:8px;flex-wrap:wrap}
.chip{height:40px;padding:0 18px;border-radius:999px;display:inline-flex;align-items:center;font-weight:800;font-size:15px;text-decoration:none}
.chip.on{background:var(--yellow);box-shadow:0 6px 16px rgba(255,196,37,.4)}
.hero-card{position:absolute;z-index:5;left:max(40px,calc(50% - 616px));top:168px;width:min(620px,calc(100% - 80px));border-radius:40px;padding:44px}
.hero h1{font-size:clamp(44px,5vw,72px);font-weight:900;font-style:italic;letter-spacing:-.035em;line-height:1;color:var(--blue);margin-top:22px}
.lede{font-size:19px;line-height:1.55;font-weight:600;color:var(--ink2);margin-top:20px}
.ctas{display:flex;gap:12px;flex-wrap:wrap;margin-top:28px}
.play{font-size:13px;font-weight:600;color:var(--ink3);margin-top:12px}
.hero-phone{position:absolute;z-index:4;right:max(40px,calc(50% - 616px));top:128px;width:320px;filter:drop-shadow(0 30px 50px rgba(16,24,63,.28))}
/* Squared-paper sections. */
.sec{padding:120px 0}
.sec-h{font-size:clamp(36px,4.2vw,58px);font-weight:900;font-style:italic;letter-spacing:-.03em;line-height:1.02;color:var(--blue)}
.sec-s{font-size:19px;line-height:1.55;font-weight:600;color:var(--ink3);margin-top:16px;max-width:560px}
.split{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:64px;align-items:center}
.steps{list-style:none;padding:0;margin:30px 0 0;display:flex;flex-direction:column;gap:14px}
.step{display:flex;gap:18px;padding:22px 24px;border-radius:28px}
.step b.n{width:44px;height:44px;flex:none;border-radius:50%;background:var(--navy);color:var(--yellow);display:flex;align-items:center;justify-content:center;font-size:19px;font-weight:900}
.step h3{font-size:22px;font-weight:900}.step p{font-size:16px;font-weight:600;color:var(--ink3);margin-top:4px;line-height:1.5}
.phones{display:flex;justify-content:center;gap:26px}
.phones img{width:min(290px,42%);height:auto;filter:drop-shadow(0 28px 46px rgba(16,24,63,.24))}
.phones img.lo{margin-top:70px}
.feats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px;margin-top:40px}
.feat{border-radius:30px;padding:28px}
.feat h3{font-size:22px;font-weight:900}.feat p{font-size:16px;font-weight:600;color:var(--ink3);margin-top:8px;line-height:1.5}
.cities{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;margin-top:40px}
.city{display:flex;align-items:center;gap:14px;padding:16px 18px;border-radius:24px}
.city .code{width:52px;height:52px;flex:none;border-radius:16px;background:var(--navy);color:var(--yellow);display:flex;align-items:center;justify-content:center;font-weight:900;font-size:14px;letter-spacing:.04em}
.city b{display:block;font-size:17px;font-weight:800}.city small{font-size:14px;font-weight:600;color:var(--ink3)}
.more{font-size:15px;font-weight:600;color:var(--ink3);margin-top:20px}
/* Creators page. */
.crsteps{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:18px;margin-top:40px}
.crsteps .step{flex-direction:column}
.pays{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px;margin-top:40px}
.pay{border-radius:30px;padding:30px}.pay b{display:block;font-size:52px;font-weight:900;font-style:italic;letter-spacing:-.03em;color:var(--blue)}.pay p{font-size:16px;font-weight:600;color:var(--ink3);margin-top:6px;line-height:1.5}
.note{font-size:15px;font-weight:600;color:var(--ink3);margin-top:20px;max-width:720px;line-height:1.5}
.faq{max-width:860px;margin-top:36px;display:flex;flex-direction:column;gap:12px}
.faq details{border-radius:24px;padding:0 24px}
.faq summary{list-style:none;cursor:pointer;display:flex;align-items:center;justify-content:space-between;gap:16px;min-height:68px;font-size:18px;font-weight:800}
.faq summary::-webkit-details-marker{display:none}
.faq summary::after{content:'+';flex:none;width:34px;height:34px;border-radius:50%;background:var(--navy);color:var(--yellow);display:flex;align-items:center;justify-content:center;font-size:22px;font-weight:700;transition:transform .25s}
.faq details[open] summary::after{transform:rotate(45deg)}
.faq details p{font-size:16px;font-weight:600;color:var(--ink3);line-height:1.6;padding:0 0 22px}
.hero.short{height:max(780px,86vh)}
.apply{display:flex;align-items:center;justify-content:space-between;gap:24px;border-radius:36px;padding:40px 44px;background:linear-gradient(135deg,rgba(255,196,37,.5),rgba(255,255,255,.55))}
.apply h2{font-size:clamp(28px,3vw,40px);font-weight:900;font-style:italic;letter-spacing:-.03em;color:var(--blue)}.apply p{font-size:17px;font-weight:600;color:var(--ink2);margin-top:8px}
/* Motion: the hero phone flips through the app's screens, phones float, a ticker of cities runs between sections. */
.hero-phone{width:320px;aspect-ratio:640/1343}
.hero-phone img{position:absolute;inset:0;width:100%;height:100%;opacity:0;transform:scale(.97);transition:opacity .7s ease,transform .9s cubic-bezier(.2,.7,.2,1)}
.hero-phone img.on{opacity:1;transform:none}
.dots{position:absolute;left:50%;bottom:-30px;transform:translateX(-50%);display:flex;gap:7px}
.dots i{width:8px;height:8px;border-radius:50%;background:rgba(16,24,63,.25);transition:width .3s,background .3s}.dots i.on{width:22px;border-radius:5px;background:var(--navy)}
.js .float{animation:float 6s ease-in-out infinite}.js .float.lo{animation-delay:-3s}
@keyframes float{0%,100%{translate:0 0}50%{translate:0 -14px}}
.ticker{overflow:hidden;padding:22px 0;-webkit-mask-image:linear-gradient(90deg,transparent,#000 8%,#000 92%,transparent);mask-image:linear-gradient(90deg,transparent,#000 8%,#000 92%,transparent)}
.ticker .tr{display:flex;gap:12px;width:max-content;animation:tick 40s linear infinite}
.ticker span{flex:none;height:46px;padding:0 20px;border-radius:999px;display:inline-flex;align-items:center;gap:10px;font-weight:800;font-size:16px}
.ticker span b{font-size:12px;letter-spacing:.06em;color:var(--yellow);background:var(--navy);border-radius:999px;padding:4px 9px}
@keyframes tick{to{transform:translateX(-50%)}}
.js .hero h1 .w{display:inline-block;opacity:0;transform:translateY(.45em);transition:opacity .7s cubic-bezier(.2,.7,.2,1),transform .8s cubic-bezier(.2,.7,.2,1);transition-delay:calc(var(--i) * 55ms + 250ms)}
.js.ready .hero h1 .w{opacity:1;transform:none}
.js .step,.js .feat,.js .city,.js .pay{transition:opacity .8s cubic-bezier(.2,.7,.2,1),transform .9s cubic-bezier(.2,.7,.2,1),box-shadow .3s,translate .3s}
.step:hover,.feat:hover,.city:hover,.pay:hover{translate:0 -4px;box-shadow:0 26px 50px -10px rgba(16,24,63,.22),inset 0 2px 1px #fff}
.phones img{transition:transform .2s linear}
@media (prefers-reduced-motion:reduce){.ticker .tr{animation:none}}
@media (max-width:900px){.apply{flex-direction:column;align-items:flex-start;padding:30px 26px}}
/* Closing card: the map fades back in from the paper. */
.cta{position:relative;height:620px;overflow:hidden;display:flex;align-items:center;justify-content:center;padding:0 24px}
.cta .mapwrap{-webkit-mask-image:linear-gradient(to bottom,transparent 0,rgba(0,0,0,.35) 18%,#000 42%,#000 100%);mask-image:linear-gradient(to bottom,transparent 0,rgba(0,0,0,.35) 18%,#000 42%,#000 100%)}
.cta .mapbox{transform:translate(-50%,-46%)}
.cta-card{position:relative;z-index:2;border-radius:40px;padding:52px 60px;text-align:center;max-width:760px}
.cta-card h2{font-size:clamp(34px,4vw,54px);font-weight:900;font-style:italic;letter-spacing:-.03em;line-height:1.04;color:var(--blue)}
.cta-card p{font-size:18px;font-weight:600;color:var(--ink2);margin-top:14px}
.cta-card .ctas{justify-content:center}
footer{display:flex;align-items:center;gap:10px;max-width:1312px;margin:0 auto;padding:28px 40px}
footer b{font-weight:900}footer nav{margin-left:auto;display:flex;gap:22px;flex-wrap:wrap;font-size:14px;font-weight:600;color:var(--ink3)}footer nav a{text-decoration:none}
html[lang="zh-HK"] .hero h1,html[lang="zh-HK"] .sec-h,html[lang="zh-HK"] .cta-card h2{font-style:normal;letter-spacing:0;line-height:1.15}
/* Entrances (skipped with reduced motion). */
.js .reveal{opacity:0;transform:translateY(26px);transition:opacity .8s cubic-bezier(.2,.7,.2,1),transform .9s cubic-bezier(.2,.7,.2,1);transition-delay:calc(var(--d,0) * 1ms)}
.js .reveal.in{opacity:1;transform:none}
.js .hero-card,.js .hero-phone,.js .chips{opacity:0;transform:translateY(30px);transition:opacity 1s cubic-bezier(.2,.7,.2,1),transform 1.1s cubic-bezier(.2,.7,.2,1)}
.js .hero-phone{transition-delay:.25s}.js .chips{transition-delay:.1s}
.js.ready .hero-card,.js.ready .hero-phone,.js.ready .chips{opacity:1;transform:none}
@media (max-width:1100px){.hero-phone{display:none}}
@media (max-width:900px){
  .wrap{padding:0 20px}.top{left:12px;right:12px;top:12px}.nav a:not(.brand){display:none}.top .btn{height:46px;padding:0 18px;font-size:15px}
  .hero,.hero.short{height:auto;padding:84px 0 300px}.mapbox{width:1700px;top:auto;bottom:-120px;transform:translate(-50%,0)}
  .chips{position:relative;left:auto;top:auto;margin:0 16px;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none}.chips::-webkit-scrollbar{display:none}.chip{flex:none}
  .hero-card{position:relative;left:auto;top:auto;width:auto;margin:14px 16px 0;padding:28px;border-radius:32px}
  .hero h1{font-size:42px}.lede{font-size:17px}.btn{height:52px;font-size:16px}
  .sec{padding:80px 0}.split{grid-template-columns:minmax(0,1fr);gap:40px}.split .phones{order:2}
  .feats{grid-template-columns:minmax(0,1fr)}.cities{grid-template-columns:minmax(0,1fr)}.pays{grid-template-columns:minmax(0,1fr)}.crsteps{grid-template-columns:minmax(0,1fr)}
  .cta{height:560px}.cta-card{padding:34px 26px}
  footer{flex-wrap:wrap;padding:24px 20px}footer nav{margin-left:0;width:100%}
}
"""

JS = r"""
(function(){
  var top=document.querySelector('.nav');
  if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  var d=document.documentElement;d.classList.add('js');
  var h=document.querySelector('.hero h1'),n=0;
  if(h)(function split(el){[].slice.call(el.childNodes).forEach(function(c){if(c.nodeType===3){var f=document.createDocumentFragment();(c.textContent.match(/[　-鿿＀-￯]|[^\s　-鿿＀-￯]+|\s+/g)||[]).forEach(function(t){if(/^\s+$/.test(t)){f.appendChild(document.createTextNode(t));return}var s=document.createElement('span');s.className='w';s.style.setProperty('--i',n++);s.textContent=t;f.appendChild(s)});el.replaceChild(f,c)}else if(c.nodeType===1&&c.tagName!=='BR')split(c)})})(h);
  requestAnimationFrame(function(){requestAnimationFrame(function(){d.classList.add('ready')})});
  // The hero phone flips through the app's screens.
  var scr=[].slice.call(document.querySelectorAll('.hero-phone img')),dots=[].slice.call(document.querySelectorAll('.hero-phone .dots i')),at=0;
  if(scr.length>1)setInterval(function(){if(document.hidden)return;scr[at].classList.remove('on');dots[at]&&dots[at].classList.remove('on');at=(at+1)%scr.length;scr[at].classList.add('on');dots[at]&&dots[at].classList.add('on')},3200);
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:.15,rootMargin:'0px 0px -6% 0px'});
  [].forEach.call(document.querySelectorAll('.reveal'),function(el){io.observe(el)});
  var hw=document.querySelector('.hero .mapwrap'),hb=document.querySelector('.hero .mapbox'),cw=document.querySelector('.cta .mapwrap'),tick=false;
  function frame(){tick=false;var y=scrollY,vh=innerHeight;
    // The hero map drifts and fades into the squared paper as you scroll away from it...
    if(y<vh*1.4){var k=Math.min(y/(vh*.9),1);hb.style.setProperty('--py',(y*.3)+'px');hb.style.setProperty('--sc',(1+k*.08).toFixed(4));hw.style.setProperty('--mo',(1-k*.85).toFixed(3))}
    // ...and the closing map fades in from the paper as it comes up.
    // Phones in the sections tilt a little as they pass.
    [].forEach.call(document.querySelectorAll('.phones'),function(g){var b=g.getBoundingClientRect();if(b.bottom<0||b.top>vh)return;var k=((b.top+b.height/2)/vh-.5);[].forEach.call(g.children,function(im,j){im.style.transform='rotate('+((j?1:-1)*k*6).toFixed(2)+'deg) translateY('+(k*(j?-30:30)).toFixed(1)+'px)'})});
    if(cw){var r=cw.getBoundingClientRect(),q=Math.max(0,Math.min(1,(vh-r.top)/(vh*.8)));cw.style.setProperty('--mo',(.15+q*.85).toFixed(3))}
  }
  addEventListener('scroll',function(){if(!tick){tick=true;requestAnimationFrame(frame)}},{passive:true});addEventListener('resize',frame);frame();
})();
"""

def navlinks(t, home):
    return ''.join(f'<a href="{home}#{h}">{l}</a>' for h, l in zip(['how', 'cities', 'friends'], t['nav'][:3])) + f'<a href="{t["cr_path"]}">{t["creators_nav"]}</a><a href="/support.html">{t["nav"][3]}</a>'

def page(t):
    zh = t['lang'] == 'zh-HK'
    navs = navlinks(t, '')
    chips = f'<a class="chip on" href="#cities">{t["city_chip"]} ▾</a>' + ''.join(f'<a class="chip lg" href="#cities">{n}</a>' for _, n, _ in t['cities'][1:4]) + f'<a class="chip lg" href="#cities">{t["more_cities"]}</a>'
    steps = ''.join(f'<li class="step lg reveal" style="--d:{i*90}"><b class="n">{i+1}</b><div><h3>{a}</h3><p>{b}</p></div></li>' for i, (a, b) in enumerate([(t['c1'], t['c1s']), (t['c2'], t['c2s']), (t['c3'], t['c3s'])]))
    feats = ''.join(f'<div class="feat lg reveal" style="--d:{i*90}"><h3>{a}</h3><p>{b}</p></div>' for i, (a, b) in enumerate(t['st']))
    cities = ''.join(f'<div class="city lg reveal" style="--d:{i*50}"><span class="code">{k}</span><div><b>{n}</b><small>{l}</small></div></div>' for i, (k, n, l) in enumerate(t['cities']))
    tick = ''.join(f'<span class="lg"><b>{k}</b>{n}</span>' for k, n, _ in t['cities'])
    A = t['shot_alt']
    img = lambda n, i, c='': f'<img src="/img/tour/{n}.webp" alt="{A[i]}" width="640" height="1343" loading="lazy"{f" class={chr(34)}{c}{chr(34)}" if c else ""}>'
    alt = '<link rel="alternate" hreflang="en" href="https://spottedinapp.com/">\n<link rel="alternate" hreflang="zh-HK" href="https://spottedinapp.com/zh">'
    zhjs = "\ndocument.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href^=\"/app\"]');if(a){try{localStorage.setItem('nycList.lang','zh-HK')}catch(x){}}});" if zh else ''
    return f"""<!doctype html>
<html lang="{t['lang']}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{t['title']}</title>
<meta name="description" content="{t['desc']}">
<meta property="og:title" content="{t['title']}">
<meta property="og:description" content="{t['og']}">
<meta property="og:image" content="https://spottedinapp.com/icons/icon-512.png">
<meta property="og:url" content="https://spottedinapp.com{t['path']}">
<meta name="theme-color" content="#F7F7F8">
<meta name="apple-itunes-app" content="app-id=6828702049">
{alt}
<link rel="icon" type="image/png" sizes="192x192" href="/icons/icon-192.png">
<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">
<script>
// Invite, friend and share links point at this domain; send them on to the web app.
(function(){{var q=location.search,h=location.hash;if(/[?&](join|friend|add|url|code|text)=/.test(q)||/access_token=|error_description=|type=(signup|recovery|magiclink)/.test(h))location.replace('/app'+q+h);}})();
</script>
<!-- Generated by scripts/home/build.py: edit that, then run it. -->
<style>
{FONTS}
{CSS2}
{KEEP}
</style>
</head>
<body>
<header class="top">
  <nav class="nav lg" aria-label="{t['main_nav']}"><a class="brand" href="{t['path']}" aria-label="{t['home_label']}">{mark(34)}<span>Spotted In</span></a>{navs}<a href="{t['other']}" hreflang="{t['other_lang']}" lang="{t['other_lang']}">{t['other_label']}</a></nav>
  <a class="btn b-blue" href="/app">{t['open_web']}</a>
</header>
<main>
<section class="hero">
  <div class="mapwrap" aria-hidden="true"><div class="mapbox">{MAP}</div></div>
  <div class="chips">{chips}</div>
  <div class="hero-card lg">
    <span class="tag">{t['kicker'].split(' · ')[0]}</span>
    <h1>{t['h1']}</h1>
    <p class="lede">{t['lede']}</p>
    <div class="ctas"><a class="btn b-navy" href="{STORE}">{APPLE}{t['appstore']}</a><a class="btn b-white" href="/app">{t['open_web']}</a></div>
    <p class="play">{t['play']}</p>
  </div>
  <div class="hero-phone" aria-hidden="true">{''.join(f'<img src="/img/tour/{n}.webp" alt="" width="640" height="1343"{" class=on" if i == 0 else ""}>' for i, n in enumerate(['map', 'explore', 'plan', 'friends', 'guides']))}<div class="dots">{''.join(f'<i{" class=on" if i == 0 else ""}></i>' for i in range(5))}</div></div>
</section>

<section class="sec" id="how"><div class="wrap split">
  <div><h2 class="sec-h reveal">{t['how_h']}</h2><p class="sec-s reveal" style="--d:100">{t['how_s']}</p><ol class="steps">{steps}</ol></div>
  <div class="phones reveal">{img('save', 5, 'lo float')}{img('plan', 2, 'float')}</div>
</div></section>

<div class="ticker" aria-hidden="true"><div class="tr">{tick}{tick}</div></div>
<section class="sec"><div class="wrap">
  <h2 class="sec-h reveal">{t['story_h']}</h2>
  <div class="feats">{feats}</div>
</div></section>

<section class="sec" id="friends" style="padding-top:20px"><div class="wrap split">
  <div class="phones reveal">{img('friends', 3, 'float')}{img('guides', 4, 'lo float')}</div>
  <div><h2 class="sec-h reveal">{t['fr_h']}</h2><p class="sec-s reveal" style="--d:100">{t['fr_s']}</p>
    <h2 class="sec-h reveal" style="margin-top:56px;font-size:clamp(30px,3.2vw,44px)">{t['gd_h']}</h2><p class="sec-s reveal" style="--d:100">{t['gd_s']}</p></div>
</div></section>

<section class="sec" id="cities" style="padding-top:20px"><div class="wrap">
  <h2 class="sec-h reveal">{t['cities_h']}</h2><p class="sec-s reveal" style="--d:100">{t['cities_s']}</p>
  <div class="cities">{cities}</div>
  <p class="more reveal">{t['cities_more']}</p>
</div></section>

<section class="cta">
  <div class="mapwrap" aria-hidden="true"><div class="mapbox">{MAP}</div></div>
  <div class="cta-card lg reveal">
    <h2>{t['cta_h']}</h2><p>{t['cta_s']}</p>
    <div class="ctas"><a class="btn b-yellow" href="{STORE}">{APPLE}{t['appstore']}</a><a class="btn b-navy" href="/app">{t['open_web']}</a></div>
  </div>
</section>
</main>
<footer>
  {mark(28)}<b>Spotted In</b>
  <nav aria-label="{t['footer_label']}"><a href="/privacy.html">{t['foot'][0]}</a><a href="/terms.html">{t['foot'][1]}</a><a href="/support.html">{t['foot'][2]}</a><a href="/app">{t['foot'][3]}</a><a href="{t['other']}" lang="{t['other_lang']}">{t['other_label']}</a></nav>
</footer>
<small style="display:block;text-align:center;font-size:12px;color:#8A8FA8;padding:0 0 40px">{t['made']}</small>
<script>{JS}{zhjs}
</script>
</body>
</html>
"""

def cpage(t):
    home = t['path']
    navs = navlinks(t, home if home != '/' else '/')
    other = '/zh/creators' if t['lang'] == 'en' else '/creators'
    steps = ''.join(f'<li class="step lg reveal" style="--d:{i*90}"><b class="n">{i+1}</b><div><h3>{a}</h3><p>{b}</p></div></li>' for i, (a, b) in enumerate(t['cr_steps']))
    pays = ''.join(f'<div class="pay lg reveal" style="--d:{i*90}"><b>{a}</b><p>{b}</p></div>' for i, (a, b) in enumerate(t['cr_pay']))
    faq = ''.join(f'<details class="lg reveal"><summary>{q}</summary><p>{a}</p></details>' for q, a in t['cr_faq'])
    h = page(t)
    head, rest = h.split('<body>', 1)
    head = head.replace(f"<title>{t['title']}</title>", f"<title>{t['cr_title']} · Spotted In</title>").replace(f'content="{t["desc"]}"', f'content="{t["cr_desc"]}"').replace(f'content="{t["title"]}"', f'content="{t["cr_title"]}"').replace(f'content="{t["og"]}"', f'content="{t["cr_desc"]}"').replace(f'spottedinapp.com{t["path"]}"', f'spottedinapp.com{t["cr_path"]}"')
    head = head.replace('href="https://spottedinapp.com/">', 'href="https://spottedinapp.com/creators">').replace('href="https://spottedinapp.com/zh">', 'href="https://spottedinapp.com/zh/creators">')
    foot = rest[rest.index('<footer>'):]
    foot = foot.replace(f'<a href="{t["other"]}" lang="{t["other_lang"]}">', f'<a href="{other}" lang="{t["other_lang"]}">')
    return head + f"""<body>
<header class="top">
  <nav class="nav lg" aria-label="{t['main_nav']}"><a class="brand" href="{home}" aria-label="{t['home_label']}">{mark(34)}<span>Spotted In</span></a>{navs}<a href="{other}" hreflang="{t['other_lang']}" lang="{t['other_lang']}">{t['other_label']}</a></nav>
  <a class="btn b-blue" href="/app">{t['open_web']}</a>
</header>
<main>
<section class="hero short">
  <div class="mapwrap" aria-hidden="true"><div class="mapbox">{MAP}</div></div>
  <div class="hero-card lg" style="top:130px">
    <span class="tag">{t['cr_kicker']}</span>
    <h1>{t['cr_h1']}</h1>
    <p class="lede">{t['cr_lede']}</p>
    <div class="ctas"><a class="btn b-yellow" href="/app?creator=apply">{t['cr_apply']}</a><a class="btn b-white" href="{STORE}">{APPLE}{t['appstore']}</a></div>
    <p class="play">{t['cr_apply_s']}</p>
  </div>
  <img src="/img/tour/guides.webp" alt="{t['shot_alt'][4]}" width="640" height="1343" class="hero-phone" style="top:110px">
</section>
<section class="sec" style="padding-top:40px"><div class="wrap">
  <h2 class="sec-h reveal">{t['cr_how_h']}</h2>
  <ol class="steps crsteps">{steps}</ol>
</div></section>
<section class="sec" style="padding-top:20px"><div class="wrap">
  <h2 class="sec-h reveal">{t['cr_pay_h']}</h2>
  <div class="pays">{pays}</div>
  <p class="note reveal">{t['cr_pay_note']}</p>
</div></section>
<section class="sec" id="faq" style="padding-top:20px"><div class="wrap">
  <h2 class="sec-h reveal">{t['cr_faq_h']}</h2>
  <div class="faq">{faq}</div>
  <p class="note reveal"><a href="/support.html">{t['cr_help']}</a></p>
</div></section>
<section class="sec" style="padding-top:0"><div class="wrap"><div class="apply lg reveal"><div><h2>{t['cr_apply']}</h2><p>{t['cr_apply_s']}</p></div><a class="btn b-navy" href="/app?creator=apply">{t['cr_apply']}</a></div></div></section>
</main>
""" + foot

for t, f in [(EN, 'creators.html'), (ZH, 'creators-zh.html')]:
    open(os.path.join(ROOT, f), 'w', encoding='utf8').write(cpage(t))
    print('wrote', f)

for t, f in [(EN, 'home.html'), (ZH, 'home-zh.html')]:
    open(os.path.join(ROOT, f), 'w', encoding='utf8').write(page(t))
    print('wrote', f)
