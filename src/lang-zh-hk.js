// Hong Kong Cantonese (zh-HK) copy for src/i18n.js. Keys are the English text exactly as the app shows it
// (letter case doesn't matter; pieces of longer sentences, like "Saved to ", are swapped inside them too).
// Written the way people in Hong Kong text: colloquial Cantonese with local slang, Traditional characters,
// and English kept for brand and app names (TikTok, IG, Google Maps, Plus, AI). Missing keys show in English.
"use strict";
I18N.add('zh-HK', {
  // Tabs and top-level
  'Map': '地圖', 'Explore': '搜尋', 'Plan': '行程', 'Lists': 'List', 'Friends': '朋友', 'List': 'List',
  'Spotted In': 'Spotted In', 'Your Account': '你個account', 'Your Account:': '你個account：', 'Friends And Your Account': '朋友同你個account',
  'Close': '閂', 'Back': '返轉頭', '← Back': '← 返轉頭', 'Cancel': '取消', 'Done': '搞掂', 'Done ✓': '搞掂 ✓', 'Save': 'save', 'Edit': '更改', 'Edit →': '更改 →',
  'Remove': 'del走', 'Clear': 'del', 'CLEAR': '重新黎過', 'Clear All': '重新黎過', 'Skip': '跳過', 'SKIP': '跳過', 'Skip It': '跳過佢', 'More': '更多', 'Add': '加',
  'Show': '顯示', 'Share': '分享', 'Copy': 'Copy', 'Copy Link': 'Copy條link', 'Change': '更改', 'Set': 'Set', 'Keep': 'Keep低', 'Block': 'Block', 'Not Now': '遲啲先',
  'Try Again': '再試一次', 'Check Again': '再check下', 'Check again': '再check下', 'Loading…': 'load緊…', 'Checking…': 'check緊…', 'Saving…': 'save緊…',
  'Adding…': '加緊…', 'Posting…': 'post緊…', 'Deleting…': 'del緊…', 'Syncing…': '同步緊…', 'Connecting…': '連緊線…', 'Looking…': '搵緊…', 'One Sec…': '等等…',
  'Making It…': '整緊…', 'Making it…': '整緊…', 'Restoring…': '還原緊…', 'Looking It Up…': '搵緊…', 'LOOKING IT UP…': '搵緊…', 'Checking Hours…': 'check緊營業時間…',
  'Home': '屋企', 'New': '新', 'Found': '搵到', 'Places': '地方', 'Tabs': '分頁', 'Photo': '相', 'Email': '電郵', 'Password': '密碼', 'and': '同',
  'Filter': '篩選', 'Close Filters': '閂篩選', 'Clear Filters': '清除篩選', 'Categories': '類別', 'Category': '類別', 'CATEGORY': '類別',
  'Fastest': '最快', 'To': '去', 'Get There': '點去', 'Get There · To': '點去', 'Back To Map': '返地圖', 'Map Layers': '地圖layer',
  'hr': '小時', 'min': '分鐘', 'MIN': '分鐘', 'IN': '喺', 'AGO': '前', 'walk': '行路',

  // Map screen
  'Nearest To You ·': '離你最近 ·', "Can't Find You Yet": '暫時搵唔到你', 'Tap Where I Am': '㩒我喺邊', 'Tap Where I Am On The Map': '喺地圖㩒你而家喺邊',
  'Zoom In To See Every Street': '放大睇晒每條街', 'To Try': '想去', 'Visited': '去過', 'In Plan': '喺行程', 'IN PLAN': '喺行程', 'VISITED ·': '去過 ·',
  'My Location': '我嘅位置', 'Add To Plan': '加入行程', 'Clear Search': '清除搜尋', 'Ask Spotted Anything…': '問 Spotted 任何嘢…',
  'Ask Spotted anything… “cozy date night near me”': '可以問 Spotted 任何嘢… 例如「附近有冇 chill 嘅拍拖點」', 'Search Or Describe A Vibe': '搜尋或者講個 vibe黎聽下',
  'Your Spots': '你啲spot', 'See All As A List': '睇晒個List', 'Been Here': '嚟過', 'Been Here ✓': '去過 ✓', 'BEEN HERE ✓': '去過 ✓', 'Nothing Here Yet': '呢度暫時乜都冇',
  'Try another area, or save a spot you saw online.': '試下第二區 或者save低你喺網上見到嘅地方。', 'Add A Spot': '加個spot', 'No spots here yet.': '呢度暫時未有spots。',
  'Stations & Lines': '車站同路線', 'Bus Routes': '巴士路線', 'Aren’t Available Right Now': '暫時用唔到', 'Isn’t Available Right Now': '暫時用唔到', 'Not Available Right Now': '暫時用唔到',
  'Docks With Live Bike Counts': '單車站（即時車數）', 'E-Bike': '電動單車', 'Select Bus': 'Select Bus', 'Apple Maps': 'Apple 地圖', 'Google Maps': 'Google Maps',
  'Open Now': '開緊', 'OPEN NOW': '開緊', 'open now': '開緊', 'Open 24 Hours': '24 小時營業', 'Permanently Closed': '執左', 'Temporarily Closed': '暫停營業',
  'Closes Soon ·': '就快閂門 ·', 'Open · Closes': '開緊 · 閂門時間', 'Asleep · Back': '休息緊 · 返嚟時間', 'Open · New': '開緊 · 新', '· Closed': '· 閂咗',
  'On Now · Till': '開緊 · 去到', 'Coming Soon': '即將推出', 'Is Coming Soon': '即將推出', 'Right Now': '而家',
  'Your saved spots are back in NYC.': '你save嘅地方返晒去New York喇', 'You seem to be outside': '你好似唔喺',
  'This Browser Doesn’t Share Location. Tap The Map Where You Are Instead.': '呢個瀏覽器唔分享位置 喺地圖㩒你喺邊啦!',
  'Location is turned off for this page. Allow it in your settings, or tap the map where you are.': '呢頁嘅定位閂咗 去設定開返 或者喺地圖㩒你喺邊',
  'Your Location Didn’t Come Through. Try Again, Or Tap The Map Where You Are.': '收唔到你個位置 再試多次, 或者喺地圖㩒你喺邊',
  'Tap Where You Live': '㩒你屋企', 'Tap Where You Are Now': '㩒你而家喺邊', 'Tap To Drop Your Pin': '㩒一下放 pin', 'You Set Your Spot': '揀個位', 'You’re Here': '你喺度', 'Closest Saved:': '最近嘅收藏：',
  'Routes & stations: OpenStreetMap contributors': '路線同車站：OpenStreetMap 貢獻者', 'Bus routes: MTA via data.ny.gov · Citi Bike live data': '巴士路線：MTA (data.ny.gov) · Citi Bike 即時數據',
  'Routes: OpenStreetMap · Bike Share Toronto live data': '路線：OpenStreetMap · Bike Share Toronto 即時數據',

  // Cities and transit
  'New York City': '紐約市', 'New York': '紐約', 'Singapore': '新加坡', 'Hong Kong': '香港', 'Hong Kong Island': '港島', 'Kowloon': '九龍', 'New Territories': '新界',
  'Lantau & Islands': '大嶼山同離島', 'MTR Stations': '港鐵站', 'KMB, Citybus, NLB & Minibus': '九巴、城巴、嶼巴同小巴', 'Ding Ding Lines On The Island': '港島叮叮路線',
  'Star Ferry & Outlying Islands': '天星小輪同離島渡輪', 'Toronto': '多倫多', 'Toronto, Ontario, Canada': '加拿大安大略省多倫多', 'Boston': '波士頓', 'Boston, MA': '波士頓', 'Boston, Massachusetts': '麻省波士頓',
  'Washington, DC': '華盛頓', 'Washington, District of Columbia': '華盛頓哥倫比亞特區', 'San Francisco Bay': '三藩市灣區', 'San Francisco, CA': '三藩市', 'San Francisco, California': '加州三藩市',
  'San Francisco': '三藩市', 'East Bay': '東灣', 'New Jersey': '新澤西', 'Philadelphia, PA': '費城', 'Chicago, IL': '芝加哥', 'Los Angeles': '洛杉磯', 'Los Angeles, CA': '洛杉磯',
  'Miami, FL': '邁阿密', 'Austin, TX': '奧斯汀', 'Seattle, WA': '西雅圖', 'Somewhere Else': '其他地方', 'United States': '美國', 'Around The World': '世界各地', 'Everywhere Else': '其他地方',
  'Spots outside our cities wait here. Every one counts toward picking the next city.': '係其他城市既spots會save係度 每一票到會計去下一個會開既城市',
  'Your spots here are saved. Transit and travel times arrive when it opens.': '你喺呢度嘅地方已經save低 果個城市開左之後就會有交通同車程時間',
  'You Voted': '你投咗票', 'Vote To Open': '投票開始啦', 'Voted For': '投咗票俾', 'Vote counted for': '已經計你一票:', 'The more votes, the sooner it opens.': '票越多 個地方就會開得越快。',
  'Spots go to the city they’re in. Coming Soon cities keep your spots on a simple map until they open. Vote for the ones you want next.': '你save低既地方入左落個基本地圖啦! 快d投票揀你想開邊個城市啦!',
  'A City': '一個城市', 'Pick': '揀', 'Choose A City': '揀個城市', 'Change City — Now': '轉城市', 'Your City': '你個城市', 'Switch To': '轉去', 'Stay In': '留喺',
  'Your map is set to': '你個地圖而家係', 'on the map.': '喺地圖上', 'They wait under Somewhere Else.': '佢哋會喺「其他地方」度等住', 'is Coming Soon, so it’s a simple map for now.': '就快推出，所以暫時係基本地圖',
  'This Spot Is': '呢個地方', 'These Spots Are': '呢啲地方', 'Outside Our Cities': '喺我哋城市以外', 'that spot': '嗰個地方', 'those spots': '嗰啲地方',
  'It’s outside our cities for now.': '呢個城市係我地既開發範圍外', 'That city is Coming Soon.': '嗰個城市就黎推出', 'Find it in Pick A City.': '去「揀城市」搵返佢',
  'Got it. You’re in': '收到, 你而家喺', 'Home saved in': '屋企已經save喺',

  // Explore
  'Where We': '我哋', 'Going Tonight?': '今晚去唔去?', 'Going Today?': '今日去唔去?', 'Where To Today?': '今日去邊?', 'Find What To': '搵下', 'WHAT TO': '去', 'Your map is empty, bestie.': 'bestie 你個地圖仲係空架',
  'Save a spot you saw online and I’ll take it from there!': 'save低你喺網上見到嘅地方 其他就交俾我啦', 'is only': '只係', 'min away!': '分鐘就到!', 'Okay bestie,': 'Ok bestie,',
  'spot is': '個地方', 'spots are': '個地方', 'Type a vibe and I’ll find it.': '打個 vibe出黎 我再幫你搵☺', 'You’ve got': '你有', 'Something Cozy': '想 chill 下', 'something cozy': '想 chill 下',
  'cheap eats under $20': '20蚊樓下既 jeng shit', 'Date Night': '拍拖夜', 'date night': '拍拖夜', 'Surprise Me': '俾個驚喜我', 'Shuffled. Trust me on this one.': '洗咗牌 - 信我啦!',
  'No Matches Yet': '暫時冇match嘅', 'Matches Yet': '暫時冇match嘅', 'Spots In Your Plan': '你行程入面嘅地方', 'ANY $': '任何價位', 'You’ve been meaning to go.': '你一直都想去', 'Hand-Picked': '精選',
  'Tap Again To Delete': '再㩒一下就del', 'Been there, ate that.': '去過, 食過.', 'LET GO ✓': '放手 ✓', 'ADD TO TODAY': '加入今日', 'NOT TODAY': '今日唔去', 'IN PLAN ✓': '喺行程 ✓',
  'See All,': '睇晒', 'Reading Your Spots…': '睇緊你啲地方…', 'Vibe Search: “': 'vibe 搜:「', 'BACK TO KEYWORDS': '返去關鍵字', 'SEE ALL': '睇晒', 'See All': '睇晒',
  'That’s All': '冇喇', 'You saw every single one. Shuffle for a new order, or see them all at once.': '你睇晒喇。洗牌換個次序，或者一次過睇晒。', 'Shuffle Again': '再洗牌',
  'Nothing fits that, bestie. Try fewer filters or go spot something new!': '冇嘢啱喎 bestie... 不如唔好咁挑剔? 或者試下啲新嘢?', 'Your Map': '你個地圖', 'Is Empty': '係空嘅',
  'Your map is empty, bestie. Save a spot you saw online and it shows up here.': 'bestie你個地圖宜家空嘅 你可以試下share你喺網上見到嘅地方過黎，跟住佢就會出現喺度', 'PRICE · RESTAURANTS': '價位 · 餐廳',
  '← Deck': '← 卡', '+ Add All To Plan': '+ 全部加入行程', 'Every Kind Of Place': '所有類型', 'Anywhere In': '任何地方 ·', 'In Plan ✓': '喺行程 ✓', 'All Spots': '所有地方', 'Haven’t Been': '未去過',
  'Spot To Try': '個想去嘅地方', 'Spots To Try': '個想去嘅地方',
  'Sign in to use vibe search.': '請你登入先', 'Save a few spots first, then I’ll match the vibe.': '先save低幾個地方 我再幫你夾下個vibe', 'AI is off. Tap again and choose OK to use it.': 'AI 閂咗。再㩒一下揀 OK 就用得。',
  'Couldn’t reach vibe search. Check your connection?': '連唔到 vibe 搜尋。check下網絡?', 'Nothing you saved fits that vibe. Try different words?': '你save低嘅地方冇一個夾呢個 vibe 試下轉一轉d字句?',

  // Plan
  'A Day': '一日', 'Leave At': '出發時間', 'Auto-Order': '自動排序', 'Yet': '暫時', 'No Stops': '未有站', 'Tap + to add spots, or “+ Plan” on any place.': '㩒 + 加地方，或者喺任何地方㩒「+ 行程」。',
  '+ Add Spots': '+ 加地方', 'Add Spots': '加地方', 'Clear Plan': '清除行程', 'Start Route In Google Maps': '喺 Google Maps 開始路線', 'Of Travel': '車程', 'Line Up A Few Spots For One Great Day.': '幫今日排幾個spot',
  'First Stop': '第一站', 'Set your home to start there.': '設定屋企就可以由嗰度出發。', 'Waiting For Your Location…': '等緊你個位置…', 'Leave Home': '由屋企出發', 'Leave From Here': '由呢度出發',
  'Start At The First Stop': '由第一站開始', 'Back Home': '返屋企', 'Done For The Day': '收爐', 'Start From:': '出發點：', 'START FROM': '出發點', 'Move Earlier': '提早', 'Move Later': '延後',
  'TIMES ARE ESTIMATES · TAP A LEG FOR LIVE TIMES': '時間係估計 · 㩒每段睇即時時間', 'ALL WALK': '全程行路', 'Took it out of the plan.': '已經由行程拎走。', 'Added to the plan.': '加咗入行程。',
  'Add at least 2 stops first.': '最少加兩個站先。', 'Reordered for the shortest trip. You’re welcome.': '已經排好最短路線。唔使客氣。', 'It’s already in the plan, bestie.': 'plan左啦bestie',
  'No Transfers': '唔使轉車', 'Pick Where You\'re Starting': '揀你由邊度出發', 'Show Route Options': '睇路線選擇', 'Set Home On The Map': '喺地圖設定屋企',
  'Estimates from distance and nearby lines. Google Maps has live times.': '按距離同附近路線估計 - Google Maps 有即時時間', 'Save your home once and every route can start there.': 'save低屋企一次，以後條條路線都可以由嗰度出發。',
  'Finding You…': '搵緊你…', 'Location isn’t coming through. Tap Where I Am on the map, or start from home.': '收唔到你個位置。喺地圖㩒「我喺邊」，或者由屋企出發。', 'Tap My Location to share where you are.': '㩒「我嘅位置」分享你喺邊。',
  'Pick a saved spot to start from.': '揀個save低咗嘅地方做出發點。', 'That start point is outside': '個出發點唔喺', 'Walk To': '行去', 'Drive Or Taxi To': '揸車或者搭的士去', 'Transfer At': '喺呢度轉車：', 'Ride To': '搭去',
  'Walking Route In Maps ↗': '喺地圖 app 睇行路路線 ↗', 'Driving Route In Maps ↗': '喺地圖 app 睇揸車路線 ↗', 'Train Times In Maps ↗': '喺地圖 app 睇火車時間 ↗',
  'Exact Transit Times In Maps ↗': '喺地圖 app 睇準確交通時間 ↗', 'Home (Set It)': '屋企（設定）', 'A Saved Spot': '一個save低咗嘅地方', 'Subway · ~': '地鐵 · ~', 'Drive · ~': '揸車 · ~', 'Walk · ~': '行路 · ~',
  '· Drive': '· 揸車', 'FROM HOME': '由屋企', 'from home': '由屋企', 'From Home': '由屋企', 'Travel Times': '車程時間', 'No Station Near': '附近冇車站', 'MIN WALK ·': '分鐘行路 ·', 'NEAREST STATION': '最近車站',
  'Route Day': '路線日',

  // Place card
  'Edit Spot': '改地方', 'Photo From Google Maps': 'Google Maps 嘅相', 'Photo From': '相片來自', 'Remove Photo': '刪走張相', 'Friend Score': '朋友評分', 'Add A Photo Of This Spot': '幫呢個地方加張相',
  'Add Their Link': '加佢哋個link', 'PSST ·': '喂 ·', 'MIN AWAY': '分鐘路程', 'Show Me': '俾我睇', 'No reviews yet — be the first.': '暫時未有評價 — 不如你做第一個？', 'Report Review': '舉報評價', 'Reviews': '評價',
  'Your Photo': '你張相', 'Add A Photo': '加張相', 'Delete My Review': 'del我嘅評價', 'Your Rating': '你嘅評分', 'Your Comment': '你嘅評語',
  'What did you order? Was it worth the line? Tips for the next person…': '你叫咗乜？值唔值得排？俾下一個人啲貼士…',
  'Other Spotted In users who saved this place can read your review and see your first name. Keep it kind: no hate, harassment or spam.': '其他save咗呢個地方嘅 Spotted In 用戶會睇到你嘅評價同名。友善啲：唔好仇恨、騷擾或者 spam。',
  'Reported reviews are hidden, and anything that breaks the': '被舉報嘅評價會隱藏，違反', 'is removed within 24 hours.': '嘅內容會喺 24 小時內del。', 'Terms of Use': '使用條款', 'Privacy Policy': '私隱政策',
  'Spot Saved': 'save低咗', 'Mark Visited': '標記去過', 'Saved From': 'save自', 'Book On Their Website': '喺佢哋網站訂位', 'Book On': '訂位：', 'Finding Their Booking Page…': '搵緊訂位頁面…', 'Walk-In Only': '只限 walk-in',
  'No Online Booking Found': '搵唔到網上訂位', 'Find Their Booking Page': '搵訂位頁面', 'Google lists it as not taking reservations.': 'Google 話佢唔收訂位。', 'They may take bookings by phone.': '可能要打電話訂位。',
  'Edit Your Review': '改你嘅評價', 'EDIT YOUR REVIEW': '改你嘅評價', 'Write A Review': '寫評價', 'YOUR REVIEW': '你嘅評價', 'Update Review': '更新評價', 'Post Review': 'Post 評價', 'Out Of 5 Stars': '（滿分 5 粒星）',
  'Change Photo': '換相', 'Use My Photo': '用我張相', 'To List': '加入list', 'WHAT TO GET': '叫咩好', 'View On My Map': '喺我個地圖睇', 'To My Map': '加入我個地圖', 'Has Been Here': '嚟過', 'Wants To Go': '想去',
  'Tap the stars to rate it.': '㩒星星評分。', 'Couldn’t upload the photo.': '上載唔到張相。', 'Couldn’t post it.': 'Post 唔到。', 'Review updated.': '評價更新咗。', 'Review posted. Thanks for spotting.': '評價 post 咗。多謝你分享！',
  'Review deleted.': '評價刪咗。', 'Thanks. It’s hidden now.': '多謝。已經收埋咗。', 'Blocked. You won’t see': '封鎖咗。你唔會再見到', 'Sign in to look this up.': '登入先查到。', 'Couldn’t look it up. Check your connection?': 'check唔到喎 試下check下個網絡?',
  'to try.': '要試。', 'Nothing specific out there yet. Add your own with Edit.': '網上暫時冇乜特別推介。㩒「改」自己加啦。', 'Sign in to find booking pages.': '登入先搵到訂位頁面。', 'Found it on': '喺呢度搵到：',
  'their website': '佢哋網站', 'Walk-in only. Just show up!': '只限 walk-in。直接去就得！', 'No online booking. Maybe call them?': '冇網上訂位。打個電話問下？', 'Couldn’t copy the link.': '複製唔到link。',
  '· spotted on Spotted In': '· 喺 Spotted In 發現', 'Gone. Spot deleted.': '冇咗。地方已經del。', 'Photo saved.': '相save低咗。', 'Couldn’t Upload It. Check Your Connection.': 'load唔到喎。試下check下個網絡?', 'Photo added. Cute.': '加咗張相 正!',

  // Add / edit a spot
  'Paste': '貼上', 'LINK': 'link', 'TikTok, IG, Threads Or Maps Link': 'TikTok、IG、Threads 或者 Maps link', 'VIDEO': '影片', 'Pick A Video From Your Phone': '喺手機揀條片',
  'AUDIO + 3 FRAMES · UP TO 10 MIN': '聲音 + 3 張截圖 · 最長 10 分鐘', 'SUGGESTIONS FROM GOOGLE': 'Google 建議', 'None Of These': '全部都唔係', 'Searching The Web': '上網搵緊', 'PLACE NAME': '地方名',
  'Start Typing, E.g. Devoción': '開始打字，例如 Devoción', 'Pin Dropped ✓': '放咗 pin ✓', 'Move Pin': '移 pin', 'Drop A Pin On The Map': '喺地圖放 pin', 'E.g. Matcha Spots': '例如：抹茶舖', 'New category name': '新類別名',
  'ICON': '圖示', 'PIN COLOR': 'Pin 顏色', 'Create Category': '建立類別', 'PRICE RANGE': '價位', 'Starts': '開始', 'Ends': '完結', 'Time, e.g. 7 PM': '時間，例如晚上 7 點', 'Event Time': '活動時間', 'BOOKING LINK': '訂位link',
  'Resy, OpenTable, Tock Or Their Website': 'Resy、OpenTable、Tock 或者佢哋網站', 'On My Public Map': '喺我嘅公開地圖', 'Anyone with your map link can see it.': '有你地圖link嘅人都睇到。', 'Friends won’t see this spot.': '朋友睇唔到呢個地方。',
  'LOCATION': '位置', 'Search An Address Or Place': '搜尋地址或者地方', '+ New Category': '+ 新類別', 'NEIGHBORHOOD': '地區', 'Auto-Detect From Pin': '跟 pin 自動偵測', 'ADDRESS OR CROSS STREETS': '地址或者十字路口',
  'Optional — Helps Google Maps Find It': '可以唔填 — 幫 Google Maps 搵到佢', 'NOTES': '筆記', 'What To Order, When To Go…': '叫咩好、幾時去…', 'EVENT': '活動', 'Pop-Up, Market, Supper Club…': 'Pop-up、市集、私房菜…',
  'WHAT TO ORDER': '叫咩好', 'Vodka Pizza, Tiramisu': '伏特加薄餅、Tiramisu', 'Just For “': '只係俾「', 'How To Add': '點樣加', 'Paste A Link': '貼link', 'From A Video': '由影片', 'By Name': '用名',
  'Paste A Link Or Search': '貼link或者搜尋', 'Delete This Spot': 'del呢個地方', 'Website Link': '網站link', 'Link Detected': '偵測到link', 'Add It To The List': '加入list', 'Pin It To My Map': '釘喺我個地圖',
  'Add To The List': '加入list', 'On The Map': '喺地圖', 'Long-press the field to paste.': '長㩒格仔貼上。', 'Found On The Web': '網上搵到', 'Is It One Of These?': '係咪其中一個？',
  'CAPTION · COVER · SPOKEN WORDS': '文字 · 封面 · 講嘢內容', 'CAPTION · COVER IMAGE': '文字 · 封面圖', 'POST TEXT · IMAGE': 'Post 文字 · 圖片', 'NAME · ADDRESS · PIN': '名 · 地址 · Pin', 'PAGE TITLE · DESCRIPTION': '頁面標題 · 描述',
  'AUDIO · ON-SCREEN TEXT': '聲音 · 畫面文字', 'ONE SPOT AT A TIME': '一次一個地方', 'HIGH CONFIDENCE': '好有信心', 'CHECK THE DETAILS': 'Check 下資料',
  'Paste a post or a Google Maps link and AI fills in the rest. It even listens to what’s said out loud.': '貼個 post 或者 Google Maps link，AI 幫你填晒其餘嘢。連片入面講嘅嘢都聽埋。',
  'The video stays on your phone. Only the sound and three stills are sent so AI can find the places.': '條片會留喺你部手機。只會傳送聲音同三張截圖俾 AI 搵地方。', 'The Rest': '其餘嘅',
  'Or just pick a neighborhood below and I’ll place it there.': '或者喺下面揀個地區，我幫你放。', 'Each sentence shows on its own line.': '每句會自己一行。',
  'Only for something with a date. It drops off your map once it’s over.': '只係有日期嘅嘢先用。過左期就會自動係個地圖度消失。', 'Separate them with commas. The first one gets a star.': '用逗號分開。第一個會有粒星。',
  'Optional. The place card’s Reserve button opens it.': '可以唔填。地方卡上面嘅「訂位」掣會開佢。', 'How pricey is it? Optional.': '貴唔貴？可以唔填。',
  'Coffee Shop': '咖啡店', 'Coffee Shop To Work At': '可以坐低做野既地方', 'Places To Work At': '可以坐低做野既地方', 'Gourmet Grocery': '高級超市', 'Cute Shop': '賣得意野既', 'Restaurant': '餐廳', 'Attraction': '景點', 'Bakery': '麵包舖', 'Cafe': 'Cafe', 'Bar': '酒吧',
  'Link added. Tap ✨ Fill From Link to read it.': '加咗link。㩒 ✨ 由link填寫去讀佢。', 'That spot was already on your map. Kept just one.': '呢個地方本身已經喺你地圖。只留咗一個。', 'Cleaned up': '執咗', 'duplicate spots.': '個重複地方。',
  'Type an address or place name first.': '打個地址或者地方名先。', 'Address lookup is down right now. Drop a pin instead.': '地址搜尋暫時用唔到。放個 pin 啦。', 'No matches in': '搵唔到，喺', 'Found it': '搵到喇',
  'Couldn’t find it. Drop a pin or pick a neighborhood.': '搵唔到。放個 pin 或者揀個地區。', 'Added to the list.': '加咗入list。', 'Saved to': 'save咗入', 'Saved. Looking good!': 'save低咗 勁正!', 'Stuck it on the map!!': '釘咗上地圖喇！！',
  'Sign in to search the web.': '登入先上網搵到。', 'Web search isn’t available right now.': '網上搜尋暫時用唔到。', 'Couldn’t reach web search. Check your connection?': '連唔到網喎 check下個網絡?',
  'Couldn’t find it on the web, bestie.': '上網都搵唔到喎', 'Filled it in. Drop a pin to place it.': '填好喇。放個 pin 定位。', 'Couldn’t get its location. Drop a pin?': '搵唔到佢個位置。放個 pin？', 'Paste a link first.': '貼個link先。',
  'Sign in to use AI fill.': '登入先用到 AI 填寫。', 'AI fill isn’t available right now.': 'AI 填寫暫時用唔到。', 'Couldn’t reach AI fill. Check your connection?': '連唔到個 AI功能 試下check下網絡?', 'No places in this post, sadly.': '可惜，呢個 post 冇提到地方。',
  'Filled in from': '已經由呢度填好：', 'the post': '個 post', 'That isn’t a video. Pick one from your photos.': '呢個唔係影片。喺相簿揀一條。', 'That video is too big. Try a clip under 10 minutes.': '條片太大。試下 10 分鐘以下嘅片。',
  'Couldn’t listen to the video.': '聽唔到條片。', 'I only listened to the first 10 minutes.': '我只係聽咗頭 10 分鐘。', 'No talking in this one. I used what’s on screen.': '呢條片冇人講嘢。我用咗畫面上嘅字。',
  'Couldn’t get the sound. I used what’s on screen.': '攞唔到聲音。我用咗畫面上嘅字。', 'Couldn’t Read This Video.': '讀唔到呢條片。', 'No specific places in this video, sadly.': '可惜，呢條片冇提到特定地方。',
  'Filled in from the video. Check it looks right.': '已經由條片填好。Check 下啱唔啱。', 'Filled in from the post. Check it looks right.': '已經由個 post 填好。Check 下啱唔啱。',
  'Filled in and pinned from Google Maps. Check it looks right.': '已經由 Google Maps 填好同釘好。Check 下啱唔啱。', 'Filled in and pinned from': '已經填好同釘好，來源：', 'Couldn’t Be Found': '搵唔到',
  'Couldn’t find these on the map. Add them one by one?': '喺地圖搵唔到呢啲。逐個加？', 'Still reading that post. One sec.': '仲睇緊個 post。等等。', 'On The Map!!': '上咗地圖喇！！', 'New Spots On The Map!!': '新地方上咗地圖喇！！',
  'Saved to your map.': 'save咗入你個地圖。', 'Saved to your': 'save咗入你個', 'Already on your map.': '已經喺你個地圖。', 'Share canceled': '取消咗分享',
});
I18N.add('zh-HK', {
  // Lists
  'New List': '新list', '+ New List': '+ 新list', 'Filter Lists': '篩選list', 'DRAG TO REORDER · LET GO TO DROP': '拖住排次序 · 放手就得', 'Loading Your Lists…': '載入緊你啲list…', 'Change List Photo': '換list相',
  'added': '加咗', 'UP NEXT ·': '下一站 ·', 'This List': '呢個list', 'ROUTE ↗': '路線 ↗', 'Back To All Lists': '返所有list', 'Show The List On A Map': '喺地圖睇list', 'Your Note': '你嘅筆記', 'Your Note ·': '你嘅筆記 ·',
  'What should everyone know? “Get the vodka pizza”, “Only if it’s sunny”…': '大家要知咩？「一定要叫伏特加薄餅」、「天晴先去」…', 'Move Up': '移上', 'Move Down': '移落', 'Google Maps ↗': 'Google Maps ↗', 'Send Invite…': '發送邀請…',
  'Already Joined': '已經加入咗', 'What Do They Get?': '佢哋可以做咩？', 'Invite Link': '邀請link', 'Scan With A Phone Camera To Join': '用手機相機 scan 就可以加入', 'QR Code For The Invite Link': '邀請link QR code',
  'They Open The Link, Make An Account (Or Sign In), And Join. Anyone With The Link Can Join, So Send It Just To Your People.': '只要佢哋開左條link同整左個account 就可以入到個list 總之有link嘅人就會入到 所以記住淨係send俾自己友',
  'Use Initial': '用英文縮寫', 'List Photo': 'list相', 'E.g. Sonia’s Visit': '例如：Sonia 嚟探我', 'Only': '只有', 'Can Rename This List.': '可以改呢個list個名。', 'First Day': '第一日', 'List Name': 'list名', 'Days': '日',
  'One less day': '少一日', 'One more day': '多一日', 'Save Changes': 'save更改', 'Search Your Spots': '搜尋你啲地方', 'Search your spots': '搜尋你啲地方', 'No lists yet. Make your first one!': '未有list。整你第一個啦！',
  'Your Name': '你個名', 'Shown To People You Invite': '你邀請嘅人會見到', 'What’s It For?': '用嚟做咩？', 'How Many Days?': '幾多日？', 'Optional. You can add or remove days anytime.': '可以唔填。隨時加減日數。',
  'On Your Map': '喺你個地圖', '+ Save To My Map': '+ save入我個地圖', 'Save To My Map': 'save入我個地圖', 'On Your Map ✓': '喺你個地圖 ✓', 'Sign In To Use Lists': '登入先用到list', 'Lists live in your account so you can share them with friends.': 'list會save喺你個帳戶，咁就可以同朋友分享。',
  'One Quick Setup Step': '一個快速設定步驟', 'Can’t Load Lists Right Now': '暫時載入唔到list', 'Check your connection and try again.': 'Check 下網絡再試。', 'No Lists Yet': '未有list',
  'Make one for a friend’s visit, a birthday or a weekend away. Then invite them to add spots too.': '整一個俾朋友嚟探你、生日或者週末去 trip。再叫埋佢哋一齊加地方。', 'MAP ONLY': '淨係地圖', 'ARRIVE ·': '抵達 ·', 'ON ·': '日期 ·', 'DEPART ·': '出發 ·',
  'Show The QR Code To Share': '出示 QR code 分享', 'List Code': 'list code', 'Back To The List': '返list', 'All Lists': '所有list', 'Share And Invite': '分享同邀請', 'People On This List': 'list上嘅人', 'Nothing On The List Yet': 'list暫時乜都冇',
  'Spots will show up here as they’re added.': '加咗嘅地方會喺度出現。', 'I’m In': '我去！', 'Save Note': 'save筆記', 'Remove Note': '刪筆記', 'Add Your Note For The Group': '俾大家留個note', 'Share “': '分享「', 'Edit List': '改list', 'Add Photo': '加相', 'Add “': '加「',
  'Not On A Day Yet': '未排日子', 'Not On A Day': '未排日子', 'To Day': '排去某日', 'No Day': '冇日子', 'No Days': '冇日子', 'Add To Day': '加去某日', 'Add Spots For Whenever': '加啲幾時去都得嘅地方', 'Add Day': '加一日', 'Sort Into Days': '分配去每日', 'Spots To Sort': '未排嘅地方', 'Add Spots To Sort Later': '加地方，遲啲先排', 'Press And Hold A Spot, Then Drag It Onto A Day.': '㩒住個地方，拖去你想去嗰日。', 'Add Everywhere You Want To Go First, Then Sort Them Into Days.': '先加晒想去嘅地方，之後再排去每日。', 'To Sort': '未排', 'Moved To Day': '排咗去 Day', 'Moved To Spots To Sort.': '移返去未排嘅地方。', 'Shortest Route': '最短路線', 'Maps': '地圖', 'Directions': '路線', 'Start Route In Maps': '喺地圖 app 開始路線', 'Then Open It In Apple Maps Or Google Maps.': '再喺 Apple 地圖或者 Google Maps 開。', 'Open In': '用邊個開', 'Open Day': '開 Day', 'Open This Route In': '用邊個開呢條路線', 'Open This Leg In': '用邊個開呢段路', 'Open Your Day In': '用邊個開你今日嘅路線', 'Get To': '去', 'In': '用', 'Add At Least 3 Spots To This Day First.': '呢日最少加三個地方先。', 'Is Already In The Best Order.': '已經係最順路。', 'Reordered For The Shortest Trip. Saves About': '已經排好最短路線，慳大約', 'On This List': '喺呢個list', 'Made The List': '開呢個list',
  '· Day': '· 第', '· Not On A Day': '· 未排日子', 'Just You So Far': '暫時得你一個', 'Shared List': '共享list', 'Shared Map': '共享地圖', 'You Can Add Spots': '你可以加地方', 'Map Only': '淨係地圖', 'View-Only Map': '只可以睇嘅地圖', 'VIEW-ONLY MAP': '只可以睇嘅地圖',
  '· From': '· 由', 'Are Here': '喺度', 'Is Here · Editing': '喺度 · 改緊', 'IS HERE': '喺度', 'OTHERS HERE': '其他人喺度', 'Made This List': '整咗呢個list', 'Can Add & Sort': '可以加同排序', 'Can See Your Map': '睇到你個地圖',
  'A FRIEND': '一個朋友', 'A Friend': '一個朋友', 'VIEW ONLY': '只可以睇', 'A View-Only Look At': '只可以睇：', 'Loading The Map…': '載入緊地圖…', 'This map isn’t shared anymore.': '呢個地圖已經冇再分享。', 'To The List': '加入list',
  'Spots · Tap A Pin To Add It': '個地方 · 㩒 pin 就加', 'Or Save It': '或者save低佢', 'No Spots On This Map Yet.': '呢個地圖暫時未有地方。', 'Tap Again To Delete This List': '再㩒一下就del呢個list', 'Delete List': 'dellist',
  'Tap Again To Leave': '再㩒一下就退出', 'Leave This List': '退出呢個list', 'Offline. Saves when you’re back online.': '離線緊。返到線上就會save。', 'You Added This': '你加嘅', 'Added By': '加嘅人：', 'Tap Again To Remove': '再㩒一下就刪走',
  'Remove From List': '由list刪走', 'Removed from the list.': '已經由list刪走。', 'On The List ✓': '喺list ✓', 'Taken off the list.': '已經由list拎走。', 'are in': '去', 'is in': '去', 'would skip it': '會跳過',
  'Just This List': '淨係呢個list', 'They Can Add, Sort And Remove Spots On It': '佢哋可以加、排序同刪走上面嘅地方', 'Just My Map': '淨係我個地圖', 'They Can Look Around All Your Saved Spots — View Only': '佢哋可以睇晒你save低嘅地方 — 只可以睇',
  'The List To Plan Together, Plus A Look At Your Map': '一齊plan嘅list 再加埋你自己個地圖', 'New link made. The old one stopped working.': '整咗新link。舊嗰條用唔到喇。', 'Tap again. The old link will stop working.': '再㩒一下。舊link會用唔到。', 'Make A New Link': '整條新link',
  'The Owner': '擁有者', 'Spot Moves': '個地方會移去', 'Spots Move': '啲地方會移去', 'Back To “Not On A Day Yet”.': '返去「未排日子」。', 'Optional — Adds Dates To Each Day.': '可以唔填 — 幫每日加日期。', 'Give the list a name first.': '幫list改個名先。',
  'List updated.': 'list更新咗。', 'Add To “': '加去「', 'No Spots Match That': '冇地方啱', 'Your map is empty, bestie. Tap “Paste A Link Or Search” to add one straight to the list.': 'bestie你個地圖宜家空嘅 㩒「貼link或者搜尋」直接加入個list度', 'Taken off “': '已經由「',
  'Make List & Add Spot': '整list同加地方', 'Make The List': '整list', 'Invited You': '邀請咗你', 'To Plan “': '一齊 plan「', 'To See Their NYC Map': '睇佢哋嘅紐約地圖', 'The List': 'list', 'My Map': '我個地圖',
  'That invite link was replaced. Ask for a new one.': '條邀請link換咗。問佢攞條新嘅。', 'You joined “': '你加入咗「', 'Couldn’t join the list yet. Check your connection?': '暫時加唔落個list度 試下check下個網絡?', 'That list isn’t shared with you anymore.': '呢個list已經冇再同你分享。',
  'Couldn’t remove them. Check your connection?': 'del唔到佢哋 試下check下個網絡?', 'Couldn’t leave. Check your connection?': '退出唔到喎 試下check下個網絡?', 'You left the list.': '你退出咗list。', 'Couldn’t delete it. Check your connection?': 'del唔到 試下check下個網絡?', 'List deleted.': 'list刪咗。',
  'Sign in to add photos.': '登入先加到相。', 'List photo saved. Cute.': 'save低左張相 勁cute', 'Couldn’t upload it.': '上載唔到。', 'Note saved.': '筆記save低咗。', 'Note removed.': '筆記刪咗。', 'Added to “': '加咗入「',
  'List made. Now fill it up!': 'list整好喇。快啲加嘢入去！', 'Couldn’t make the list. Check your connection?': '整唔到個list喎 試下check下個網絡?', 'Invite link copied. Go send it!': '邀請linkcopy咗 快啲send出去啦?', 'New order, saved.': '新次序save低咗。',
  'plan “': '一齊 plan「', 'see my map': '睇我個地圖', 'invited you to': '邀請你', 'on Spotted In 🗽': '喺 Spotted In 🗽', 'Lists need the one-time database setup first.': 'list要先做一次資料庫設定。',

  // Friends
  'Spotted In Is Better With Friends': '同朋友一齊玩 Spotted In 仲正', 'See where they go, save their finds and plan lists together.': '睇佢哋去邊 save低佢哋搵到嘅地方 再一齊 plan!', 'Share Your Invite Link': '分享你嘅邀請link',
  'Find By Username': '用 username 搵', 'Find by username': '用 username 搵', 'In Common': '共同', 'Add A Friend': '加朋友', 'What My Friends See': '我朋友睇到啲咩', 'What Friends See': '朋友睇到啲咩', 'What friends see': '朋友睇到啲咩', 'Your Friends': '你啲朋友',
  '· ADDED': '· 加咗', 'On Map': '喺地圖', 'You Both Saved': '你哋都save咗', 'chose what you see here.': '揀咗你喺度睇到咩。', 'Been': '去過', 'shares': '分享', 'with you.': '俾你。', 'Friends can find you by it.': '朋友可以用佢搵到你。',
  'You can change it any time in Your Account.': '你隨時可以喺「你個帳戶」改。', 'Pick A Username': '揀個 username', 'Requested': '已經發出請求', 'Or send your friend link.': '或者 send 條link俾你個friend', 'When they open it, you’ll get a request here.': '佢哋開咗之後，你會喺度收到請求。',
  'Share My Link': '分享我條link', 'Make a list on the Lists tab, then share it with friends here.': '喺「list」分頁整個list，再喺度同朋友分享。', 'kept so far.': '個暫時保密。', 'Keep This One From Friends': '唔俾朋友睇呢個', 'Any spot can stay just yours.': '任何地方都可以淨係自己知。',
  'Friends never see your home, notes or plans.': '朋友永遠睇唔到你屋企、筆記或者行程。', 'Saved By Your Friends': '你朋友save咗', 'This Week': '呢個星期', 'THIS WEEK': '呢個星期', 'Your Card': '你張卡', 'Friend Requests': '朋友請求', 'Friend Request': '朋友請求', 'Friends ·': '朋友 ·',
  'One Setup Step': '一個設定步驟', 'Remove Friend': 'del朋友', 'MADE WITH FOCUS': '專心製作', 'Friends Since': '做咗朋友由', 'You’re Sharing Everything': '你分享緊所有嘢', 'Share Back With': '都分享俾', 'nothing yet': '暫時乜都冇', 'the places they’ve been': '佢哋去過嘅地方',
  'all their spots': '佢哋所有地方', 'You share where you’ve been.': '你分享你去過嘅地方。', 'You don’t share anything yet.': '你暫時乜都冇分享。', 'YOUR USERNAME': '你嘅 USERNAME', 'CHANGE YOUR USERNAME': '改你嘅 USERNAME', 'PICK A USERNAME': '揀個 USERNAME', 'NEW · FRIENDS': '新 · 朋友',
  'Pick A': '揀個', 'REQUESTS ·': '請求 ·', 'Wants to be friends ·': '想同你做朋友 ·', 'WAITING FOR A YES ·': '等緊佢答應 ·', 'YOUR FRIENDS ·': '你啲朋友 ·', 'WHEN YOU ADD OR VISIT A SPOT': '當你加或者去咗一個地方', 'LISTS FRIENDS CAN OPEN': '朋友開到嘅list',
  'Add the name friends know you by.': '加個朋友認得你嘅名。', 'Couldn’t save that. Check your connection?': 'save唔到喎 試下check下個網絡?', 'Name saved.': '名save低咗。', 'You and': '你同', 'are friends!!': '而家係 friend 喇！！', 'Friend request sent to': 'send 咗friend request俾',
  'That’s a lot of friend requests. Try again later.': '朋友請求太多喇。遲啲再試。', 'Couldn’t send that friend request. Check your connection?': 'send 唔到friend request喎 試下check下個網絡?', 'That’s your own friend link. Send it to a friend!': '呢條係你自己嘅朋友link。Send 俾朋友啦！',
  'Couldn’t find them. Ask for their link or username.': '搵唔到佢哋。問佢攞link或者 username。', 'Use 3–20 letters, numbers, _ or .': '用 3 至 20 個英文字母、數字、_ 或者 .', 'Usernames need one setup step first.': 'Username 要先做一個設定步驟。', 'is taken. Try another?': '已經有人用咗。試第二個？',
  'You’re @': '你而家係 @', 'now. Friends can find you by it.': '。朋友可以用佢搵到你。', 'Username removed.': 'Username 刪咗。', 'Couldn’t accept that. Try again?': '接受唔到。再試？', 'Couldn’t remove them. Try again?': '刪唔到佢哋。再試？', 'is off your friends list.': '已經唔喺你朋友名單。',
  'Friends need one setup step first.': '朋友功能要先做一個設定步驟。', 'Be my friend on Spotted In 🗽': '喺 Spotted In 做我 friend 啦 🗽', 'I’m @': '我係 @', 'You’ll see my spots and I’ll see yours.': '你睇到我啲地方，我又睇到你嘅。', 'Link copied. Go send it!': 'copy咗link 快啲 send 出去啦!',
  'Press and hold the link to copy it.': '長㩒條link就複製到。', 'Link copied.': 'link複製咗。', 'went to': '去咗', 'Not sharing spots yet': '暫時冇分享地方', 'BEEN THERE': '去過', 'Been There': '去過', 'Went To': '去過', 'Places Been': '去過嘅地方', 'Spots Saved': 'save咗嘅地方',
  'Food Spots': '食嘢地方', 'Fancy Spots': '高級地方', 'Coffee Spots': '咖啡店', 'Matcha Spots': '抹茶舖', 'Cheap Eats': '抵食', 'Shared Lists': '共享list',
  'hasn’t shared any lists yet.': '暫時未分享任何list。', 'isn’t sharing spots yet.': '暫時冇分享地方。', 'No Been There spots yet.': '暫時未有去過嘅地方。', 'Nothing saved to show yet.': '暫時冇嘢可以睇。',
  'Nothing new from your friends yet. When they add spots or go somewhere, it shows up here.': '你啲朋友暫時冇新動態。佢哋加地方或者去咗某度 你會第一個時間知', 'Add your friends to see where they’re going and what they’re saving.': '加朋友睇下佢哋去邊、save緊咩。',
  'No one with that username yet.': '暫時冇人用呢個 username。', 'Spots you add and places you’ve been': '你加嘅地方同去過嘅地方', 'Only Places I’ve Been': '淨係我去過嘅地方', 'Not your to-try list': '唔包你想去嘅list', 'Friends see nothing new from you': '朋友睇唔到你嘅新動態',
  'Friends see everything': '朋友睇到晒', 'Friends see places you’ve been': '朋友睇到你去過嘅地方', 'Friends see nothing yet': '朋友暫時乜都睇唔到', 'More Shared': '更多分享',

  // Account
  'SPOTTED IN · ACCOUNT': 'SPOTTED IN · 帳戶', 'Close Your Account': '閂你個帳戶', 'SIGNED IN AS': '登入身份', 'Your Pass': '你張 Pass', 'MEMBER SINCE': '會員始於', 'Profile Photo': '頭像', 'Your name': '你個名',
  '3 to 20 letters, numbers, _ or . Friends find you by it.': '3 至 20 個英文字母、數字、_ 或者 .，朋友用佢搵你。', 'Reset link sent to your email.': '重設link已經send咗去你個email', 'Forgot it? Email me a link': '唔記得？Email 條link俾我', 'At least 6 characters': '最少 6 個字元', 'At Least 6 Characters': '最少 6 個字元',
  'Appearance': '外觀', 'Automatic': '自動', 'Light': '淺色', 'Dark': '深色', 'Automatic follows your phone’s light or dark setting.': '「自動」會跟你部手機嘅淺色或者深色設定。', 'Nearby Nudges': '附近提提你',
  'A heads-up when you’re a few minutes from a spot you haven’t tried.': '當你離一個未去過嘅地方幾分鐘路程，就會提提你。', 'Which Spots': '邊啲地方', 'Share my map': '分享我個地圖', 'Turn off': '閂咗佢', 'My Public Map': '我嘅公開地圖', 'PUBLIC MAP': '公開地圖',
  'Your spots, categories, home and day plan sync to every device you sign in on.': '你啲地方、類別、屋企同行程會同步去你登入嘅每部機。', 'Deletes your account, your map, your reviews and the lists you made.': '會del你個帳戶、地圖、評價同你整嘅list。',
  'How To Use Spotted In': '點樣用 Spotted In', 'Add Your Name': '加你個名', 'No username yet': '未有 username', 'Add photo': '加相', 'Not set': '未設定', 'NAME FRIENDS SEE': '朋友見到嘅名', 'Pick one': '揀一個', 'NEW USERNAME': '新 USERNAME', 'Set a new one': '設定新嘅',
  'CURRENT PASSWORD': '而家嘅密碼', 'NEW PASSWORD': '新密碼', 'Hide Passwords': '收埋密碼', 'Show Passwords': '顯示密碼', 'Hide Password': '收埋密碼', 'Show Password': '顯示密碼', 'Change password': '改密碼', 'Get Spotted In Plus': '升級 Spotted In Plus', 'Spotted In Plus': 'Spotted In Plus',
  'Anyone with the link can see it. Never your home, notes or lists.': '有link嘅人都睇到。永遠唔會顯示你屋企、筆記或者list。', 'A link anyone can open, no app needed.': '一條人人都開到嘅link，唔使裝 app。', 'picked so far. Choose spots with Edit → On My Public Map.': '個已經揀咗。喺「改 → 喺我嘅公開地圖」揀地方。',
  'Make my map public': '公開我個地圖', 'SYNC & SIGN OUT': '同步同登出', 'Sync now': '即刻同步', 'Sign Out': '登出', 'All Changes Saved': '所有更改已經save低', 'Tap again to delete everything. This can’t be undone.': '再㩒一下就刪晒所有嘢。冇得返轉頭。', 'Delete my account': 'del我個帳戶',
  '· Tap Again To Clear': '· 再㩒一下清除', 'Enter your current password.': '輸入你而家嘅密碼。', 'Use at least 6 characters for your new password.': '新密碼最少要 6 個字元。', 'Your new password is the same as the current one.': '新密碼同而家嗰個一樣。',
  'Couldn’t change it. Try again?': '改唔到。再試？', 'Password changed. Use it next time you sign in.': '密碼改咗。下次登入就用新嘅。', 'Couldn’t send it. Try again?': 'Send 唔到。再試？', 'Couldn’t delete the account right now. Try again?': '暫時刪唔到帳戶。再試？',
  'Couldn’t reach the server. Check your connection?': '連唔到server喎 試下check下個網絡?', 'Your account was deleted. Come back anytime.': '你個帳戶已經del。隨時歡迎返嚟。', 'Sign in to share your map.': '登入先分享到你個地圖。', 'Public maps need one setup step first.': '公開地圖要先做一個設定步驟。',
  'Your map is public. Copy the link and send it!': '你個地圖宜家public咗 copy條link就可以 send 出去啦!', 'Your public map is off. The link stops working.': '公開地圖閂咗。條link用唔到喇。', 'Nudges on. I’ll tap you when you’re near a spot.': '開咗提提你。你行近地方我就會叫你。', 'Nudges off.': '閂咗提提你。',
  'Language': '語言', 'English': 'English', '廣東話': '廣東話', 'Pick A Photo.': '揀張相。', 'That Photo Couldn’t Be Opened. Try A JPEG Or PNG.': '開唔到張相。試下 JPEG 或者 PNG。', 'That Photo Couldn’t Be Read.': '讀唔到張相。', 'Couldn’t Save The Photo.': 'save唔到張相。',
  'Upload Failed.': '上載失敗。', 'Couldn’t remove it.': '刪唔到。', 'My Spotted In map 🗽': '我嘅 Spotted In 地圖 🗽', 'My Spotted In Map': '我嘅 Spotted In 地圖',

  // Sign in
  'Create My Account': '開我個帳戶', 'Sign In': '登入', 'Make Your Account': '開你個帳戶', 'Welcome Back': '歡迎返嚟', 'Make Your': '開你個', 'Already Have An Account? Sign In': '已經有帳戶？登入', 'New Here? Create An Account': '新嚟嘅？開個帳戶',
  'By creating an account, you agree to the': '開帳戶即係你同意', 'Sign in to keep your spots in sync on every device.': '登入咗，你啲地方就會喺每部機同步。', 'you@example.com': 'you@example.com', 'Your Password': '你嘅密碼',
  'Forgot Password?': '唔記得密碼？', 'Reset Your Password': '重設你嘅密碼', 'Reset Your': '重設你嘅', 'Email Me a Link': 'Email 條link俾我', 'Send It Again': '再send一次', 'Back to Sign In': '返去登入',
  'Enter Your Email and We’ll Send You a Link to Set a New Password.': '入你個email，我哋send條link俾你set個新密碼。', 'Enter the Email You Signed Up With.': '入你開帳戶嗰個email。',
  'Check Your Email for a Link to Set a New Password. It Opens in Your Browser. Then Come Back and Sign In Here.': '睇下你個email，撳條link就可以set個新密碼。條link會喺瀏覽器開。set完返嚟呢度登入。',
  'Check Your Email for a Link to Set a New Password. It Signs You Right In.': '睇下你個email，撳條link就可以set個新密碼。撳完就會即刻登入。',
  'We Just Sent One. Wait a Minute, Then Try Again.': '啱啱先send咗，等一分鐘再試。',
  'That email and password don’t match. Try again?': '電郵同密碼對唔上。再試？', 'Confirm your email first. Check your inbox for the link.': '先確認你個電郵。去收件箱搵條link。', 'You already have an account. Sign in instead.': '你已經有帳戶。直接登入啦。',
  'New accounts are turned off right now. Ask the person who invited you to turn them on.': '暫時唔開新帳戶。叫邀請你嘅人開返。', 'Can’t reach the server. Check your connection?': '連唔到server喎 試下check下個網絡?', 'Enter your email and password.': '輸入你嘅電郵同密碼。',
  'Use At Least 6 Characters For Your Password.': '密碼最少要 6 個字元。', 'Almost there. Tap the link we emailed you, then sign in here.': '就快搞掂👍 㩒我哋 email 俾你條link 再喺個度登入', 'Sign in first.': '登入先。', 'That current password isn’t right.': '而家嘅密碼唔啱。',
  'Pick a password you haven’t used here before.': '揀個未用過嘅密碼。', 'That password is too weak. Try a longer one.': '個密碼太弱。試個長啲嘅。',

  // Onboarding
  'The Spotted In Express': 'Spotted In 快綫', 'Welcome Aboard!': '歡迎!', 'Your map of every café, bakery, restaurant and cute shop you spot online. Stand clear of the closing doors. We’ll set you up in': '你喺網上見到嘅每間 cafe、麵包舖、餐廳同可愛小店，全部放晒喺你個地圖。請勿靠近車門。幫你 set up 只需要',
  'quick stops.': '幾個站', 'three quick stops.': '三個站', 'two quick stops.': '兩個站', 'Let’s Ride': 'Let\'s go!', 'Next Stop: You': '下一站：你', 'How Do You Want Us To Call You?': '我哋點叫你好？', 'Your bodega guy knows you by name. So should we. Friends on your shared lists see it too.': '樓下士多老闆都叫得出你個名既話 我哋都應該要識 shared lists上嘅朋友都會見到。',
  'That’s Me': '係我喇', 'Next Stop: Home Base': '下一站: 大本營', 'Where’s Home,': '屋企喺邊，', 'Pick your city, then your address if you like. We’ll use it to show how far each spot is from your couch. It stays private to your account.': '揀你個城市 想嘅話可以再加埋地址 我哋會用嚟計每個地方離你有幾遠 而且係你一個睇到',
  'Save Home': 'save低屋企', 'Skip Instead': '跳過', 'Skip For Now — I’ll Add It Later': '暫時跳過 — 遲啲先加', 'Last Stop: The Whole City': '尾站：成個城市', 'You’re All Set,': '搞掂 ', 'Here’s a 30-second tour of how Spotted In works. Five quick stops, and you can skip anytime.': '30 秒睇晒 Spotted In 點用。五個站，隨時可以跳過。',
  'Show Me Around': '帶我行一圈', 'First Name': '名', 'First Name Or Nickname': '名或者花名', 'Even a nickname works.': '花名都得。', 'Home Base Set': 'set好屋企', 'Home Address': '屋企地址', 'Address Or Cross Streets': '地址或者十字路口',
  'Type an address or cross streets first.': '打個地址或者十字路口先。', 'Address search is down right now. You can skip and add home later.': '地址搜尋暫時用唔到。可以先跳過，遲啲再加屋企。', 'No match in NYC yet. Try adding the borough or a cross street.': '喺紐約搵唔到。試下加埋區名或者十字路口。',
  'Welcome to the city,': '歡迎嚟到呢個城市，', 'Welcome to': '歡迎嚟到', 'Welcome,': '歡迎，', 'So Friends Know It’s You': '等朋友知係你', 'SPOTTED IN · BETA': 'SPOTTED IN · BETA', 'SPOTTED IN · GUIDE': 'SPOTTED IN · 指南', 'QUICK TOUR · 5 STOPS': '快速導覽 · 5 個站',
  'Start Spotting': '開始 Spot', 'Next:': '下一個：', 'Tour Steps': '導覽步驟', 'All Done': '搞掂晒', 'Save A Spot': 'save低地方', 'Plan Your Day': 'Plan 你嘅一日', 'Lists With Friends': '同朋友一齊整list', 'Next Stop: Sharing': '下一站：分享',
  'Share a TikTok, Instagram, Threads or Google Maps post to Spotted In, or tap + and paste the link.': '將 TikTok、IG、Threads 或者 Google Maps 嘅 post 分享去 Spotted In，或者㩒 + 貼link。', 'AI reads the post, even the video, and fills in the name, address and neighborhood.': 'AI 會讀個 post，連條片都睇埋，幫你填好名、地址同地區。',
  'Check it, pick a category, and it’s pinned on your map.': 'Check 一次、揀個類別，就釘咗喺你個地圖。', 'Filter by category, or tap Open Now to see what’s open right now.': '按類別篩選，或者㩒「而家開緊」睇邊度開緊。', 'Tap a pin for travel time, the nearest subway, hours, price and your notes.': '㩒個 pin 睇車程、最近地鐵站、營業時間、價位同你嘅筆記。',
  'Search your spots, or type a vibe like “cozy cafe to work” and tap ✨ Vibe Search.': '直接search你個spot  或者入個 vibe 例如「可以做嘢嘅 cafe」再㩒 ✨ Vibe Search', 'Swipe the deck: right adds a spot to today’s plan, left skips it.': 'Swipe 卡：向右加入今日行程，向左跳過。', 'Hide spots you’ve visited, and filter by price or neighborhood.': '收埋去過嘅地方，按價位或者地區篩選。',
  'Tap + Plan on any spot to add it to your day.': '喺任何地方㩒「+ 行程」加入你嘅一日。', 'Start from home, where you are, or the first stop, then reorder the stops.': '由屋企、你而家喺嘅位置或者第一站出發，再排返次序。', 'See the whole route with subway lines and walking times between stops.': '睇晒成條路線，包括地鐵線同每站之間嘅行路時間。',
  'Make a list for a trip, a birthday or a friend’s visit, with dates if you like.': '幫一個 trip、生日或者朋友嚟探你整個list，想嘅話加埋日期。', 'Invite friends: they add spots, and you see when they’re editing.': '邀請朋友：佢哋可以加地方，佢哋改緊嘢你都見到。',
  'New: Save In One Tap': '新功能：一㩒就save', 'Put Spotted In Up Front': '將 Spotted In 放喺最前', 'Add it to your share sheet favorites once. Then saving from TikTok or Instagram is one tap.': '一次過將佢add晒上shared favorites 喺任何app㩒一個掣就搞掂',
  'Tap Share on a post, or tap Try It Now below.': '喺 post 㩒「分享」，或者㩒下面「即刻試」。', 'Swipe the row of apps to the end. Tap More.': '將排 app 掃到最尾。㩒「更多」。', 'Tap Edit, then the green + by Spotted In.': '㩒「編輯」，再㩒 Spotted In 隔籬嘅綠色 +。',
  'Hold ≡ and drag Spotted In up into Favorites.': '㩒住 ≡，將 Spotted In 拉上「常用項目」。', 'Up To Favorites': '拉上常用項目', 'Apps': 'App', 'Try It Now': '即刻試',

  // Plus
  'Manage Subscription': '管理訂閱', 'Getting Prices…': '攞緊價位…', 'a year (just': '一年（即係', 'a month) or': '一個月）或者', 'a month.': '一個月。', 'Joined': '加入咗', 'Give 3, Get 3': '送 3 次，得 3 次', 'Invite': '邀請', 'Have A Code?': '有 code？',
  'ENTER CODE': '輸入 CODE', 'Plus or invite code': 'Plus 或者邀請 code', 'Use It': '用', 'You’ve used your free AI reads for this month.': '你用晒今個月嘅免費 AI 讀取喇。', 'Free accounts can make 3 lists.': '免費帳戶可以整 3 個list。',
  'That’s our fair-use limit for this month. It resets on the 1st.': '今個月已經到合理使用上限。每月 1 號重設。', 'Sign in first, then get Plus.': '登入先，再升級 Plus。', 'Plus isn’t ready in': 'Plus 暫時未喺', 'yet. Check back soon.': '推出。遲啲再嚟睇下。', 'Welcome To Plus!!': '歡迎加入 Plus！！',
  'That didn’t go through. You weren’t charged. Try again?': '唔成功。冇扣你錢。再試？', 'Plus is almost here. Check back soon.': 'Plus 就快推出。遲啲再嚟睇下。', 'No Plus purchase found on this': '呢個帳戶搵唔到 Plus 購買記錄：', 'Plus Restored. Welcome back!': 'Plus 還原咗。歡迎返嚟！',
  'Don’t see it yet. Give it a minute and check again.': '暫時未見到 一分鐘之後再 check過', 'Come save spots with me on Spotted In! Use my code': '嚟 Spotted In 同我一齊save地方！用我個 code', 'and we both get 3 extra AI reads.': '我哋兩個都會多 3 次 AI 讀取。', 'That code looks too short.': '個 code 好似太短。',
  'Couldn’t check that code. Check your connection?': 'check 唔到個 code喎 試下check下個網絡?', 'Plus Is On Us!! Enjoy.': '送個Plus俾你! Enjoy!!', 'your friend': '你朋友', 'both got 3 extra AI reads!': '都多咗 3 次 AI 讀取！', 'Hmm, that code doesn’t exist. Check the spelling?': '嗯，冇呢個 code 喎。Check 下串法？',
  'That code has been used up.': '呢個 code 已經用晒。', 'You’ve already used a code.': '你已經用過 code。', 'Invite codes are for new accounts.': '邀請 code 只限新帳戶。', 'Nice try! That’s your own code.': '好嘢! 不過嗰個係你自己個 code', 'free AI reads used this month': '今個月用咗嘅免費 AI 讀取',
  'from invites)': '來自邀請）', 'Days Free, Then': '日免費，之後', 'A Year': '一年', 'Best Value': '最抵', 'Save 37%': '慳 37%', 'Cancel Anytime': '隨時取消', 'Free trial · Unlimited AI reads and lists': '免費試用 · 無限 AI 讀取同list', 'Unlimited AI reads and lists': '無限 AI 讀取同list',
  'Continue To Checkout': '繼續付款', 'Start My Free': '開始我嘅免費', 'Get Plus': '升級 Plus', 'Plus renews automatically until you cancel. Cancel anytime in': 'Plus 會自動續期，直至你取消。隨時可以喺呢度取消：',
  'Plus renews automatically until you cancel. Cancel anytime from the link in your receipt email.': 'Plus 會自動續期，直至你取消。隨時可以用收據電郵入面條link取消。', 'You’re On Plus': '你係 Plus 會員', 'Unlimited AI Reads': '無限 AI 讀取', 'Every TikTok, reel and video, read for you.': '每條 TikTok、reel 同影片，都幫你睇晒。',
  'Unlimited Lists': '無限list', 'A list for every trip, friend and craving.': '每個 trip 每個friend 每個興趣 都有個list', 'Keeps Spotted In Going': '支持 Spotted In 繼續行落去', 'Helps pay for the maps, photos and AI.': '幫手俾地圖、相同 AI 嘅費用。', 'Plus Is On Us': '送個Plus俾你',
  'No end date. Enjoy!': '冇到期日。好好享受！', 'I Paid. Turn On Plus': '我俾咗錢。開 Plus', 'Friends who join with your code get 3 extra AI reads. So do you, every time.': '朋友用你個 code 加入會多 3 次 AI 讀取。你每次都一樣有。', 'Restore Purchases': '還原購買', 'PLUS': 'PLUS', 'the App Store': 'App Store',
  'Settings → Apple ID → Subscriptions': '設定 → Apple ID → 訂閱項目', 'Google Play → Profile → Payments & subscriptions → Subscriptions': 'Google Play → 個人資料 → 付款和訂閱 → 訂閱項目',

  // Share and misc
  'Share My': '分享我嘅', 'Share The List': '分享list', 'Want It': '想要', 'WANT IT': '想要', 'Spots': '地方', 'spots': '個地方', 'spot': '個地方',
  // Friend badge stickers stay in English: their sticker fonts only carry Latin letters.

  // Share-to-save coach (ShareCoach in view.js) and the Add A Spot share row. TikTok is left out: it isn't in Hong Kong.
  'Next Time · One Tap': '下次 · 一㩒就得', 'Saw It On TikTok Or IG?': '喺 IG 見到？', 'Tap Share on the post, then Spotted In.': '喺 post 㩒「分享」，再揀 Spotted In。',
  'Got It': '知道', 'Copied A Link?': 'Copy 咗條 link？', 'Save It To Your Map': 'Save 落你個地圖', 'We’ll read the post and pin the spot.': '我哋會睇晒個 post，幫你 pin 低個 spot。',
  'Save It': 'Save 佢', 'Your Map Is Empty': '你個地圖仲係空嘅', 'Start With A Post You Saved': '由你 save 咗嘅 post 開始',
  'Tap Share on a TikTok, IG or Threads post, then Spotted In.': '喺 IG 或者 Threads 嘅 post 㩒「分享」，再揀 Spotted In。',
  'Paste a TikTok, IG or Threads link.': '貼一條 IG 或者 Threads 嘅 link。', 'AI finds the spot and pins it.': 'AI 會搵到個 spot 幫你 pin 低。',
  'Faster From TikTok, IG Or Threads': '喺 IG 或 Threads save 仲快', 'Couldn’t read that link.': '讀唔到條 link。', 'Paste it in Add A Spot instead.': '喺「加個spot」度貼返啦。',
  'That one’s already on your map.': '呢個已經喺你個地圖度。',
});

I18N.add('zh-HK', {
  'TO': 'TO', 'PLAN': '會籍', 'NYC': 'NYC', '+ Plan': '+ 行程', 'Route': '路線', 'My': '我嘅', 'Details': '詳情', 'Find': '搵', 'PROFILE': '個人資料', 'Name': '名', 'SECURITY': '安全', 'APP': 'App', 'OFF': '閂', 'ON': '開',
  'Sync': '同步', 'You': '你', 'Activity': '動態', 'Vote': '投票', 'Subway': '地鐵', 'Filters': '篩選', 'Local, Select Bus & Express': '普通、Select Bus 同特快', '← SKIP · PLAN →': '← 跳過 · 加入行程 →',
  'California': '加州', 'Massachusetts': '麻省', 'Florida': '佛羅里達', 'Illinois': '伊利諾', 'Pennsylvania': '賓夕法尼亞', 'Texas': '德州', 'Washington': '華盛頓', 'Canada': '加拿大',
  'Hamilton': '咸美頓', 'Hamilton, ON': '咸美頓', 'Hamilton, Ontario, Canada': '加拿大安大略省咸美頓', 'Burlington': '伯靈頓', 'Burlington, ON': '伯靈頓', 'Burlington, Ontario, Canada': '加拿大安大略省伯靈頓', 'Ontario': '安大略',
  'Tokyo': '東京', 'Tokyo, Japan': '日本東京', 'Japan': '日本', 'JR, Metro, Toei & Private Railway Stations': 'JR、東京Metro、都營同私鐵車站', 'Yokohama & Kawasaki': '橫濱同川崎', 'Tama': '多摩',
  'Taipei': '台北', 'Taipei, Taiwan': '台灣台北', 'Taiwan': '台灣', 'Taipei Metro & Airport MRT Stations': '台北捷運同機場捷運車站', 'New Taipei': '新北',
  'London': '倫敦', 'London, UK': '倫敦', 'London, United Kingdom': '英國倫敦', 'United Kingdom': '英國', 'Tube': '地鐵', 'London Buses': '倫敦巴士', 'River Boats': '泰晤士河船',
  'Tube, Elizabeth Line, DLR & Overground Stations': '地鐵、伊利沙伯線、DLR 同 Overground 站', 'Uber Boat By Thames Clippers': 'Uber Boat (Thames Clippers)',
  'Miami': '邁阿密', 'Chicago': '芝加哥', 'Philadelphia': '費城', 'Austin': '奧斯汀', 'Seattle': '西雅圖', 'Train': '火車', 'Metro': '地鐵',
  // Review spots from the share sheet before saving (ShareReview in view.js)
  'Save This Spot?': 'Save 呢個地方？', 'Pick Your Spots': '揀你想要嘅地方', 'Later': '遲啲先', 'Tick All': '全部剔', 'Untick All': '全部唔剔', 'Save It': 'Save 佢',
  'Skip This Post': '跳過呢個 post', 'Get:': '必點：', 'Skipped. Nothing saved from that post.': '跳過咗。呢個 post 冇 save 任何嘢。', 'Gone. Nothing saved from that post.': '冇咗。呢個 post 冇 save 任何嘢。',
  '. Check it looks right.': '。睇下啱唔啱。', '. Untick any you don’t want.': '。唔要嘅就剔走佢。', 'From the post you shared': '來自你分享嘅 post', 'From your ': '來自你分享嘅 ', ' share': '',
});
// Island Line redesign (round 3): the top tabs, the map's search island, the place card's station row and the Plans strip.
I18N.add('zh-HK', {
  'Drive': '揸車', 'Drive Or Taxi': '揸車或者搭的士', 'Walk': '行路', 'Transit': '公共交通',
  'Plans': '行程', 'Today': '今日', 'Spot': '地方', 'Search Or Paste A Link': '搜尋或者貼link',
  'Friends Say': '朋友點講', 'Set Home For Travel Times': '設定屋企，睇交通時間', 'Plan A Day': '排個行程',
  'What To Order': '叫咩好', 'What To Get': '買咩好', 'Find What To Order': '搵下叫咩好', 'Find What To Get': '搵下買咩好',
  'Times are estimates. Tap a stop to open it.': '時間係估計。撳個站睇詳情。',
  'No stops yet. Tap + to add spots, or Plan on any place.': '未有地點住。㩒一下 + 就可以加個地點 或者喺個地點度撳“行程”。',
});
{
  const T = s => I18N.t(s);
  const P = (re, fn) => I18N.pattern('zh-HK', re, fn);
  // Badge counts, number inside the phrase (Kotis, Dec 18 2026).
  P(/^(\d+) More Places? Been$/i, m => `去多${m[1]}個地方`);
  P(/^(\d+) More Neighborhoods?$/i, m => `去多${m[1]}個區`);
  P(/^(\d+) More Shared Lists?$/i, m => `多${m[1]}個共享list`);
  P(/^(\d+) More Spots? Saved$/i, m => `save多${m[1]}個地方`);
  P(/^(\d+) More Food Spots?$/i, m => `spot多${m[1]}個餐廳`);
  P(/^(\d+) More \$\$\$ Spots?$/i, m => `多${m[1]}個貴價地方`);
  P(/^(\d+) More Coffee Spots?$/i, m => `多${m[1]}間咖啡店`);
  P(/^(\d+) More Matcha Spots?$/i, m => `多${m[1]}間抹茶舖`);
  P(/^(\d+) More \$ Spots?$/i, m => `多${m[1]}個抵食點`);
  P(/^(\d+) Places? Been$/i, m => `去過${m[1]}個地方`);
  P(/^(\d+) Neighborhoods?$/i, m => `去過${m[1]}個區`);
  P(/^(\d+) Shared Lists?$/i, m => `${m[1]}個共享list`);
  P(/^(\d+) Spots? Saved$/i, m => `save咗${m[1]}個地方`);
  P(/^(\d+) Food Spots?$/i, m => `spot左${m[1]}個餐廳`);
  P(/^(\d+) Fancy Spots?$/i, m => `${m[1]}個貴價地方`);
  P(/^(\d+) Matcha Spots?$/i, m => `${m[1]}間抹茶舖`);
  P(/^(\d+) Cheap Eats$/i, m => `${m[1]}個抵食點`);
  P(/^(\d+) MATCH(ES)?$/i, m => `${m[1]} 個結果`);
  P(/^ALL (\d+) · TAP ONE TO JUMP$/i, m => `共 ${m[1]} 個 · 㩒一個跳過去`);
  P(/^DONE (.+)$/, m => `${m[1]} 收工`);
  P(/^(\d+) MIN$/i, m => `${m[1]} 分鐘`);
  P(/^(\d+) STOPS?$/i, m => `${m[1]} 個站`);
  P(/^(\d+) SPOTS? · (.+)$/i, m => `${m[1]} 個地方 · ${T(m[2])}`);
  P(/^(\d+) SPOTS?$/i, m => `${m[1]} 個地方`);
  P(/^Next: (.+)$/, m => `下一站：${T(m[1])}`);
  P(/^From (TikTok|Instagram|Threads|Google Maps|Safari)$/, m => `來自 ${m[1]}`);
  P(/^Stay (\d+) min, tap to change$/, m => `逗留 ${m[1]} 分鐘，㩒一下改`);
  P(/^Remove (.+)$/, m => `刪走 ${m[1]}`);
  P(/^Save (\d+) Spots?$/, m => `Save ${m[1]} 個地方`);
  P(/^(\d+) more shared posts? to review$/, m => `仲有 ${m[1]} 個分享咗嘅 post 要睇`);
  P(/^These go on your (.+) map (.+)$/, m => `會放喺你嘅${T(m[1])}地圖 ${m[2]}`);
}

// Swiss pass: labels that changed from ALL CAPS or lost a glyph.
I18N.add('zh-HK', {
  'Deck': '卡', 'Left To Skip · Right To Plan': '左掃跳過 · 右掃加入行程', 'Hold the grip and drag Spotted In up into Favorites.': '㩒住拉柄，將 Spotted In 拉上「常用項目」。',
  'Pick A City': '請揀以下一個城市', 'Badges': '徽章', 'Voted': '投咗票', 'Pin Dropped': '已經落 pin', 'Live': '公開緊', 'Travel': '交通', 'When': '幾時', 'In Plan': '喺行程', 'Tap Edit, then': '㩒「編輯」，再揀',
});
I18N.pattern('zh-HK', /^(\d+) Earned$/i, m => `拎咗 ${m[1]} 個`);
I18N.add('zh-HK', { 'Anytime': '隨時' });
I18N.pattern('zh-HK', /^In (\d+) Days?$/i, m => `${m[1]} 日後`);
I18N.pattern('zh-HK', /^Done (\d.*)$/i, m => `${m[1]} 收工`);
I18N.pattern('zh-HK', /^Home (\d.*)$/i, m => `${m[1]} 返到屋企`);
I18N.pattern('zh-HK', /^(\d+) Min Walk$/i, m => `行 ${m[1]} 分鐘`);
I18N.pattern('zh-HK', /^(\d+) Stops? · All Walk$/i, m => `${m[1]} 個站 · 全程行路`);
I18N.pattern('zh-HK', /^(\d+) Stops? · (\d+) Rides?$/i, m => `${m[1]} 個站 · 搭 ${m[2]} 程車`);
I18N.pattern('zh-HK', /^From (?!TikTok$|Instagram$|Threads$|Google Maps$|Safari$)(.+)$/, m => `${m[1]} 嘅 list`);
// Circles and verdicts.
I18N.add('zh-HK', {
  'Loved It': '好鍾意', 'It Was Fine': '都OK', 'Skip It': 'MMD', 'How Was It?': '覺得點？', 'Friends Say': '朋友點講', 'Me Too': '我都想去',
  'Circles': '圈子', 'New Circle': '新圈子', 'Edit Circle': '改圈子', 'Make Circle': '開圈子', 'Circle Name': '圈子名', 'Badge Letter': '徽章字母', 'Colour': '顏色', 'Who’s In It': '有邊個',
  'Name Your Circle': '幫圈子改個名', 'Pick A Spot For Us': '幫我哋揀個地方', 'Top Pick': '首選', 'Lately': '最近', 'Open': '打開', 'Leave Circle': '退出圈子', 'Delete Circle': 'del圈子',
  'Circles need one setup step: run supabase/circles.sql once.': '圈子仲差一步設定：喺 Supabase 行一次 supabase/circles.sql。',
  'Nothing in common yet. Once a few of you save the same spots, the best one shows up here.': '暫時未有共同 save 咗嘅地方 你哋幾個 save 咗同一啲 spot 之後 最啱嘅就會喺度出現',
  'Add a friend first, then make a circle with them.': '先加個朋友 再同佢開圈子',
  'Give your circle a name.': '幫你個圈子改個名。', 'Pick at least one friend.': '最少揀一個朋友。', 'You left the circle.': '你退出咗個圈子。',
  'Couldn’t delete it. Try again?': '刪唔到 再試吓？', 'Couldn’t leave it. Try again?': '退出唔到 再試吓？',
});
I18N.pattern('zh-HK', /^(.+) Loved It( · \+(\d+))?$/, m => `${m[1]} 好鍾意${m[3] ? ` · +${m[3]}` : ''}`);
I18N.pattern('zh-HK', /^(.+) Thought It Was Fine( · \+(\d+))?$/, m => `${m[1]} 覺得都OK${m[3] ? ` · +${m[3]}` : ''}`);
I18N.pattern('zh-HK', /^(.+) Says Skip It( · \+(\d+))?$/, m => `${m[1]} 話MMD${m[3] ? ` · +${m[3]}` : ''}`);
I18N.pattern('zh-HK', /^(.+) Has Been( · \+(\d+))?$/, m => `${m[1]} 去過${m[3] ? ` · +${m[3]}` : ''}`);
I18N.pattern('zh-HK', /^(.+) Saved It( · \+(\d+))?$/, m => `${m[1]} save 咗${m[3] ? ` · +${m[3]}` : ''}`);
I18N.pattern('zh-HK', /^(.+) loved it$/, m => `${m[1]} 好鍾意`);
I18N.pattern('zh-HK', /^(\d+) of you saved it$/, m => `你哋有 ${m[1]} 個 save 咗`);
I18N.add('zh-HK', { 'Circle saved.': '圈子 save 咗。' });
I18N.pattern('zh-HK', /^(.+) is a circle now\.$/, m => `${m[1]} 而家係一個圈子。`);
// How To Use Spotted In, Dec 2026 (new design: Friends and Guides steps)
I18N.add('zh-HK', {
  'Friends': '朋友', 'Guides': '攻略', 'Creator Guides': '創作者攻略',
  'Pick a category chip, or tap Open Now to see what’s open right now.': '揀個類別，或者撳「而家開緊」睇吓邊間而家有開。',
  'Tap your photo up top for your profile and the badges you’ve earned.': '撳上面你張相，睇你嘅個人檔案同你儲到嘅徽章。',
  'Tap Filters to search your spots, or type a vibe like “cozy cafe to work”.': '撳「篩選」搵你嘅 spot，或者入個 vibe 例如「舒服啲可以做嘢嘅 cafe」。',
  'Hide spots you’ve been to, and filter by price or neighborhood.': '收埋去過嘅 spot，仲可以按價位或者地區篩選。',
  'Swipe right in Explore, or tap + Plan on any spot, to add it to Plans → Today.': '喺「搜尋」向右掃，或者喺任何 spot 撳「+ 行程」，就會加入「行程 → 今日」。',
  'See the whole route with subway lines and walking times, then open it in Google Maps.': '睇晒成條路線，有地鐵綫同行路時間，再喺 Google Maps 打開。',
  'In Plans → Lists, make a list for a trip, a birthday or a friend’s visit.': '喺「行程 → List」幫一個 trip、生日或者朋友嚟探你整個 list。',
  'Invite friends: they add spots and vote I’m In or Skip It.': '邀請朋友：佢哋可以加 spot，仲可以投「我去！」或者「MMD」。',
  'Add friends with your invite link or their username.': '用你嘅邀請link或者佢哋嘅用戶名加朋友。',
  'See where they go and what they save, like it, or save it to your map.': '睇吓佢哋去咗邊、save 咗乜，可以讚，或者 save 落你個地圖。',
  'Post a story with a spot sticker, and tag who came with you.': '出個 story 加個 spot 貼紙，再 tag 埋同你一齊去嘅人。',
  'Guides are a creator’s favorite spots, with tips on what to order and when to go.': '攻略係創作者最鍾意嘅 spot，仲有貼士話你叫咩、幾時去。',
  'Get one and add every spot to your map in one tap. Find them in Plans → Guides.': '攞一本，一撳就將所有 spot 加落你個地圖。喺「行程 → 攻略」搵到。',
  'Love making lists? Apply to be a creator and share your own guides.': '鍾意整 list？申請做創作者，分享你自己嘅攻略。'
});
I18N.add('zh-HK', { 'Change Home': '改屋企位置', 'Not set': '未設定', 'Set': '設定' });
// Kotis's wording, Dec 18 2026
I18N.add('zh-HK', { 'Dessert': '甜品', 'Clothing Shop': '服裝店', 'Art Exhibition': '藝術展', 'Filter Your Spots': '請作出篩選',
  'Search a name or describe a vibe': '搜尋個名或者描述個vibe', 'Search': '搜尋', 'Upcoming': '嚟緊', 'Anytime': '隨時', 'Shared': '共享', 'Share': '分享',
  'Both': '個list同個地圖', 'Make Your Own Guides': '出自己既攻略', 'Share your favorite spots as a guide anyone can follow.': '將你最鍾意嘅景點變成一個指南/攻略',
  'Become A Creator': '成為一個Creator', 'Plan Only': '行程' });
I18N.add('zh-HK', { 'Sign in or make an account, then you can apply.': '登入或者開個帳戶 就可以申請。' });
// Add friends straight to a list (Share sheet).
I18N.add('zh-HK', { 'Add Friends': '加朋友', 'Search Friends': '搵朋友', 'Added': '加咗', 'No Friends Match That.': '冇朋友啱呢個名。',
  'Once You Have Friends on Spotted In, You Can Add Them Here in One Tap. Or Send the Invite Link Below.': '你喺 Spotted In 有朋友之後，㩒一下就可以喺度加佢哋。或者send下面條邀請link。',
  'Couldn’t Add Them. Check Your Connection?': '加唔到佢哋。試下check下個網絡？', 'Adding Friends Isn’t Ready Yet. Use the Invite Link for Now.': '暫時未加到朋友。而家用住邀請link先啦。' });
I18N.pattern('zh-HK', /^Added to “(.+)”\.$/i, m => `加咗入「${m[1]}」。`);
// Open a spot a friend saved (feed, circles, Saved by Your Friends).
I18N.add('zh-HK', { 'About This Spot': '關於呢個地方', 'See the Post': '睇原本個post', 'Website': '網站', 'Unsave': '唔儲', 'Removed from Your Map.': '已經喺你個地圖刪走。' });

// Repeated Descriptions (Your Account, and the spot card)
I18N.add('zh-HK', { 'Repeated Descriptions': '重複咗嘅描述', 'Fix Repeated Descriptions': '執返啲重複描述', 'Keep Both': '兩句都留', 'Keep All': '全部留低',
  'The first one is ticked on every spot.': '每個地方都剔咗第一句。', 'Tap another to keep that instead.': '想留第二句就㩒嗰句。' });
I18N.pattern('zh-HK', /^Update (\d+) Spots?$/i, m => `更新 ${m[1]} 個地方`);
I18N.pattern('zh-HK', /^Done\. (\d+) Spots? Tidied Up\.$/i, m => `搞掂。執好咗 ${m[1]} 個地方。`);

// Import from Google Maps (src/import.js)
I18N.add('zh-HK', {
  'Import from Google Maps': '由 Google Maps 匯入', 'Bring All Your Saved Places at Once.': '一次過帶晒你save咗嘅地方過嚟。',
  'Google Gives You Your Saved Places as a File. Bring It Here and I’ll Pin Them All.': 'Google 會將你save咗嘅地方整成一個檔案。攞嚟呢度，我幫你全部放上地圖。',
  'Open Google Takeout and sign in.': '打開 Google Takeout 登入。', 'Tap “Deselect all,” then tick “Saved.”': '㩒「全部取消選取」，再剔「已儲存」。',
  'Tick “Maps (your places)” too if you star places.': '有用星星save地方嘅，「地圖（你的地點）」都要剔埋。', 'Tap “Next step,” then “Create export.”': '㩒「下一步」，再㩒「建立匯出作業」。',
  'Google Emails You a Download, Usually in a Few Minutes.': 'Google 會email條下載link俾你，通常幾分鐘就有。', 'Download the file, then choose it here.': '下載咗之後，喺呢度揀返佢。',
  'No Need to Unzip It.': '唔使解壓。', 'Open Google Takeout': '打開 Google Takeout', 'Choose the File': '揀檔案', 'Opening…': '開緊…',
  'Pick the Lists to Bring In.': '揀你想帶過嚟嘅list。',
  'Finding Your Places': '搵緊你啲地方', 'Everything Else': '其他', 'Pick a Category for Any You Want.': '想要邊個就幫佢揀個類別。', 'Pick a Category': '揀類別',
  'Tick a Place to Add': '剔返想加嘅地方', 'Nothing New to Find': '冇新嘢要搵', 'Nothing New Here to Add.': '呢度冇新地方可以加。', 'These Are All on Your Map Already.': '呢啲全部已經喺你個地圖度。', 'Tick a List First.': '剔返個list先。',
  'That’s a Lot of Places! I’ll Do 1,000 Now. Import the File Again for the Rest.': '好多地方喎！我今次搞1,000個先。之後再匯入多次就有埋其餘嗰啲。', 'Import the File Again for the Rest.': '再匯入多次個檔案就有埋其餘嗰啲。',
  'Couldn’t Open That File. Choose the Zip Google Sent You.': '開唔到個檔案。揀返 Google 俾你嗰個 zip。', 'No Saved Places in That File. Make Sure Saved Is Ticked in Google Takeout.': '個檔案入面冇save咗嘅地方。睇下喺 Google Takeout 有冇剔「已儲存」。',
  'Couldn’t Look Up Your Places Right Now. Try Again in a Bit.': '而家搵唔到你啲地方。等陣再試下。', 'Sign In to Import Your Saved Places.': '登入咗先可以匯入。'
});
I18N.pattern('zh-HK', /^Food, Drinks & Shops · (\d+)$/i, m => `食嘢、飲嘢同舖頭 · ${m[1]}`);
I18N.pattern('zh-HK', /^Everything Else · (\d+)$/i, m => `其他 · ${m[1]}`);
I18N.pattern('zh-HK', /^(\d+) Places?$/i, m => `${m[1]} 個地方`);
I18N.pattern('zh-HK', /^Find (\d+) Places?$/i, m => `搵呢 ${m[1]} 個地方`);
I18N.pattern('zh-HK', /^Add (\d+) to My Map$/i, m => `加 ${m[1]} 個落我個地圖`);
I18N.pattern('zh-HK', /^(\d+) (?:Is|Are) Already on Your Map\.$/i, m => `有 ${m[1]} 個已經喺你個地圖度。`);
I18N.pattern('zh-HK', /^Google Couldn’t Find (\d+)\.$/i, m => `Google 搵唔到其中 ${m[1]} 個。`);
I18N.pattern('zh-HK', /^They May Have Closed\.$/i, () => '可能已經執咗。');
I18N.pattern('zh-HK', /^Show (\d+) More$/i, m => `睇多 ${m[1]} 個`);
I18N.pattern('zh-HK', /^(\d+) More to Go\.$/i, m => `仲有 ${m[1]} 個。`);
I18N.pattern('zh-HK', /^Added (\d+) spots? from Google Maps!!(?: (\d+) (?:is|are) on your (?:other city maps|(.+) map)\.)?$/i, m => `由 Google Maps 加咗 ${m[1]} 個地方!!${m[2] ? `有 ${m[2]} 個喺你${m[3] ? ' ' + m[3] + ' ' : '其他城市'}嘅地圖度。` : ''}`);
// Share Your Guide (src/guide-share.js): the sheet, and the words drawn in the pictures
I18N.add('zh-HK', {
  'Share Your Guide': '分享你嘅攻略', 'Share This Guide': '分享呢個攻略', 'Story': '限時動態', 'Post': '帖文', 'Share Story': '分享限時動態', 'Share Post': '分享帖文', 'Share Link': '分享條link', 'Save Picture': '儲存張相',
  'Story Picture': '限時動態圖片', 'Post Picture': '帖文圖片', 'Making Your Picture…': '整緊你張圖…', 'Couldn’t Make the Picture.': '整唔到張圖。',
  'Your guide link is copied when you share.': '分享嗰陣會幫你copy埋條攻略link。', 'Copy your guide link too.': '記得copy埋條攻略link。',
  'Paste it into a Link sticker on your story.': '喺限時動態加個「連結」貼圖，再貼上去。', 'Add it to your bio so people can open it.': '放喺你個 bio，等大家開到。',
  'Saved to Your Photos.': 'save咗入你啲相。', 'Allow Photos for Spotted In in Your Phone’s Settings.': '去手機設定俾 Spotted In 用你啲相。', 'Couldn’t Save the Picture. Try Share Instead.': 'save唔到張圖。試下用分享。',
  'Couldn’t Open the Share Sheet. Try Again?': '開唔到分享。再試下？', 'Couldn’t Copy the Link.': 'copy唔到條link。', 'In the Guide': '攻略入面有'
});
I18N.pattern('zh-HK', /^(\d+) Stops? in One Day$/i, m => `一日 ${m[1]} 個站`);
I18N.pattern('zh-HK', /^(\d+) Stops? in (\d+) Days$/i, m => `${m[2]} 日 ${m[1]} 個站`);
I18N.pattern('zh-HK', /^(\d+) More in the Guide$/i, m => `攻略入面仲有 ${m[1]} 個`);
// Add Spots in Make A Guide (GuidePicker in src/view.js)
I18N.add('zh-HK', {
  '+ Add Spots': '+ 加地方', 'Add Spots': '加地方', 'Search Any Place by Name': '打個名搵地方', 'Clear Search': 'del走搜尋', 'Filters': '篩選', 'All': '全部', 'List': '列表', 'Map': '地圖',
  'City': '城市', 'Every City': '所有城市', 'Neighborhoods': '地區', 'More Places': '其他地方', 'Looking for More Places…': '搵緊其他地方…', 'Show More': '睇多啲',
  'No Saved Spots Yet': '暫時未save地方', 'Try fewer filters.': '試下揀少啲篩選。', 'Type a name to find any place.': '打個名就搵到任何地方。',
  'It’s Already in This Guide.': '呢個攻略入面已經有佢。', 'Couldn’t Get Its Location. Try Again?': '搵唔到佢個位置。再試下？'
});
I18N.pattern('zh-HK', /^Show (\d+) Spots?$/i, m => `睇 ${m[1]} 個地方`);
// Search on Plans → Guides (guideQ in src/guides.js)
I18N.add('zh-HK', {
  'Search Guides or Creators': '搜尋攻略或者創作者', 'Creators': '創作者', 'Searching All Guides…': '搵緊所有攻略…', 'Couldn’t Search All Guides. Check Your Connection?': '搜尋唔到所有攻略。check下網絡?',
  'Try another guide name or creator.': '試下另一個攻略名或者創作者。'
});
// A guide you got: add its spots, then see them on the map (guideAddAll and guideSee in src/guides.js)
I18N.add('zh-HK', { 'See on Map': '喺地圖睇', 'Couldn’t Open the Guide. Check Your Connection?': '開唔到個攻略。check下網絡?' });
I18N.pattern('zh-HK', /^Added (\d+) Spots? to Your Map\.$/i, m => `加咗 ${m[1]} 個地方入你個地圖。`);
I18N.pattern('zh-HK', /^Add All (\d+) to My Map$/i, m => `將 ${m[1]} 個地方全部加入我個地圖`);
// Is a new spot's pin right? (pinCheck in src/logic.js)
I18N.add('zh-HK', {
  'Is This the Right Place?': '係咪呢度？', 'Yes, Use It': '係，用呢個', 'No, Search by Name': '唔係，打名搵', 'Fix the Pin': '改返個 pin', 'Check the Pin First.': '睇咗個 pin 啱唔啱先。',
  'The pin landed in another area.': '個 pin 落咗去第二區。'
});
I18N.pattern('zh-HK', /^(Google found|The pin landed in) (.+)\. The post points to (.+)\.$/i, m => `${I18N.t(m[1] + ' ' + m[2] + '.')}\n但個 post 講嘅係 ${I18N.t(m[3])}。`);
I18N.pattern('zh-HK', /^Google found (.+)\.$/i, m => `Google 搵到嘅係 ${m[1]}。`);
I18N.pattern('zh-HK', /^The pin landed in (.+)\.$/i, m => `個 pin 落咗喺 ${I18N.t(m[1])}。`);
I18N.pattern('zh-HK', /^The post points to (.+)\.$/i, m => `但個 post 講嘅係 ${I18N.t(m[1])}。`);
// A place with several locations (locsOf in src/logic.js)
I18N.pattern('zh-HK', /^(\d+) Locations$/i, m => `${m[1]} 間分店`);
