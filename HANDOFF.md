# Spotted In: Project Handoff

Everything a new chat needs to keep working on **Spotted In**: what the app does, how it looks and sounds, where everything lives, how it's built, what's open right now, and how Claude makes changes to it directly.

**Current state at a glance** (Dec 21, 2026, 10:35 PM ET)
- **Code:** `main` includes everything through PR 76. It holds **version 1.2.0, iPhone build 60, Android `versionCode 20`, `sw.js` cache `nyc-list-v248`**.
- **iPhone:** **"Spotted in: Places To Go"** (https://apps.apple.com/us/app/spotted-in-places-to-go/id6828702049). **1.2.0 with build 58 and the 50 guide purchases was resubmitted Dec 20 and is waiting for Apple's review** (release is automatic once approved). Kotis archived build 59 on Dec 22 (Import from Google Maps, swipe back, the Add Spots page, Share Your Guide). Build 60 adds the search on the Guides tab. If 1.2.0 goes live first, the next upload needs a higher version (1.2.1 or 1.3.0) as well as a new build number.
- **Android:** GitHub Actions builds it; there is no Google Play app yet (§8b).
- **Website and web app:** https://spottedinapp.com and https://spottedinapp.com/app, deployed from `main` by Vercel.
- **Server key fixed Dec 21:** `SUPABASE_SERVICE_ROLE_KEY` was replaced and tested; photo saves work and the server can read guide sales. A full guide purchase is still untested (§12).
- **Launch:** public launch is **January 1, 2027**.
- Repo: **`kotiskwok/spottedin`** on GitHub (the old name `NYC-List` redirects; local clones may still point at it).
- Everything open or undecided: §12.

---

## 1. What Spotted In is

**Spotted In** started as Kotis's map of the places to try (restaurants, cafés, bakeries, gourmet groceries, cute shops), saved straight from TikTok, Instagram, Threads and Google Maps. Share or paste a post and AI reads the caption, photos, on-screen text and what's said in the video, finds the places, and pins them on the map with the nearest station, travel time and opening hours. It also plans a day out, keeps shared trip lists with friends, and lets people rate and review the spots they've saved.

It has thirteen maps, each with its own spots, home and day plan:

| Map | Button | Transit used for travel times |
|---|---|---|
| New York City | NYC 🗽 | Subway |
| Singapore | SG 🦁 | MRT & LRT |
| Hong Kong | HKG 🌃 | MTR, trams, ferries |
| Toronto | TO 🍁 | TTC subway, LRT, streetcars |
| Boston | BOS 🦞 | The T (Red, Orange, Blue, Green B/C/D/E, Mattapan, Silver Line) |
| Washington, DC | DC 🏛️ | Metro (Red, Orange, Blue, Silver, Green, Yellow) |
| Burlington, Ontario | BUR ⛵ | GO Lakeshore West (Aldershot, Burlington, Appleby); Burlington Transit in the bus layer |
| Hamilton, Ontario | HAM 🐯 | GO Lakeshore West trains, HSR B-Line and A-Line (no subway; buses in the HSR layer) |
| London | LDN 💂 | The Tube (all 11 lines), Elizabeth line, DLR, the six Overground lines (Liberty, Lioness, Mildmay, Suffragette, Weaver, Windrush), Tramlink for travel times |
| San Francisco Bay | SF 🌁 | BART & Muni (BART Red, Orange, Yellow, Green, Blue; Muni Metro J, K, L, M, N, T; Caltrain; F streetcar; cable cars) |
| New Jersey (whole state) | NJ 🍅 | NJ Transit, PATH and light rail (trips start from your NYC home until you set one in NJ) |
| Tokyo (with Yokohama and Kawasaki) | TYO 🗼 | JR East, Tokyo Metro, Toei, the private railways (Keio, Odakyu, Tokyu, Seibu, Tobu, Keikyu, Keisei, Sotetsu…), Yurikamome, monorails; Toden and Setagaya trams for travel times |
| Taipei (with New Taipei) | TPE 🧋 | Taipei Metro (Wenhu, Tamsui-Xinyi, Songshan-Xindian, Zhonghe-Xinlu, Bannan, Circular) and the Taoyuan Airport MRT |

**Coming Soon cities** (opened by popular demand): Philadelphia (PHL 🔔), Chicago (CHI 🌭), Los Angeles (LA 🌴), Miami (MIA 🦩), Austin (ATX 🤠) and Seattle (SEA ☕). Spots saved there are filed under that city and show on a simple map of it (pins, Explore and Route; no transit, neighborhoods or layers yet), with a **Vote To Open** card. Spots outside every listed city go to **Somewhere Else 🌎**.

Every spot is filed by its coordinates, not by the map you were on: a Jersey City or Hoboken spot saved from the NYC map goes to New Jersey (New Jersey is cut out of the NYC box by `NJ_EDGE`). This runs on every load (`refile()` in `logic.js`), so spots once filed under NYC, or under the old `nys` state map, move to the right map on every device. The New Jersey map (a state map, `data/nj-data.js`) was reopened in Nov 2026 so a New Jersey beta tester's spots have a home.

- **Website:** https://spottedinapp.com (intro page) with the web app at https://spottedinapp.com/app (also installs to the home screen). The Vercel address https://nyc-lovat.vercel.app serves the app at "/" too, as long as it stays in Vercel → project nyc → Domains. The iPhone app (`siteUrl` in `config.js`) and the share sheet call `/api` on https://www.spottedinapp.com; builds 38 and older still call nyc-lovat.vercel.app, so never remove that domain while they are in use.
- **iPhone app:** the same site wrapped with Capacitor, on the App Store (and TestFlight) as **"Spotted in: Places To Go"**.
- **Android app:** the same code, Capacitor Android in `native/android/`, not released yet (§8b).
- **Instagram / Threads:** @spottedin.app.
- **Accounts:** email and password; everything syncs between devices.

---

## 2. Working on it with Claude

### Apps to download (so Claude can make changes directly)

| Download | On | Why |
|---|---|---|
| **Claude desktop app** (claude.ai/download) | Mac | The main place to work. It links the chat to the Mac (Claude can update the Xcode project), has the built-in browser pane (Vercel, Supabase, App Store Connect, Play Console), and allows computer use for Xcode. Keep it open and the Mac awake while Claude works. |
| **Claude app** (App Store) | iPhone | Start or check on work from the phone. Changes to the code and the website work from here; anything on the Mac needs the desktop app open. |
| **Xcode** (Mac App Store) | Mac | Builds the iPhone app. You press Archive and Upload here. After installing, open it once to accept the license and install the iOS platform. |
| **Node.js LTS** (nodejs.org) | Mac | Runs `npx cap sync ios` / `npm run sync`, which copies the website into the iPhone app. |
| **Git** (comes with Xcode's Command Line Tools: run `xcode-select --install` in Terminal) | Mac | `git pull` keeps **Documents › Spotted In App** up to date with GitHub. |
| **TestFlight** (App Store) | iPhone | Installs and tests the beta builds. |
| **Spotted In** (via the TestFlight invite) | iPhone | The app itself, to check each new build. |
| **Google Chrome + Claude in Chrome extension** (optional) | Mac | Only if you'd rather Claude used your own Chrome instead of the built-in browser pane. |
| Android phone with **Google Play** (later, for Android) | Android | To test the Android build. No Android Studio is needed; GitHub builds it. |

Nothing else is needed: GitHub, Vercel, Supabase, App Store Connect, Google Cloud and Play Console are all websites.

### Apps and connections Claude needs
Set these up once. With all of them, Claude can change the code, put it live, update the iPhone project on the Mac, run database setup and manage TestFlight.

| App / connection | What Claude uses it for | How to set it up |
|---|---|---|
| **Claude Project "Spotted In"** | Holds the repo connection, the project instructions, these files and Claude's memory, so every new thread starts with the full picture. | Follow "Set up a new Claude Project" below. |
| **Claude Code** (optional, desktop app or terminal) | Working straight in the repo folder on the Mac: edit, run the app locally, commit and push. | Open **Documents › Spotted In App** in Claude Code. Check `git remote -v` points at `https://github.com/kotiskwok/spottedin.git`, then `git pull`. `CLAUDE.md` in the repo tells it to read this file first. |
| **GitHub** (private repo `kotiskwok/spottedin`, branch `main`) | Reading and editing the code, pushing changes, running GitHub Actions. **Every push to `main` deploys the website** (Vercel). Pushing any other branch makes a private Vercel preview. | https://claude.ai/connect-github (with access to `kotiskwok/spottedin`, and the Claude GitHub App installed on it). In the chat, ask Claude to attach the repo with **push** access. |
| **Claude desktop app on the Mac, linked to the chat** | Updating the Xcode project on the Mac: `git pull`, copying the website into the app, `npx cap sync ios`. | Keep the Claude desktop app open on the Mac. When asked, Claude requests access to **Documents › Spotted In App** and the **delete permission** itself (git needs it to replace files): approve both prompts. (You can also add the folder with **+ → Add folder** next to the message box.) Keep the Mac awake with the app open while Claude works. |
| **Built-in browser** (the browser pane in the Claude desktop app) | Checking the live site, Vercel deploys and logs, running SQL in Supabase, App Store Connect / TestFlight, Google Cloud, and reading Instagram / TikTok posts. | Stay signed in to these sites in the browser pane and approve them when Claude asks: `spottedinapp.com`, `nyc-lovat.vercel.app`, `account.squarespace.com` (domain and DNS), `vercel.com`, `github.com`, `supabase.com`, `appstoreconnect.apple.com`, `developer.apple.com`, `console.cloud.google.com`, `platform.openai.com`, `console.anthropic.com`, `instagram.com`, `tiktok.com`. |
| **Computer use: Xcode** (optional) | Looking at Xcode. Xcode is click-only for Claude, so it can't use Xcode's menus or archive. | Approve Xcode when Claude asks. **You** do Product → Archive → Upload. |
| **Google Play Console** (for the Android app, §8b) | Creating the Play listing, uploading Android builds, managing the closed test and testers. | Kotis makes the developer account at play.google.com/console ($25 one-time, ID verification). Then approve `play.google.com` in the built-in browser so Claude can fill in the listing. |
| **Claude settings: memory and past chats** | Remembering decisions and preferences between chats in the project, and finding earlier chats about the app. | claude.ai → Settings: turn on **Generate memory from chat history** and **Search and reference chats**. |
| **Vercel connector** | Reading deploy logs and runtime errors, checking which environment variables are set (never their values), domains and redeploying, without opening the browser pane. | claude.ai → Settings → Connectors → Vercel. The first time Claude uses it in a chat, it sends a link to give it access to the **kotis1** team: approve it. |
| **Network access for Claude's workspace** (optional) | Opening the live site and Vercel previews straight from Claude's own workspace (otherwise it checks them through the built-in browser). | claude.ai → Settings → Capabilities: add `spottedinapp.com`, `nyc-lovat.vercel.app` and `vercel.app` to the allowed domains. |
| **Design canvases and plan docs** (claude.ai artifacts) | Laying out visual options to compare before building, and plans for bigger features. | See the table below. Ask Claude to add a new row of options to the canvas that fits. |

### Set up a new Claude Project
1. Create the project and name it **Spotted In**.
2. Connect the GitHub repo **`kotiskwok/spottedin`** to it. This one connection is what lets Claude change the website, the web app, the server, and the iPhone and Android apps, because they all live in this repo.
3. Paste `Project Instructions.md` (in the handoff package) into the project's instructions.
4. Add `Spotted In Handoff.md` and `Project Notes.md` to the project's files. A new project starts with no memory, so the notes file carries over what earlier threads learned.
5. Check that the connectors are on: **Vercel** (team kotis1), and if wanted **Google Calendar** and **Higgsfield**. Gmail was added but its sign-in was never finished.
6. When a thread needs the Mac, approve **Documents › Spotted In App** on Kotis's MacBook Air (needed for iPhone uploads).

**What comes from where**

| Comes from | What |
|---|---|
| The repo | All code for the website, web app, server functions, iPhone app and Android app; `supabase/*.sql`; map data; store listing text and older store images; this file |
| The handoff package | Project instructions, project notes, logos, current App Store screenshots and listing text, the creator outreach tracker, screenshots of recent features |
| Only on Kotis's Mac | The Xcode signing setup, archives in `~/Library/Caches/SpottedInBuilds/`, and image files not yet on GitHub (§12) |
| Only in each service | Users' data and photos (Supabase), secret keys (Vercel), purchases (RevenueCat, App Store Connect), DNS (Squarespace) |

### Canvases, docs and mockups

| What | Link |
|---|---|
| Spotted In Icon Options (icons, share card, wallet, buttons, reviews, personality) | https://claude.ai/artifact/7mWakGhfPe7dfWubzZyqbW |
| Liquid Glass (Explore and Route options) | https://claude.ai/artifact/VSHDX3N2A8ht2vho1uCTdW |
| Spotted In · Website (website L1–L6, computer web app D1–D3) | https://claude.ai/artifact/2zCLpNT3YL4ZJYHCUXqj1e |
| Share card "C · Spot Preview" | https://claude.ai/artifact/B879k2jU4LJAzWApLStAVL |
| Rebrand directions A–G (Graphite, Midnight, Cobalt Glass, Field Guide, Spatial, Bento, Night HUD) | https://claude.ai/artifact/A7nZN9431v3zvTksmAE7Jd |
| Community features (verdicts, You Two, Friends Spotted This, Circles, recaps) | https://claude.ai/artifact/WCx2HSiY5VUwiDvfiMy9T5 |
| Beta polish options (Map, Explore, votes, Friends, Creator Guides; the current screens came from here) | https://claude.ai/artifact/CW1J3XTRx4CuTvtAdTEe5W |
| Creator Guides: design and logistics | https://claude.ai/artifact/3zSEAiMmFToPVzeiMr5Fa1 |
| Creator Terms (draft) | https://claude.ai/artifact/WyWgcMYMyi8WBU2KFkHCoa |
| Creator partnership packet (deck for influencers) | https://claude.ai/artifact/LCvyCwCWAjoTx5H6qakXWf |
| Guide share posts and stories (stories: B with three stops; posts: A) | https://claude.ai/artifact/TDaVMKiNQoSipG6GjPG5Xk |
| S logo launch animation options | https://claude.ai/artifact/RzUyBngegBKDKJ1gcVdFk6 |
| Paid lists plan | https://claude.ai/artifact/1KS1g5RXLubChVTVKkZK7f |
| Promo kit captions and posting calendar | https://claude.ai/artifact/HLLg4tS3X15ym2M38w8f69 |
| Island Line mockups (the shipped design) and earlier round-3 directions | `design/` on the `claude/design-round-3` branch (open `design/index.html`) |

### Before each working session
1. On the Mac, open the **Claude desktop app** and open the chat there (keep the Mac awake).
2. If Claude needs the Mac's project, approve its folder access and delete permission prompts for **Documents › Spotted In App** (or add the folder yourself with **+ → Add folder**).
3. Stay signed in to Vercel, Supabase and App Store Connect in the built-in browser pane.
From the iPhone Claude app you can still change the code and the website; only the Xcode steps need the Mac.

**What Claude won't do (you do these):** type or paste passwords or API keys, accept Apple agreements, and turn on account security settings. Claude opens the right page and tells you exactly what to click. (Since December Claude can build and upload the iPhone app itself through a Remote Control session on the Mac, §8. Submitting to Apple still waits for Kotis's go-ahead.)

### How Kotis likes to work
- **Design first:** new looks are laid out as options on the design canvas, Kotis picks or mixes, then Claude builds the chosen one.
- **Follow the canvas exactly:** once a design is picked, match its sizes, colours and positions. Don't approximate it with the app's existing styles.
- **Every new change goes into the build that's pending**, rather than waiting for a later version.
- **Preview before shipping:** for bigger changes Claude builds on a separate branch, shows screenshots from the real app (and the Vercel preview link), and only merges to `main` after "ship it".
- **After shipping:** bump the iPhone build number, update the Mac's Xcode project, and keep this handoff (repo `HANDOFF.md`) current.
- **Decisions are Kotis's:** when a choice changes the app's direction, lay out the options with a recommendation and wait for a pick. Anything that can't be undone (production data, sending messages, App Store submissions) waits for a clear go-ahead.
- **Copy for social posts:** Claude drafts, Kotis posts. Kotis finds "bestie", lots of "!!" and train puns a bit cringe in marketing copy.

### Starter message for a new chat
> I'm working on my app **Spotted In** (GitHub repo **kotiskwok/spottedin**, website https://spottedinapp.com, web app https://spottedinapp.com/app, iPhone and Android apps via Capacitor in `native/`). Please read `HANDOFF.md` first (it's in the project files, and also in the repo), and make sure you have the repo with push access. Work on a branch, show me screenshots or a Vercel preview, and only merge to `main` after I say ship it. Then help me with: [your request].

---

## 3. Voice and copy rules (follow these for every word in the app)

- **Voice:** friendly group-chat energy, playful and a little extra. Examples: "Stuck it on the map!!", "Been there, ate that.", "Your map is empty, bestie.", "Gone. Spot deleted.", "Invite link copied. Go send it!", closed spots show "Asleep · Back Tue 8 AM". Errors stay calm and helpful: "Couldn't reach the server. Check your connection?"
- **"!!" sparingly:** only for big moments (the save toast and the welcome toast). A single "!" now and then. Mostly plain periods.
- **Capitalization (Kotis, Dec 21, the current rule):** **Title Case** for titles, headings, buttons, chips, labels, tags and list names, with small words lowercase unless first or last ("Add a Spot", "Back to Map", "8 of 10 Earned"); particles stay capital ("Sign In", "Spotted In"). **Full sentences use normal sentence case**: hints, messages, toasts and numbered how-to steps. A Dec 18 pass put full sentences in Title Case too, so much of the app still breaks this rule; only the Google Maps import follows it so far (§12).
- **One sentence per line:** messages, toasts, empty states, hints, tips and onboarding show each sentence on its own line (`Lines()` / `noteLines()` in `view.js`). Write separate sentences rather than joining them with dashes.
- **TestFlight "What to Test":** always an introduction to the whole app, written from Kotis's point of view, because Kotis keeps inviting new people to beta test. Use the standing notes in §8 for every build (update them only when a feature is added or removed). Never write them as a changelog.

---

## 4. Screens and features

### Layout (Island Line)
- **Tabs** are a small glass capsule at the top: **Map · Explore · Plans · Friends** (`TabBar` in `view.js`). **Plans** has a **Today / Lists / Guides** switch under it, which fades while you scroll down. A badge on Plans counts spots in today's plan; on Friends, friend requests.
- Your photo sits top right on every tab and opens **Your Profile**. On the Map tab a round blue **+** (Add a Spot; orange in dark mode) sits bottom right. The old "Search or Paste a Link" bar at the bottom is gone.
- While a spot, directions, a list or Friends is open, the tabs and island hide.
- **Swipe back (phones):** swipe right from the left edge to go back one step: close the open sheet, spot, list, guide or profile, or return to the tab you were on before. A blue arrow follows your finger; letting go past 64 px goes back, pulling back cancels. Nothing happens when there's nowhere to go back to, or when it would lose a started guide or story photo. The rules are in `backStep()` in `src/back.js` (add a line there for any new page or sheet).

### Map tab
- **Apple Maps** base map (MapKit JS), dark scheme in dark mode. If it's unavailable, the app draws its own map in Apple Maps colours.
- **Pick a City:** the yellow city chip opens it. US cities are grouped by state and Canada under one heading, then the rest of the world, then Everywhere Else once you have spots there. Coming Soon rows show your spot count and "N Want It" with a **Vote** button.
- **Chips row** under the tabs: the yellow **city chip**, then the category chips (below).
- **Chips:** All Spots, **Open Now** (only spots open right now, in that map's local time), then the categories.
- **Pins:** a frosted ring with the category's line icon (34 px, 54 px when selected; `pinHtml` / `syncOne` in `logic.js`).
- **Nearest to You:** a glass pill bottom left once your location is known. **My Location** and **Map Layers** buttons sit above the + (if location fails, tap where you are).
- **Map Layers** (per map; bike docks show live counts). Everything starts **off**, transit lines and stations too, so the map stays clean and fast (`LAYERS.sub2` in `logic.js`):

| Map | Layers |
|---|---|
| NYC | Subway, Bus routes, Citi Bike |
| Singapore | MRT/LRT, Buses |
| Hong Kong | MTR, Buses, Trams, Ferries |
| Toronto | Subway/LRT, Streetcars, Buses, Bike Share Toronto |
| Boston | The T stations, MBTA Buses & Silver Line, Ferries, Bluebikes |
| Washington, DC | Metro stations, Metrobus, Capital Bikeshare |
| Burlington | GO stations; Burlington Transit routes |
| Hamilton | GO stations, B-Line & A-Line stops; HSR bus routes |
| London | Tube, Elizabeth line, DLR & Overground stations; London Buses; River Boats (Uber Boat by Thames Clippers) |
| San Francisco Bay | BART, Muni Metro, Caltrain, F line and cable car stops; Muni & AC Transit buses, ferries, Bay Wheels |
| Tokyo | Train stations (no bus layer yet) |
| Taipei | MRT stations (no bus or YouBike layer yet) |

- **DC map:** Metro stations from OpenStreetMap; neighborhoods grouped by DC quadrant (Northwest, Northeast, Southeast, Southwest, split at the Capitol) plus Arlington, Alexandria, Maryland and Northern Virginia. Metrobus lines come from the weekly route Action (`dc:bus`).
- While a spot or directions are open, the header, chips and side buttons hide.

### Place card (tap a pin)
- Photo banner (your own photo, or the spot's first Google Maps photo), category, neighborhood and source, the name in two weights, and **hours** ("Open · Closes 10 PM", "Closes Soon · 10 PM" in orange, "Asleep · Back Tue at 8 AM").
- **Quick bar** (`quickBar` in `view.js`): a bold navy bar with the **fastest way there from Home** in any mode (icon and label) and the **price** with a hint ("$80+/Person"). With no Home set it says Set Home for Travel Times. Notes show one sentence per line.
- Under the bar, a small chip with the **nearest station**, its line badges and the walk (tap for Get There). A tap-to-call **phone number** sits under the hours when Google lists one.
- **In a Creator Guide:** a card when a published guide includes the spot.
- **Friends Say:** friends' verdicts on this spot (Loved It / It Was Fine / Skip It).
- Round buttons: open the source post, **Plan** (blue), **Visited** (green), **To List** (yellow), **Photo**, **Edit**. Then one blue **Get There**. Visited opens **How Was It?** (verdict) and **Who Came with You?**.
- **Reserve A Table** (restaurants, or any spot with a booking link): only ever the restaurant's **one real booking page**. A saved link (from the post, or the Edit sheet's **Booking Link**) opens directly ("Book On Resy"). Otherwise **Find Their Booking Page** asks `/api/booking` and saves the link on the spot. It first checks the restaurant's own pages (`api/_bookfind.js`): the website Google lists and its Reservations page (Resy/OpenTable/SevenRooms/Tock links and widgets, or the page itself when it has a booking form), its Instagram bio link (from the website, or the author/@mentions of the post the spot was saved from), and link-in-bio pages (Linktree, Beacons…). Only if that finds nothing does Claude search the web and open pages (web search + web fetch); its link must appear in a search result or a page it opened, on a booking site or the restaurant's own site. Google Places still says whether it takes reservations at all. If there isn't one: "Walk-In Only" / "No Online Booking Found" (remembered 30 days), with **Check Again** and **Add Their Link**.
- **What To Order:** yellow chips under the notes (the first gets a ⭐; shops say "What To Get"). The AI fills them from the post (`must_order`); edit them in the Edit sheet (comma-separated). Spots without any get **✨ Find What To Order** (Claude web search via `POST /api/booking` with `kind: 'order'`; "nothing found" is remembered 30 days in `orderChk`).
- **Events:** a spot can carry a dated event (pop-up, market, supper club): an orange banner "📅 Holiday Market · Wed, Nov 25 – Nov 29 · 11 AM · In 5 Days". The AI fills it from the post; edit it in the Edit sheet (Event, Starts, Ends, Time). The map's **Events 📅** chip shows only upcoming ones. Once the last day has passed (map's time zone) the spot drops off the map, Explore, nudges and the public map, but stays saved.
- **Friend Score:** "★ 4.5 · Friend Score · Sonia & Mei": the average stars from people you share lists with (their reviews, matched by `gid` or by name). Loaded in one query when your lists load (`loadFriendScores`).
- **Reviews:** at the bottom of the card. Stars, a comment and a photo. Everyone who saved the same place (matched by Google place id, `gid` on the spot) reads them. Edit or delete your own; **Report** (hidden for you, hidden for everyone at 3 reports) or **Block** someone. Needs `supabase/reviews.sql` run once in Supabase.
- **Swipe the card down to close it.** From Explore, that returns to the deck.

### Get There
- Start from **My Location**, **Home** or **Somewhere Else** (any address). **Change Home** is here, in Today and in Your Account.
- A row of **Subway / Walk / Drive** buttons with their times sits on top (Fastest marks the real quickest); it shows one option's steps at a time. Driving (or a taxi) is offered on every trip, listed after transit and walking.
- In the cities: an estimated route by subway/MRT/T/streetcar/tram/ferry with line badges, transfers and walking legs, compared with walking, drawn on the map in each line's colour.
- Each option opens Apple Maps or Google Maps for live times: every map link asks which one first (`MapsPicker` in `view.js`, `openMaps` / `mapsDir` / `mapsPlace` in `logic.js`; use `openMaps` for any new directions link). Drag the sheet up for full height.

### Explore tab
- A full-screen swipe deck of your saved spots on the grid (design "Explore B"): one big card per spot, with **Filters**, Open Now and category chips above it, then a line with the match count and **See All**. Follows light and dark mode.
- **Swipe right = Plan, left = Skip, tap = place card.** There are no Skip / Plan buttons; the first card shows a swipe hint, and the card floods green or red as you swipe.
- **Filters** opens a sheet with search by name, **Vibe Search** (type "somewhere cozy for a rainy day"), Open Now, Haven't Been, category, price and neighborhood, plus **Clear All**, **See All as a List** and **Show N Spots**.
- The deck ends with "That's All" (**See All** / **Shuffle Again**) and **Want More Spots?**, which leads to Creator Guides. An empty map offers **Browse Guides**.
- Code: `FeedScreen`, `FeedCard`, `FeedSearch` in `view.js`; `feedItems`, `feedCount`, `feedWhenChips`, `feedCatChips`, `feedFilterN` in `renderVals()`; deck logic in `deckList`/`deckAct`/`deckDown`/`deckMove`/`deckUp`.

### Plans → Today (plan a day)
- A glass panel above **Start Route** shows the day as a **strip map**: times above, walks between, tap a stop to open it. **Edit** switches to the stop cards below. The route is drawn in blue.
- The map fills the screen. A glass bar on top shows the trip time, stop count, ride/walk and finish time; its navy button is the start point (**First Stop / Home / My Location**) and opens a glass panel with the start choice and **Leave At**.
- Stops are glass cards you swipe sideways above **Start Route** (dark tinted glass; asks Apple Maps or Google Maps): stop number and photo, time, name, area, stay length (tap to change), the leg from the stop before (tap for live times in Google Maps), ‹ › to reorder and ✕ to remove. The last card is the finish time with **Clear Plan**. **Plan A Day**, **Auto-Order** and **+** float above the cards.
- Code: `PlanScreen` in `view.js`; `planStartOpen` in state; the map fits the route between the top bar and the cards (`syncPlan`).
- **Zooming:** a pinch works anywhere on the screen, even with a finger on a glass panel (`planGestures`). Once you zoom or move the map it stays put (through GPS updates and leaving the tab) until the plan's stops or start change, which fits the route again.
### Plans → Lists (shared trip lists, e.g. "Sonia's Visit")
- Lists show as photo covers with a ticket stub; the details below still apply inside a list.
- **Title:** "<First Name>'s Lists" ("Kotis' Lists" when the name ends in s), with a navy **+ New** pill.
- **Tabs:** **Upcoming** (dated, not over), **Anytime** (no dates, or done), **Shared** (with or from friends).
- **Boarding-pass wallet:** the front list is a pass with its photo on top (and a **Photo** button), a three-letter code (SON), name and countdown; then arrive/depart dates, Spots / Days / Travel, a torn perforation, and a stub with the people, "Sonia Is Here · Editing" when someone has it open, and a code: on your own lists a **QR code of the invite link** (tap it to open Share & Invite with a large QR to scan); on lists shared with you, a decorative barcode. Lists behind show as colour tabs with their code and countdown. **Hold a pass and drag to reorder** (haptics on iPhone); the order syncs.
- **Live line** below the wallet: the latest spot a friend added in the last 3 days ("Sonia added Lucali to Day 1 · 2 MIN"), or Up Next.
- **Inside a list ("Day Timeline", design LS4):** a slim header (back, the list name and dates (tap to **Edit** name, days, start date, photo), a map button, the people (tap to **Share & Invite**)). The days run down a timeline, each with its date, **Route ↗**, its stops (photo, area, who added it, "2 IN" tallies) with travel time between them, and a dashed **Add To Day N** slot. Spots on no day sit at the top under **Spots to Sort**, so people can add everything first. **Press and hold a spot, then drag it** onto a day or to a new place in a day. Each day has **Shortest Route** (3+ spots, reorders by travel time) and **Directions**. Tap a stop for its card, which also has day chips. The **From My Map** picker adds straight to the chosen day and has **Paste A Link Or Search** for a new spot.
- **Settings on a shared list:** everyone who can plan can rename it, add their own friends and use the invite link. Only the owner changes what people get, removes people, deletes or sells it (`supabase/list-settings.sql`). **Edit List** ends with **Delete List** (or **Leave This List** on a friend's list); it takes a second tap.
- **Add Friends** in the Share sheet puts a friend on the list in one tap and sends them a push (no invite link needed).
- **Per stop:** **I'm In / Skip It** votes with counts and who's in, and one **note per person** for the group ("Add Your Note For The Group").
- **Share & Invite** (owner): **Just This List** (friends can add, sort, remove), **Just My Map** (view-only, never your home) or **Both**, by invite link `/?join=<code>`, shown as a link and a QR code (`QR()` in `view.js`, `vendor/qrcode.js`). Friends sign up with a name and land on the list. Edits sync within about a second.

### Add A Spot (+)
- **Paste A Link** (TikTok, Instagram, Threads, Google Maps, any site). AI fills in the spot:
  - **TikTok:** caption, location tag, auto-captions, watches the video (frames plus speech-to-text), or every photo of a photo post.
  - **Instagram:** caption, every carousel photo, and watches reels.
  - **Threads:** text and image. **Google Maps:** the exact place and pin.
  - **Booking links** (Resy, OpenTable, Tock, SevenRooms, Chope) in the post or notes are matched to their place and saved. Only links really in the post are kept.
- Posts with several places show a checklist with **Add All To My Map**; every place comes back pinned (Google place search; for chains, the branch at the post's street address). If the spots are on another of the app's maps it asks ("These Spots Are In Boston. **Switch To BOS** / Stay In NYC").
- **Places with several locations** are one spot with a pin for each location on the same map (`p.locs`, `p.locT`; `fetchLocs`, `locsOf`, `atLoc` in `logic.js`; `branches` in `api/places.js`, `branchesOf` in `api/_match.js`). Tap a pin, or a neighborhood under "3 Locations" on the card, and the address, station, travel time and Get There use that location. Hours and phone only show for the location you saved. Each spot is looked up once in the background, saved ones too: one cheap Google autocomplete call, then a text search only when the name shows up twice. A branch must have the same name and the same website as the saved place, so a stranger called "Joe's Pizza" isn't pinned. Lists, plans, friends and public maps keep the saved location. Check with `node scripts/test-branches.js`.
- **From A Video:** pick a video on the phone; audio and stills are pulled on the phone and AI finds the places.
- **By Name:** Google suggestions as you type (current map's area), or **Search The Web** (AI with web search).
- Then location (address, dropped pin or neighborhood), Category (or **+ New Category**), Price, Neighborhood, Notes and, for restaurants, **Booking Link**.

### Sharing into the app
- **iPhone app:** **Share → Spotted In** (design "C · Spot Preview", canvas https://claude.ai/artifact/B879k2jU4LJAzWApLStAVL): the share sheet closes at once with a faint "Reading The Post…" banner and uploads the link with this phone's share key to `/api/extract` in the background. The server (`api/_share.js`) reads the post like Add A Spot, saves the result as a share job and pushes "Spotted Lucali On The Map!!" · "Carroll Gardens · 18 min." · "Get the vodka pizza." with the spot's photo (added by the `NotificationService` extension) and **Plan It / Open Spotted In / Undo** on press-and-hold (categories in `AppDelegate`). When the app opens, `takeShareJobs` adds the spots (tagged `job`) and skips those links; a failed read falls back to Add A Spot with the link. Needs notifications allowed and `supabase/share.sql`; the share key is made on sign-in (`ensureShareKey`) and removed on Sign Out. Without a key or notifications it falls back to the "Saved To Spotted In" banner or ticket. The minutes in the banner are a rough estimate; the place card has the real one.
- **Website:** `https://spottedinapp.com/app?add=<link>` opens Add A Spot with the link (Android share menu via the web manifest; works with an iPhone Shortcut).

### Account, welcome and tour
- **Sign-in screen** (design SI1 · Frosted Over Your Map): a blurred, drawn map with colored pins (`AuthBackdrop`, night map in dark mode) behind a frosted glass card with the logo, email/password and a show-password eye, plus a glass **New Here? Create An Account** pill. Invite links show "Kotis Invited You".
- **Welcome steps:** name, home city (NYC, SG, HKG, TO, BOS or DC) and optional home address, then **Show Me Around**.
- **How-to tour:** seven steps (**Save, Map, Explore, Plan, Lists, Friends, Guides**), with icon tabs, swipe or Next/Back, and Skip. Reopen from **Your Account → How to Use Spotted In**. Copy lives in `TOUR` in `view.js`, pictures in `img/tour/`.
- **Forgot Password?** on the sign-in screen emails a reset link. It opens the web app at `/app` (not `/`, which is the intro page) on Your Account → Password; app users then sign in in the app.
- **Launch animation:** on the iPhone app and home-screen app, the S writes itself from stop to stop, then fades into the app (overlay in `index.html`). It plays only when the app was closed and opened again. When the phone cleared the app in the background, it opens without the S, on the tab you left (`nycList.tab`). Each real start has its own id: `SceneDelegate.swift` keeps it in iOS's saved state, which iOS deletes when you swipe the app away; `MainActivity.java` does the same with Android's.
- **Your Profile** (tap your photo): stats, badges (tap one for a big share picture), **Your Pass** (the colour of the card friends see; `PASSES` in `view.js`, a new special edition each month; New Year runs through Jan 31), Creator Guides, and the gear for Your Account.
- **Your Account:** profile photo, sync status (reached from the Friends drawer's **Your Account** row), **How To Use Spotted In**, **Appearance** (Automatic / Light / Dark), **Nearby Nudges** (on/off, per device), **My Public Map**, Sync Now, Sign Out, **Delete My Account** (tap twice), and links to the Privacy Policy and Terms of Use.

### Friends
- **Friends' spots open** from the activity feed, circles or your own spot's Friends line: the same card as your own spots with a grey address pin, Reviews, **Save** and **Get There** (`frOpenSpot`, `FriendSpotSheet`). There is no Unsave button on it; Kotis had it removed. Saved on the Activity page still toggles off.
- The **Friends** tab opens a white panel on the grid with **Your Friends**, friends' faces, underline tabs **Activity** / **Circles** / **Friends · N**, then **What My Friends See** and **Your Account**. A badge counts friend requests.
- **Swipe:** a swipe in from the left edge used to open Friends; it now goes back (see Layout).
- **Activity:** "Sonia added Lucali · 2h" (only for friends who share everything) and "Mei went to Thai Diner" (when they mark Been There), last 45 days, grouped Today / This Week / Earlier, each with **+ Save To My Map**. Visits carry the friend's verdict as a sticker, with **Me Too**.
- **Verdicts:** after Been There you can say **Loved It**, **It Was Fine** or **Skip It** (`VERDICT` in `view.js`). The verdict rides on the spot (`place.verdict`) and reaches friends through the friend snapshot like Been There does (no table of its own). Verdicts are friends-only. They show as **Friends Say** on place cards.
- **Circles:** small friend groups ("Brunch Girlies", "Work Lunch") with their own letter and colour, like a subway line. A circle page shows who's in it, **Pick A Spot For Us**, and what its people did lately. Up to 20 members, all the owner's friends. Code in `src/friends.js`; data in `nyc_circles` (`supabase/circles.sql`, needs `friends.sql` first; if the table is missing the app shows a setup note).
- **Friend's profile:** photo, Friends Since, counts, tabs **Lists / Saved / Been There** (lists open to show their spots), **…** → Remove Friend (they aren't told).
- **Usernames:** everyone without one gets a **Pick A Username** popup after the welcome steps or the next time they open the app (`UsernameGate`, `frNeedUser`). Pick one in Add A Friend or Your Account (`@kotis`: 3–20 lowercase letters, numbers, _ or ., unique, optional). **Find by username** in Add A Friend searches as you type (starts-with, 8 results, only people who picked one) with Add / Requested / Accept / Friends.
- **Add A Friend:** share or copy your link `/?friend=<code>`. Opening it sends you a request (or makes you friends straight away if you'd already asked them); you tap **Accept** or **Decline**. Sent requests can be cancelled; friends can be removed.
- **What Friends See:** **Everything** / **Only Places I've Been** / **Nobody** (the default), which of your lists friends can open, and per spot the Edit sheet's **Keep This One From Friends** switch (`place.fpriv`). Never home, notes or plans.
- Code: `src/friends.js` (`friendVals()`), views `FriendsDrawer`, `FriendProfile`, `FriendAddSheet`, `FriendSeeSheet` in `view.js`. Data: `supabase/friends.sql` (`nyc_friend_profiles` with a snapshot the app rewrites 4 s after your spots or lists change, `nyc_friends`, `nyc_friend_requests`, RPCs `nyc_friend_me/add/accept/remove`, `nyc_friends_state`, `nyc_friend_preview`). A spot's added time comes from its id (`p<timestamp>`); Been There time is `place.vat`. Friend Score also counts friends' reviews.
- **Friends page (Friends A, Dec 2026):** on the phone the Friends tab opens a full page (`FriendsPage` in `view.js`): story rings, Activity · Friends · Circles, activity cards with a heart (likes, `nyc_likes`) and Save. The docked computer panel is still `FriendsDrawer`. **Went with:** on Been There, "Who Came With You?" stores `place.with = [{id, n}]`; it goes in the friend snapshot and the feed says "went with".
- **Stories** (`src/stories.js`, `supabase/stories.sql`, views `StoryComposer` / `StoryViewer`): a photo (Add opens the in-app camera, `StoryCamera` / `storyCamOpen`: live camera via getUserMedia, shutter, flip, camera roll button bottom left; if the camera can't start it offers the phone's own camera) tagged to one of your spots, seen by friends for 24 hours. The editor works on the photo like Instagram: filters, words (drag; pinch with two fingers to resize and twist to rotate; scroll to resize on a computer), drawing, and a spot sticker: a centered "— SPOTTED IN —" name tag with the spot's name and area in spaced capitals (drag, pinch, twist; tap it to cycle its looks, `STICKER_LOOKS`, liquid glass first). The sticker uses `SR()`/`RAW()` instead of `S()` so the app's Title Case and tracking rules don't change it. The photo fills the screen: the picture is 1080 wide and as tall as the phone's shape (`storyAR()`, 9:16 to 9:21.6). `storyRender()` draws the same thing into that JPEG, so keep it in step with `StoryComposer`. The photo is `avatars/<user id>/story-<id>.jpg`. Report (`nyc_story_reports`, hidden for you; at 3 reports hidden for everyone) and Block (`nyc_blocks`, shared with reviews) are in the "..." menu. Seen stories are kept on the device (`nycList.storySeen`). Your ended stories and their photos are deleted the next time you open Friends. Needs `supabase/stories.sql` run once. The story editor (`StoryComposer`, `storyRender()` in `stories.js`) works on a 9:16 frame: Aa words (drag, tap to edit, colors, background, S/M/L), drawing, 7 filters (canvas `filter`, or `storyPixels()` where the canvas can't), and a draggable spot sticker, all baked into one 1080×1920 JPEG.
- **Share Your Guide** (`src/guide-share.js`, `GuideShare` in `view.js`; canvas https://claude.ai/artifact/TDaVMKiNQoSipG6GjPG5Xk): opens from Share on a guide and from "Your Guide Is Live!". **Story** (1080×1920) is the full cover with the title, price and the first three stops as a train line; **Post** (1080×1350) is the cover on top with up to five stops. A paid guide's pictures never name a spot after the free three, even when its creator shares it. Share copies the guide link first, for a Link sticker or a bio. **Save Picture** downloads on the web and saves to Photos in the iPhone app (`savePicture` in `AppGroupPlugin.swift`, needs a new build). Android can only share the link for now.
- **Badge posts** (`src/stories.js`, `BadgeEarned` in `view.js`): the first time you earn a badge a "New Badge!" card pops up with Share (a 1080×1920 story-size picture with the big sticker, sent with the browser's file share where it works, otherwise the text and link). When each badge was earned is kept per account on the device (`nycList.badgeAt.<user id>`) and shared in the friend snapshot as `badges: [{k, t}]`, so friends' feeds say "earned a badge". Tap an earned badge on Your Profile to share it again.

### Saved sign-in (iPhone)
- iOS offers **Save Password?** after you sign in and fills your email and password next time (Face ID / passcode), through the Passwords app. This works because the app and the site are linked: `webcredentials:nyc-lovat.vercel.app` in `App.entitlements` (Associated Domains) and `/.well-known/apple-app-site-association` on the site (team KQ79GMTSY2, bundle `com.kotiskwok.nyclist`). The sign-in form uses `autocomplete="username email"` and `current-password` / `new-password`.
- The Supabase session is also kept in the iPhone's Keychain (`AppGroup.keep/recall/forget`, used as the auth `storage` in `sync.js`), so iOS clearing the web view's storage doesn't sign you out. Sign Out removes it.

### List notifications
- When you add spots to a shared list, everyone else on it gets an iPhone notification a few seconds later, grouped: title = the list's name, body "Sonia added Lucali, Thai Diner and 1 more to Day 1." Tapping it opens the list. Nothing is sent for lists only you are on.
- iPhone: `@capacitor/push-notifications` (asks with the share banner's prompt, `NYCNative.askNotify`), `aps-environment` in `App.entitlements`, `AppDelegate` forwards the token. The token is saved to `nyc_push_tokens` on sign-in (`savePushToken`) and removed on Sign Out.
- Server: `POST /api/account` `{action:'notify', trip, names, day}` (`queueListPush` in `logic.js`, called from `addStopsTo`). It gets the other members' phones from `nyc_push_targets()` with the sender's own sign-in and sends through Apple's push service (HTTP/2, `api.push.apple.com`, sandbox for Xcode builds). Needs `APNS_KEY_ID` and `APNS_PRIVATE_KEY` in Vercel and `supabase/push.sql`.

### Nearby Nudges
- While the app is open and location is already allowed (it never asks itself), a glass banner slides in from the top: "PSST · 3 MIN AWAY · Devoción · Get the Vodka Pizza." with **Show Me** / **Not Now**.
- Only unvisited, open (or unknown hours) spots within ~600 m; at most one every 90 minutes; the same spot once a week (`localStorage['nycList.nudge']`). Code: `nudgeWatch`, `checkNudge`, `Nudge()` in `view.js`. Not yet when the app is closed (that needs "Always" location and a native iOS piece).

### Public Profile Map (`/m/<slug>`)
- Your Account → **My Public Map** → **Make My Map Public** gives a link like `spottedinapp.com/m/kotis-ab12` that anyone can open in a browser. Pick **All Spots**, **Been There** or **Hand-Picked** (the Edit sheet's **On My Public Map** switch). **Share My Map**, **Turn Off**.
- `map.html` (vercel.json rewrites `/m/:slug` to it): Apple Map with pins, a city switcher, category chips, a list, and a spot card (photo, What To Order, event, Open In Google Maps, See The Post). Reads `nyc_public_maps` with the public key.
- Never home, notes, plans or lists. The app rewrites the row 4 s after spots change (`publishPub`). Needs `supabase/public.sql`.

### Web app on a computer (design D3, restyled Dec 21 2026 to match the iPhone app)
- Wider than 1024 px (and not the iPhone app): `DeskApp` in `view.js` instead of the phone layout. The main map fills the window; a glass top bar with the S Line logo and "Spotted In", the yellow city chip, the same tab capsule as the phone (**Map · Explore · Plans · Friends**; Friends drops out when it's docked), a "Search or Paste a Link" pill and the blue + (both open Add A Spot), and your photo; a 400 px sidebar in the sheet style (solid `#F7F7F8` with the grid) showing the tab's screen: **Your Spots** (`DeskSpots`, the map's spots with white chips and white rows), Explore, or Plans with the phone's **Today / Lists / Guides** switch floating at its top; the place card, a list stop or Get There floating on the right; every sheet (Add A Spot, Your Account, Friends, sign-in, city picker…) in a window in the middle. `--st` / `--sb` shift the phone screens' spacing inside the sidebar and window.
- On screens 1280 px and wider, Friends is docked on the far right and always open (`FriendsDrawer(v, true)`, `frDock`, `state.deskWide`); the top bar, place card and map buttons make room for it, and your photo opens Your Account. Narrower computers keep Friends behind your photo.
- `state.desk` follows `DESK_MQ` (min-width 1024px and min-height 620px) through a matchMedia listener; maps are resized when it flips.

### Website (spottedinapp.com, Island Line)
`home.html` (English, at `/`) and `home-zh.html` (Cantonese, at `/zh`) are written by `scripts/home/build.py` from one
template: edit the strings or template there and run `python3 scripts/home/build.py`, then commit both pages. The hero is
the Island Line map (`scripts/home/map.html`) under a glass card; lines draw in, pins drop, the map zooms as you scroll.
Phones are drawn in CSS (`.ph`, `phone()` in `build.py`) around
real 1320 × 2868 app screens kept in `media/site/` (`-zh` for Cantonese; the guide screen is English only), so a screen can't
stretch. To add a screen, save it there 660 × 1434 as WebP and add its alt text to `shot_alt` / `ALT`. After the steps come three
big screens, friends and circles, guides and the Pass, a grid of smaller features (`more`), city tiles and a closing card.
`creators.html` / `creators-zh.html` (`/creators`, `/zh/creators`) come from the same script. Everything is still with reduced
motion. The 中文 / English switch is in the nav and footer.

### Duplicates and photos
- Duplicate spots (same `gid`, or the same name within ~150 m on the same map) fold into one automatically (`dedupeSpots` / `foldDupes`): the most complete copy stays and fills gaps from the other; plans are repointed.
- One description per spot when copies fold (`mergeNote`): a note you typed beats the AI's, and two AI notes become one. `place.noteBy` says who wrote the note (`auto:` or `me:` plus a hash of the text). Notes saved before it existed count as unknown and are never dropped. `node scripts/test-notes.js` checks the rules.
- **Repeated Descriptions** (Your Account, and a link on the spot card; both show only when there are some): lists every spot that kept several descriptions from before, first one ticked, and fixes them all with one button.
- Spot photos: `/api/photo` finds the place on Google (by `gid`, else Text Search near the pin, name must match), then uses the place's own website share image (og:image, `api/_siteimg.js`; Claude checks it's a real photo, not a logo or menu), else Google's first photo at 1200 px (one paid download; the old six-photo AI compare was dropped Dec 18 2026 after a $553 Places bill). Every answer is saved in the private Supabase Storage bucket `gphotos` (photos 30 days, "no photo" 14 days), so repeat views skip Google; `x-photo` says saved / site / google / none, and `GET /api/photo?probe=store&app=ios` checks the store. CDN cache a month on top. Your own spot photos save at 1600×1200, list photos at 1000×1000.

### Spotted In Plus (paid tier)
- **Free:** 10 AI reads a month and 3 lists you own. **Plus** ($3.99 a month or $29.99 a year, 7-day free trial on yearly): unlimited AI reads (a hidden fair-use ceiling of 500 a month) and unlimited lists. Joining friends' lists, saving by name, maps, Explore, Route, friends and reviews are free for everyone.
- **AI reads** = paste a link, Share → Spotted In, From A Video, Search The Web, Vibe Search, Find What To Order, Find Their Booking Page. A read counts only when it works; the meter resets on the 1st (UTC). Counted in `nyc_ai_usage` (`supabase/plus.sql`, functions `nyc_ai_used` / `nyc_ai_add`; nobody can lower a count).
- **Server:** `api/_plus.js`. `aiGate()` runs right after `requireUser` in `extract`, `find`, `vibe` and `booking` (and `aiCheck()` in `_share.js` and `transcribe`); over the limit it answers **402** `{plus:'ai'}`. `POST /api/account {action:'plus'}` returns `{plus, used, limit, lists, enforce, web, until, store, renews, trial}`. Who has Plus comes from RevenueCat (`GET /v1/subscribers/<supabase user id>`, entitlement **plus**).
- **Switch:** nothing is blocked until `PLUS_ENFORCE=1` in Vercel. Until then reads are counted only.
- **App:** `src/plus.js` (loaded before `view.js`): `NYCPlus` (RevenueCat Capacitor plugin on iPhone), `plusVals()`, `PlusSheet` (the paywall) and `PlusRow` (Your Account → Get Spotted In Plus). Any AI answer with `plus` opens the paywall (`plusHit`). The list limit wraps `openNewTrip` and `createTrip` and is checked in the app only.
- **Buying:** iPhone = Apple in-app purchase through RevenueCat (`@revenuecat/purchases-capacitor` in `native/package.json`, public key `revenueCatIos` in `config.js`). Website = RevenueCat Web Purchase Link (`PLUS_WEB_LINK`), with **I Paid. Turn On Plus** to refresh. The RevenueCat app user id is always the Supabase user id.
- **Free Plus for people Kotis picks** (`supabase/referrals.sql`): beta testers go in `nyc_plus_comps` by email (`insert into public.nyc_plus_comps (email, note) values ('friend@example.com', 'Beta tester');`, optional `until` date). **Plus codes** for friends live in `nyc_plus_codes` (`insert into public.nyc_plus_codes (code, note, uses_left, months) values ('BESTIES', 'Best friends', 5, null);`); using one adds the person's email to `nyc_plus_comps`. Both work without RevenueCat (`plusOf` checks `comp` from `nyc_ai_used` first).
- **Invite codes ("Give 3, Get 3"):** everyone gets a 6-letter code (`nyc_ref_code()`) and the link `/?ref=CODE` (kept in `localStorage['nycList.ref']` and used after sign-in; `middleware.ts` sends `?ref=` to the app). A new account (under 14 days old) that uses a code gets 3 extra AI reads this month, and so does the inviter (up to 10 invites a month). Extra reads are `nyc_ai_usage.bonus`. One code box in the Plus sheet takes both kinds (`nyc_code_redeem`).
- **Vercel variables:** `REVENUECAT_SECRET_KEY`, `PLUS_WEB_LINK`, `PLUS_ENFORCE`, optional `PLUS_FREE_AI` (10) and `PLUS_FAIR_AI` (500).

### Paid lists (creators sell a list)
- A list's owner taps **Sell This List** (bottom of Share & Invite): title, pitch, price ($1.99–$99, USD), how many spots the free preview shows, **Set Up Payouts** (Stripe's hosted onboarding), then **Put It Up For Sale**. Buyers get a published copy (spots, categories, what to order, notes; never days, votes or friends' notes); **Update Buyers** republishes it.
- Buying happens only on the web page `/l/<slug>` (`list.html`, rewritten in `vercel.json`): cover, pitch, a free preview, blurred pins and rows for the rest, and **Get The List** → Stripe Checkout → back with `?paid=` (the page calls `claim`). The apps have no Buy button (Apple requires its own in-app purchase outside the US). Bought lists show under **Lists You Bought** on the Lists tab (Add To My Map, See The List's Page).
- **Fee:** 5% to Spotted In, 2% while the creator has Plus (RevenueCat or `nyc_plus_comps`), as Stripe's `application_fee_amount` on a direct charge on the creator's connected account ("Stripe handles pricing", so Stripe bills the creator its own card fee). A special rate for one creator: `nyc_creators.fee_bps`.
- Code: `api/_pay.js`, reached at `/api/pay` (rewritten to `/api/account?pay=1`; Vercel allows 12 functions) (`creator`, `onboard`, `dashboard`, `checkout`, `claim`, `?do=webhook`), `src/sell.js` (`sellVals()`, `SellSheet`, `SellCard`, `BoughtSection`, `BoughtSheet`), `supabase/paid-lists.sql` (`nyc_creators`, `nyc_paid_lists`, `nyc_list_purchases`, `nyc_paid_list()`, `nyc_bought_lists()`, `nyc_lists_for_sale()`). Plan and business model: the "Paid lists: plan and business model" doc.
- Setup: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` (webhook for `/api/pay?do=webhook`, events on connected accounts: `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `charge.refunded`, `account.updated`) and `SUPABASE_SERVICE_ROLE_KEY` in Vercel; run `supabase/paid-lists.sql`. Without them the sheet says "Paid lists are almost here."

### Default categories
☕ Coffee Shop (orange) · 💻 Coffee Shop To Work At (blue) · 🍽️ Restaurant (red) · 🥐 Bakery (yellow) · 🧀 Gourmet Grocery (green) · 🛍️ Cute Shop (pink) · 🎡 Attraction (purple, id `sight`, Dec 2026). Maps saved before Attraction existed get it on load (`withSight()` in `logic.js`), unless the person already has their own category called Attractions, Sights or Landmarks. Museums, parks, viewpoints, theaters and other sights are filed there by Google or OpenStreetMap type (`SIGHT_TYPE`, `SIGHT_SOFT`; `node scripts/test-sights.js`), and its cards don't offer Find What To Order. New accounts start empty; example spots only show when no one is signed in.

---

## 5. Look and brand

Design: **Island Line** (round 3, Dec 2026). The map fills the screen; tabs are a small glass capsule at the top
(Map · Explore · Plans · Friends); sheets and lists sit on a light grid. Mockups: `design/` on the
`claude/design-round-3` branch.

- **Colours:** blue `#1B3DB8` (the one action colour: buttons, active tabs, routes), navy `#10183F` (text,
  station signs), yellow `#FFC425` (small brand touches only), surface `#F7F7F8`, white cards. Red `#E8242C` for
  alerts. The old cream `#FFF3DF` and its colour glows are gone.
- **Type:** **Inter** (variable, in `vendor/inter/`), weights 600 to 700, no italics, no condensed widths, no
  monospace. Numbers use tabular figures. Labels are Title Case; small labels are not letter-spaced or ALL CAPS
  (`island()` in `view.js` enforces this; acronyms such as NYC, MTA and BART stay in capitals).
- **Grid:** the signature detail is a faint 24px street grid (`GRID` in `view.js`) behind sheets, Lists, Friends,
  sign-in and the website's light pages.
- **Surfaces:** sheets are solid `#F7F7F8` with the grid, a left-aligned title and a plain blue Done. Rows and
  tiles are white with a 1px hairline (`TILE`, `ROW`). Glass is kept for controls that float over the map.
- **Light and dark mode:** views are written in light colours; in dark mode `S()` swaps them through `darkVal`
  and keeps text on coloured fills. Set an explicit text colour on white cards placed inside coloured areas.
- **Logo:** **S Line**: the S of Spotted drawn as a blue route, from a yellow stop (top) to a white stop
  (bottom), both ringed in navy, on white. `Mark(px)` in `view.js`; app icons in `icons/`, iPhone
  `AppIcon`/`Splash`, Android `mipmap-*`/`drawable*/splash.png` and `native/android/play-store/icon-512.png`.
  Next to it, "Spotted In" in Inter 700.
- **Source badge colours:** TikTok navy, Instagram `#D9367F`, Threads `#2B2B2B`, Google Maps green, Website blue, Added By Name grey.
- **Line badges:** each city's official line colours (NYC subway bullets, MTR, MRT, TTC, MBTA; MN/LI/AM for Metro-North, LIRR and Amtrak).

---

### Store and social images
- **Where they come from:** `marketing/frames.html` draws every App Store, Play and Instagram image from real app screens in `marketing/screens/` (taken at iPhone 6.9" size with test friends and lists). Open `/marketing/frames.html` (add `?lang=zh` for Cantonese) to see them all; the words for each frame are in `FRAMES` at the top of that file.
- **Redo them:** serve the repo on port 8101 (`python3 -m http.server 8101`), then `node scripts/marketing/render.js`. It writes:
  - App Store 6.9" `native/screenshots/` (1320 × 2868), 6.5" `6.5/` (1284 × 2778), 6.3" `6.3/` (1206 × 2622) and 6.1" `6.1/` (1179 × 2556)
  - Play phone `native/android/play-store/phone/` (1080 × 1920) and the feature graphic `native/android/play-store/feature-graphic-1024x500.png`
  - Instagram `marketing/instagram/`: `post.jpg` (1080 × 1350), `story.jpg` (1080 × 1920) and `carousel-1.jpg` … `carousel-5.jpg` (1080 × 1350)
  - each in Cantonese in a `zh-hk/` folder beside it
- **New app screens:** after a visible change, retake `marketing/screens/*.jpg` at 440 × 956 with device scale 3 and the top inset set to 59px, so nothing sits under the status bar.
- **Homepage clips:** `media/clip-map`, `clip-place` and `clip-plan` (`.mp4` and a `.jpg` poster, `-zh` for Cantonese) play in the phone beside "Everything You Need To Go". They are recorded from the app at 2× with animations slowed down and sped back up, so they stay smooth.

## 6. Services and keys

| Service | What it does | Where |
|---|---|---|
| **GitHub** | The code; the Actions that build transit route lines and the Android app | Private repo `kotiskwok/spottedin`, branch `main` |
| **Vercel** | Hosts the site and runs `/api`. Pushes to `main` deploy live; other branches get private previews. | vercel.com → team **kotis1** → project **nyc** → https://nyc-lovat.vercel.app |
| **Supabase** | Sign-in, database, realtime presence, photo storage | Project `https://octgaltlmqwcqewbxocb.supabase.co` (dashboard: supabase.com) |
| **Anthropic** | AI that reads posts, vibe search, web search, booking lookup (`claude-haiku-5-5`) | console.anthropic.com |
| **Google Cloud** | Places API (New): suggestions, pinning, place ids, photos, opening hours, reservations flag | console.cloud.google.com, project "My First Project" (`crested-epoch-516214-b0`), in the spottedinapp.com organization. Paid billing, Text Search capped at 75,000 a day. The console works as the spottedinapp.com account with 2-step verification on. Billing went past due on Dec 18 and stopped photos; Places cost about $553 for Dec 1–18, mostly photo downloads. |
| **RevenueCat** | Spotted In Plus purchases (Apple, Google Play, web) | app.revenuecat.com, entitlement **plus** |
| **Stripe** | Creator payouts (guides) and paid lists on the web | dashboard.stripe.com; restricted key "Spotted In server" |
| **Squarespace** | The spottedinapp.com domain, DNS and Google Workspace email | account.squarespace.com |
| **OpenAI** | Speech-to-text for videos (`gpt-4o-mini-transcribe`, fallback `whisper-1`) | platform.openai.com |
| **Apple** | Apple Maps (MapKit JS), developer account, App Store Connect / TestFlight | developer.apple.com, appstoreconnect.apple.com (team `KQ79GMTSY2`) |
| **OpenStreetMap** | Address search (Nominatim; the iPhone app goes through `/api/geocode`), Photon fallback suggestions, station/neighborhood data and non-NYC transit lines (Overpass) | No key |
| **Transit feeds** | NYC buses (data.ny.gov); live bike docks for Citi Bike, Bike Share Toronto, Bluebikes (GBFS) | No key |

**Secret keys live only in Vercel** → project nyc → Settings → Environment Variables. Never in code or chat. After adding one, redeploy. Keys are switched on for both **Production** and **Preview**, so branch previews get Google photos, AI and Apple Maps too.

| Variable | Status | Turns on |
|---|---|---|
| `ANTHROPIC_API_KEY` | ✅ set | AI reading of links and videos, web search, vibe search, booking lookup |
| `GOOGLE_MAPS_API_KEY` | ✅ set | Suggestions, pinning, photos, opening hours, place ids for reviews |
| `OPENAI_API_KEY` | ✅ set | Hearing what's said in videos and reels |
| `MAPKIT_TEAM_ID`, `MAPKIT_KEY_ID`, `MAPKIT_PRIVATE_KEY` | ✅ set | Apple Maps base map |
| `APNS_KEY_ID`, `APNS_PRIVATE_KEY` | ✅ set (key `3Q9S8GYR2F`) | List notifications. developer.apple.com → Keys → + → Apple Push Notifications service; Team ID comes from `MAPKIT_TEAM_ID`. |
| `REVENUECAT_SECRET_KEY` | ✅ set (Production only) | Who has Plus; checking guide purchases |
| `SUPABASE_SERVICE_ROLE_KEY` | ✅ set (replaced and tested Dec 21) | Saving spot photos, unlocking bought guides, payouts, paid lists. |
| `STRIPE_SECRET_KEY` | ✅ set | Creator payouts, paid lists |
| `REVENUECAT_WEBHOOK_AUTH`, `CRON_SECRET`, `GUIDES_ADMIN`, `GUIDES_PAID` | ✅ set (`GUIDES_PAID=1`) | Guide refunds, the monthly payout draft, who can send payouts, paid guides on |
| `PLUS_ENFORCE` | **not set** | Free limits (10 AI reads a month, 3 lists) are counted but block nobody until this is `1` (§12) |
| `PLUS_WEB_LINK` | **not in the project's list** | The web purchase link; without it the website hides buying Plus |
| `STRIPE_WEBHOOK_SECRET` | **not set** | Paid lists on the web |
| `FCM_SERVICE_ACCOUNT` | **not set** | Android notifications. Firebase → Project settings → Service accounts → Generate new private key; paste the whole JSON. |

Checked against Vercel on Dec 21, 2026 (names only). Optional, with defaults in code: `ANTHROPIC_MODEL`, `OPENAI_TRANSCRIBE_MODEL`, `PLUS_FREE_AI` (10), `PLUS_FAIR_AI` (500), `GUIDE_STORE_FEE` (0.15), `GUIDE_CREATOR_SHARE` (0.75), `APNS_TEAM_ID`, `APNS_TOPIC`, `SITE_URL`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`.

**Other secrets, by where they live (never copy values into a chat or a file):** GitHub → repo Settings → Secrets: `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_PASSWORD`, `GOOGLE_SERVICES_JSON` (names the Android Action reads). The Mac's Keychain: Apple signing certificates.

- **Public values** (safe, in `config.js` and as fallbacks in `api/_shared.js`): the Supabase URL and the publishable key `sb_publishable_aP3g7MgD21wvpdskSfHU4A_WCFAC1Tg`.
- **Domain:** spottedinapp.com is registered on Squarespace (Google Workspace email on it). Squarespace DNS → Custom records: `A @ 216.198.79.1` and `CNAME www 02fda0b297a75253.vercel-dns-017.com` (the Google MX, SPF and DKIM records stay). Vercel → project nyc → Domains: spottedinapp.com redirects (308) to www.spottedinapp.com, which is Production. Supabase → Authentication → URL Configuration lists `https://spottedinapp.com/**`, `https://www.spottedinapp.com/**` and `https://nyc-lovat.vercel.app/**` as redirect URLs.
- **Supabase setup:** Authentication → Site URL is the Vercel address; "Allow new users to sign up" stays on (friends join lists).
- **SQL files** (run once each in Supabase → SQL Editor → New query → Run; safe to re-run). If the editor shows "syntax error at end of input", make sure nothing is highlighted and the paste is complete.

| File | What it sets up | Run? |
|---|---|---|
| `schema.sql`, `lists.sql`, `avatars.sql`, `reviews.sql`, `public.sql`, `delete-account.sql`, `push.sql`, `share.sql`, `friends.sql`, `cities.sql`, `plus.sql`, `referrals.sql` | Spots, shared lists, photos, reviews, public maps, Delete My Account, push, share reading, friends, Coming Soon votes, Plus meter, codes | Yes. `lists.sql` and `push.sql` were re-run Dec 19 for Add Friends |
| `list-settings.sql` | Settings for everyone on a shared list | Yes, Dec 20 |
| `guides.sql` | Creator Guides, sales and payouts | Yes; the server reads `nyc_guide_sales`. Its last part, `nyc_guide_save_counts()`, came later and has no written record (the app works without it) |
| `stories.sql` | Stories and likes | No written record; check in Supabase → Table Editor for `nyc_stories` |
| `circles.sql` | Circles | No written record; the app shows a setup note if it's missing |
| `paid-lists.sql` | Paid lists on the web (Stripe) | Not yet, as of Dec 18. It and `guides.sql` both create `nyc_creators`, so compare the two before running it |
- **Replacing a key** (expired, deleted, or showing an error): make a new key on the service's site, then Vercel → project nyc → Settings → Environment Variables → the variable → **⋯ → Edit**, paste it with no spaces, keep Production and Preview ticked, save, then **Deployments → top production deployment → ⋯ → Redeploy**. No iPhone build is needed, because keys are only used on the server.
- **Which key is broken:** "invalid x-api-key" when pasting a link means `ANTHROPIC_API_KEY` (also check Billing in console.anthropic.com for credit). Missing photos, suggestions or pins point to `GOOGLE_MAPS_API_KEY`; videos that are read without their speech point to `OPENAI_API_KEY`; the drawn fallback map instead of Apple Maps points to the `MAPKIT_*` keys.
- **Quick checks:** `GET /api/extract?probe=1` → `{"ffmpeg":true,"speech":true}`. `GET /api/photo?probe=1` → 204 when Google photos work.
- **Photos saved?** `GET /api/photo?probe=store&app=ios` → `{"store":"ok","guides":"ok"}` when the photo store works and the server can read the guide sales table (same key). "Invalid Compact JWS" in the logs means `SUPABASE_SERVICE_ROLE_KEY` is wrong (Dec 2026: the saved value was about 400 characters of ordinary text, not a key).
- **Photos all failing at once** (403 "Permission denied" or a 429 with little use) has twice been Google account trouble, not code: 2-step verification not turned on (Dec 15) and billing past due (Dec 18). Check Google Cloud → Billing first.
- **Missing spot photos** otherwise mean Google's daily Text Search quota ran out (`/api/photo` gets 429 "SearchTextRequest per day"). Check Vercel runtime logs first. The fix is Google Cloud console → Places API (New) → Quotas. Text Search is also used by `hours`, `extract` (pinning), `booking` and `places`, so a used-up quota breaks those too. `api/photo.js` reads by place id (`&id=gid`) when a spot has one, which avoids Text Search.
- **Vercel Hobby keeps runtime logs for 1 hour**, so check soon after a failure.

---

## 7. How it's built

### Front end
- A **static site with no build step.** `index.html` loads React 18.3.1, htm 3.1.1, Leaflet 1.9.4 and supabase-js 2.117.2 from `vendor/`, then `data/`, then `src/*.js`.
- `src/logic.js`: `class Component extends DCLogic` with state, behaviour and `renderVals()` (every value and handler the view uses). `src/view.js`: htm templates for every screen. `src/lists.js`: the Lists tab, mixed into `Component`, values from `listVals()`. `src/runtime.js`: the base class.
- New UI state goes in the `state` initializer; new values and handlers in `renderVals()` (or `listVals()` for Lists).
- **Offline:** `sw.js` caches the app and data. **Bump `CACHE` in `sw.js` whenever `src/` or `data/` changes**, and add new data files to `CORE`.

### Data and sync
- **Local copy:** `localStorage['nycList.v1']`; current map in `localStorage['nycList.city']`. **Cloud:** one JSON row per user in `nyc_list` (row-level security).
- **Synced snapshot:** `{places (every map's spots, each tagged city), cats, home, plan (NYC's), cities:{sg,hk,to,bos,dc}:{home, plan}, city, listOrder}`. `src/sync.js` does a three-way merge against the last synced base about a second after any change, and on resume or reconnect.
- **Place:** `{id, name, cat, area, lat, lng, url, source, address, note, price 0-4, visited, city?, photo?, hours?, reserve?, reserveChk?, gid?, noteBy?}` (no `city` means NYC).
  - `hours` = `{p:[[openDay, openMin, closeDay, closeMin]…], s: businessStatus, t: checkedAt}` or `{none:1, t}` (days 0 = Sunday, local minutes), refreshed monthly.
  - `reserve` = booking link; `reserveChk` = `{t, r:'walkin'|'notfound'}`; `gid` = Google place id (the key for reviews).
- **Category** `{id, name, color, emoji}`. **Plan** `{ids, start, leave, stay}`. **Home** `{lat, lng, area}`.
- **Shared lists** (`supabase/lists.sql`): `nyc_trips` (owner, name, sharing flags, invite code, `rev`, `data {stops, days, start, cats, photo, votes, notes}`), `nyc_trip_members`, and functions `nyc_join_trip`, `nyc_trip_preview`, `nyc_shared_map`. Same merge plus an optimistic `rev` check. Presence: Supabase Realtime channel `nyc-list-<id>` (the wallet only watches, without announcing you).
  - Stop: `{id, pid, by, byName, at, day, p:{…place}}`.
  - `votes`: `[{id: stopId:userId, s, u, v: 1|-1}]`; `notes`: `[{id: stopId:userId, s, u, n, t, at}]` (one per person per stop, so simultaneous edits merge cleanly).
- **Reviews** (`supabase/reviews.sql`): `nyc_reviews` (one per person per place: `place_key` = `g:<Google place id>`, name, stars 1–5, body, photo), `nyc_review_reports`, `nyc_blocks`, function `nyc_review_report_count`. Read by any signed-in user unless reported 3+ times, reported by you, or blocked either way.
- **Photos:** Storage bucket `avatars`: `<user>/avatar.jpg`, `<user>/spot-<id>.jpg`, `<user>/list-<id>.jpg`, `<user>/review-<place>.jpg`.

### Maps (cities)
- **Coming Soon demand** (`supabase/cities.sql`): `nyc_city_demand` (one row per person per city: `voted`, `saves`), written only through `nyc_city_note(city, 'vote'|'unvote'|'save')`; totals from `nyc_city_counts()` (votes, people who voted or saved there, spots saved). Somewhere Else saves count under their town (`else:Princeton, NJ`, from the address). **Which city to open next:** run `select * from nyc_city_counts() order by people desc;` in the SQL Editor.
- **Opening a Coming Soon city:** add its transit data like any new map (§10 "Adding a map"), move it from `SOON` to `CITIES`/`CITY_ORDER` in `logic.js` (and drop `soon` in `api/_shared.js`). Its spots are already filed under its id.
- **`CITIES` in `logic.js`**: per map `id`, `name`, `short`, `emoji`, `center`, `box` ([south, west, north, east]), `bounds`, `regions`, `transit`, `layerSub`, `layers`, bike GBFS feed. **`CITY_ORDER`** = `nyc, sg, hk, to, bur, ham, ldn, bos, dc, sf, nj, tyo, tpe` (Burlington is inside Hamilton's box, so it has a `poly` outline and comes first). Each map's clock for Open Now is in `TZ`.
- `setCity()` switches map; `cityMoved()` re-centers and redraws. `state.places` = current map's spots, `state.otherPlaces` = the rest.
- **Data files:** NYC `data/nyc-map-data.js`, `data/nyc-subway-data.js`, `data/nyc-streets-data.js`; Singapore, Hong Kong, Toronto, Burlington, Hamilton, London, Boston, DC, SF, Tokyo, Taipei `data/city-data.js` (`window.CITY_DATA[city]` = `{hoods, st, lines}`; stops with `k:1` count for travel but aren't drawn). New Jersey `data/nj-data.js` (`window.NJS`: outline, towns by region, NJ Transit/PATH/light rail stations and hubs; a state map, `state:1`). (`data/nys-data.js` is the old New York State file and isn't loaded.)
- **Travel estimates:** `estimate(a, b)` finds the best ride between stations near each end (one transfer), using each line's speed and wait, compared with walking. `inCore` (inside the five boroughs) cuts New Jersey out of the NYC box. `bestOf()` picks the quickest. Helpers: `inBox`, `inCore`, `reach`, `NYCISH()`, `homeFor()`, `hoodAt`.
- **Bus, tram, streetcar and ferry lines:** other cities use `data/routes/<city>-<kind>.json`, built from OpenStreetMap by the GitHub Action **Build transit routes** (`.github/workflows/routes.yml` → `scripts/build-routes.js` → `api/_osmroutes.js`). It runs weekly; run it by hand from GitHub → Actions (tick **force** to rebuild all). NYC buses come from `/api/bus`. Route files load from the live site, so they don't need a new iPhone build.
- **Server side:** `CITIES` in `api/_shared.js` mirrors the maps; `localize()` adapts the NYC-written AI prompts to each map. The AI also answers `post_city`, which drives the "Switch To…" question.

### Server functions (`/api`, Vercel Node, CommonJS)
Endpoints check the caller's Supabase token, except `photo`, `geocode`, `bus` and `mapkit-token`.

| Endpoint | What it does |
|---|---|
| `POST /api/extract` | Reads a link and asks Claude (forced `save_places` tool with `post_city` and `booking_url`) for the places. |
| `POST /api/find` | Search The Web: Claude with web search finds places by name. |
| `POST /api/places` | Google Places (New): `auto` (suggestions), `detail`, `find` (best match, returns `gid`), limited to the map's area. |
| `POST /api/hours` | Opening hours for up to 25 spots (Google Places). Powers Open Now and the hours line. |
| `POST /api/vibe` | Vibe search: Claude ranks the user's own saved spots against a plain-language request. |
| `POST /api/booking` | A restaurant's one verified booking page (Google Places, then its own website / Instagram bio / Linktree via `api/_bookfind.js`, then Claude web search + fetch). With `kind: 'order'` it answers what to order instead (`api/_order.js`; folded in because Vercel's plan allows 12 functions, and there are 12). |
| `GET /api/photo?q=&ll=` | A spot's photo: saved copy, else its website's share image, else one Google photo (see Duplicates and photos). |
| `GET /api/geocode` | OpenStreetMap address search for the iPhone app (`_geocode.js`, served by `places.js` through a rewrite; `middleware.ts` counts as the 12th function). |
| `/api/guides`, `/api/pay` | Creator Guides (claims, payouts, refunds; `_guides.js`) and paid lists (`_pay.js`), both rewritten to `account.js`. |
| `POST /api/transcribe` | OpenAI speech-to-text for phone videos. |
| `GET /api/bus` | NYC bus route lines. |
| `GET /api/mapkit-token` | Apple Maps token for the live site, previews and the iPhone app. |
| `POST /api/account` | `?do=delete` (old path `/api/delete-account` is rewritten here): Delete My Account via `_delete.js` (photos, then `nyc_delete_me()`). `{action:'notify'}`: list notifications. One function for both, because Vercel's plan allows 12. |

**How links are read (`api/extract.js`):** TikTok via the desktop page (caption, location tag, photo-mode images, video with that page's cookies, TikTok captions); Instagram via `/embed/captioned/` (caption, every carousel photo, reel video); videos via `watchVideo` (a frame about every 5 seconds with `ffmpeg-static`, plus speech-to-text); Google Maps via `api/_gmaps.js` (follows share links as a phone); Threads and other sites via `og:` tags. Every place is pinned with Google (`pinPlace`), and booking links are kept only if they appear in the post. `extract`, `find`, `booking` and `bus` may take up to 60 s (`vercel.json`). The root `package.json` exists only for `ffmpeg-static`.

---

## 8. iPhone app

- **Capacitor 8** project in `native/`. Bundle IDs `com.kotiskwok.nyclist` (app) and `com.kotiskwok.nyclist.share` (Share extension). Team `KQ79GMTSY2`. iOS 15+, iPhone, portrait. App group `group.com.kotiskwok.nyclist`, URL scheme `nyclist://`.
- The app bundles its own copy of the website (`native/www` → `native/ios/App/App/public`). In the app `NATIVE` is true: use `API('/api/...')` for server calls and `SITE()` for shareable links. `SITE()` uses `linkUrl` in `config.js` (www.spottedinapp.com) in the app, on *.vercel.app and on preview.spottedinapp.com, so invites, their QR codes, friend links and public maps always show the spottedinapp.com address; `/api` calls still go to `siteUrl`.
- **`src/native.js`:** native location, share sheet, status bar style (`NYCNative.statusBar(dark)`), haptics (`NYCNative.tap()`), the share inbox (`AppGroup.takeLinks`), and telling the share card the current map (`NYCNative.setCity`).
- **Share extension:** `native/ios/App/ShareExtension/ShareViewController.swift` (SwiftUI ticket card, iOS 15 APIs only). Links wait in the app group under `pendingLinks`; the current map's short name under `currentCity` (`AppGroupPlugin.swift`).
- **Icon and launch screen:** `AppIcon.appiconset/AppIcon-512@2x.png` (1024², no transparency), `Splash.imageset` (2732²); website icons in `icons/`.

### App Store Connect / TestFlight
- App **"Spotted in: Places To Go"** (Apple ID `6828702049`), live on the App Store. Listing text, What's New, keywords, privacy answers and review notes for every version: `native/APP_STORE.md`. Screenshots: `native/screenshots/` (6.9") with `6.5/`, `6.3/`, `6.1/` and `zh-hk/` beside them.
- **TestFlight groups:** **Kotis' Inner Circle** (internal, builds arrive right away) and **Friends Beta** (external; Beta App Review for the first build, then a public invite link once "Ready to Test").
- **What to Test** uses the same standing notes for every build (see §3). TestFlight allows 4,000 characters; these are about 3,500.

```
Hiii! Thank you so much for testing my app ♡
Spotted In is my map of all the places I keep saving from TikTok, Instagram and Threads and never actually going to.
It turns those posts into a map you'll actually use, then helps you plan the day and go with friends.

GETTING STARTED
Make an account with your email and a password.
Pick your home city and add your home address if you want travel times from home.
The quick tour shows you around (reopen it from Your Account).

SAVE A SPOT
On any TikTok, Instagram, Threads or Google Maps post, tap Share → Spotted In.
A little ticket pops up and the spot fills itself in next time you open the app.
You can also tap the blue + and paste a link.
The AI reads the caption, every photo, the text on screen and what's said in the video, then pins the place on your map.
Posts with lots of places give you a checklist, so you can add them all at once.
No link? Search By Name, or pick a video from your camera roll.

YOUR MAP
Every spot gets a pin with its category icon or photo.
Filter by category, or tap Open Now to see only what's open right now.
Tap a pin for the place card: photo, hours, price, the nearest station and how long it takes from home.
From there you can mark it Visited, add it to your plan or a list, add your own photo, or edit it.
Restaurants get Reserve A Table, which finds their real booking page.
What To Order shows the dishes the post hyped, or tap Find What To Order.
Get There compares the subway or train, walking and driving, and opens Apple Maps or Google Maps for live times.
Map Layers turns on subway lines, buses and bike docks if you want them.
Pop-ups and markets keep their dates, and drop off the map once they're over.

THIRTEEN MAPS
Tap the city button to switch maps: NYC, New Jersey, Boston, Washington DC, the San Francisco Bay Area, London, Toronto, Hamilton, Burlington, Hong Kong, Singapore, Tokyo and Taipei.
More US cities are Coming Soon. Vote for the ones you want next.
Each one uses its own transit for travel times.

EXPLORE
Swipe through your saved spots like a deck of cards: right to add it to your plan, left to skip, tap to open it.
The strip underneath shows every match, so you can see all your options and jump straight to one.
The filter button narrows it down to Open Now, Haven't Been, categories, price or neighborhoods.
Search by name, or type a vibe like "somewhere cozy for a rainy day" and Vibe Search picks the best matches from your own spots.

PLAN YOUR DAY
Plans → Today lines up your plan on the map as a route strip.
Set when you're leaving and how long you'll stay at each place.
It shows your arrival times, the train lines between stops and when you'll be done.
Auto-Order sorts the stops for you, and Start Route opens it all in Apple Maps or Google Maps.

LISTS WITH FRIENDS
Make a list for a trip or a visit, like "Sonia's Visit".
Each list is a boarding pass in your wallet, with a countdown to the trip.
Inside, the days run down a timeline, so you can add spots straight to Day 1 or Day 2.
Invite friends with a link, and everyone can add spots, vote I'm In or Skip It, and leave notes for the group.
You'll see when a friend is looking at the list, and changes show up for everyone within a second.

FRIENDS
Tap the Friends tab.
Pick a username, then add friends by username or with your friend link.
See what friends saved and where they went, and save their spots to your map.
After you visit a spot, say Loved It, It Was Fine or Skip It, and see what friends thought on every place card.
Make a Circle with a few friends and Pick A Spot For Us together.
You choose what friends can see in What My Friends See.

NEARBY NUDGES
Walk near a saved spot you haven't tried and get a little heads-up.
Turn it off in Your Account.

REVIEWS
Rate the spots you've been to with stars, a comment and a photo.
Everyone who saved the same place can read them.
You can report or block anyone, anytime.
Friend Score shows what the friends you share lists with rated a spot.

YOUR PUBLIC MAP
In Your Account, make a link to your map that anyone can open, no app needed.

LIGHT AND DARK
Spotted In follows your phone's light or dark mode, or pick one in Your Account → Appearance.

WHAT I'D LOVE YOU TO TRY
Save a few spots from posts you've actually been meaning to go to.
Switch cities, plan a day and make a list with a friend.
Tell me anything that's confusing, broken, slow or missing.
Screenshots are the best!
```
- Apps with posts from other people (reviews) need report/block (built) and terms of use that forbid abusive content (`terms.html`, agreed to at sign-up).

- **Current build:** `main` is version **1.2.0**, build **60**. Build **58** is the one in App Review. Upload history: 45, 46, 47, 52, 53, 55, 56 and 58 were uploaded, and 59 was archived Dec 22; build numbers can't be reused.
- **Guide purchases:** 50 consumables, `guide_100` … `guide_5000` ($0.99–$49.99), are in App Store Connect and RevenueCat and were submitted with 1.2.0.
- **Every localization's description must keep the EULA and privacy links** (Apple rejected 1.2.0 for this on Dec 14). The text submitted with 1.2.0 is `store-listing/listing-1.2.0.md` in the handoff package; it is newer than `native/APP_STORE.md`.
- **If you pull a version from review:** the 50 purchases drop out of the submission. Re-add them from In-App Purchases → Drafts → See All → Edit, about 7 at a time (bigger batches fail). To swap the build while a draft exists, first remove the version from Draft Submissions.

### Shipping a new build
1. **Bump the build number** (Claude, in the repo): `CURRENT_PROJECT_VERSION` in `native/ios/App/App.xcodeproj/project.pbxproj`, every occurrence (and `MARKETING_VERSION` for a new version; App Store Connect refuses a version that isn't higher than the last one). Push it.
2. **Update the Mac's project** (Claude through the linked Mac, or you). The project is **Documents › Spotted In App**, a clone of the repo.
   - Yourself, in Terminal: `cd ~/Documents/"Spotted In App" && git pull && cd native && npm run sync`.
   - Claude through the Mac (`device_bash`): after folder access and delete permission are granted, the folder is mounted at `$HOME/mnt/Spotted In App` in a Linux sandbox on the Mac that has git, Node and npx and can reach GitHub. If git complains about a `.lock` file, remove the stale lock (e.g. `.git/objects/maintenance.lock`) first. Claude runs `git pull --ff-only`, then removes `native/www`, copies `index.html`, `config.js`, `manifest.webmanifest`, `privacy.html`, `support.html` and the `src`, `vendor`, `data`, `icons` folders in with `cp -R`, checks them with `diff -rq`, then runs `npx cap sync ios` in `native/` and checks the new files reached `native/ios/App/App/public`.
3. **Archive and upload.** Claude can do this through a **Remote Control session** on the Mac (folder Documents › Spotted In App): it runs `git pull`, `npm run sync`, then `xcodebuild` archive and upload, with archives in `~/Library/Caches/SpottedInBuilds/bNN`. Keep the Mac unlocked; `errSecInternalComponent` means the screen was locked. git on the Mac isn't signed in to push to GitHub, so push from Claude's cloud workspace. **Or in Xcode** (you): open `native/ios/App/App.xcodeproj` (reopen it if it was open), choose **Any iOS Device (arm64)**, then **Product → Archive → Distribute App → App Store Connect → Upload**.
4. **In App Store Connect** (Claude can do this in the built-in browser once the build has processed, about 5–30 minutes; it appears under TestFlight): add the What to Test notes, add the build to both groups, and submit to Beta App Review if asked.

Changes only in `api/` or `data/routes/` go live right away without a new build. Anything in `src/`, `index.html`, `data/` (other than routes), `icons/` or `native/` needs one.

---

## 8b. Android app (Google Play)

The same code as the iPhone app, with Capacitor's Android platform in `native/android/`. Full steps: `native/ANDROID.md` (build, upload key, Firebase, Plus on Google Play) and `native/PLAY_STORE.md` (listing, data safety, content rating).

- **Package** `com.kotiskwok.nyclist`, name Spotted In, the same icon and blue launch screen, portrait, Android 7+ (API 24), targets API 36.
- **Share → Spotted In:** a `SEND text/plain` intent filter on `MainActivity`; `AppGroupPlugin.java` (the Android twin of `AppGroupPlugin.swift`, same methods) keeps the link until the app takes it with `takeLinks`, and Add A Spot opens with it. No share extension or ticket card on Android; the app opens.
- **Saved sign-in:** `AppGroup.keep/recall/forget` use the app's private storage.
- **Back button:** `backPressed()` in `src/back.js` goes back one step (the same list as the iPhone swipe), then to the map, then leaves the app (`src/native.js`).
- **Plus:** Google Play Billing through RevenueCat, public key `revenueCatAndroid` in `config.js`. Same entitlement **plus** and the same app user id, so one purchase counts on the website too. Wording ("Google Play", "Google account") comes from `NYCPlus.store`.
- **List notifications:** Firebase Cloud Messaging (`api/_fcm.js`, called from `account.js` next to APNs). Needs `native/android/app/google-services.json` in the build and `FCM_SERVICE_ACCOUNT` in Vercel. Tokens are saved with platform `android`. Without Firebase the app never asks for a token (`AppGroup.pushReady`).
- **Builds:** `npm run sync:android` + Android Studio, or GitHub **Actions → Build Android app** for a signed `.aab` (secrets listed in `native/ANDROID.md`). Bump `versionCode` in `native/android/app/build.gradle` for each upload (the Action uses its run number).
- **Google Play's testing rule:** new personal developer accounts must run a **closed test with at least 12 testers for 14 days in a row** before production.

---

## 9. File map

| File | What's in it |
|---|---|
| `home.html`, `middleware.ts` | The spottedinapp.com intro page and the routing that shows it at "/" on that domain |
| `index.html` | Page shell, global CSS (light and dark tokens), fonts, script order |
| `src/logic.js` | Behaviour: maps (`CITIES`, `TZ`), categories, Leaflet/Apple maps and layers, travel estimates, opening hours (`openInfo`), Explore (greeting, vibe chips, vibe search, deck), plan, Add A Spot and AI fill, reservations (`findBooking`), reviews, theme switching, `renderVals()` |
| `src/view.js` | All screens; theme engine (`THEME`, `darkVal`, `S()`); glass styles; `Lines()`; flat-button helpers (`tintOf`, `inkOf`); `PlaceCard`, `Reviews`, `ReviewSheet`, `Tour` (`TOUR` copy), `RouteSheet`, `DeckCard`, the logo |
| `src/lists.js` | Shared lists (`NYCLists`), boarding-pass wallet and reorder, tabs, list codes, barcodes and invite QR codes, votes and notes, invites, presence |
| `src/friends.js` | Friends: friend links and requests, the activity feed, friend profiles, what friends see |
| `src/sync.js` | Supabase client, sign-in, three-way merge sync |
| `src/native.js` | iPhone-only bridges |
| `src/video.js` | On-phone video audio and frame extraction |
| `src/runtime.js` | Base class, `NATIVE`, `API()`, `SITE()` |
| `api/*.js` | Server functions (above). `_shared.js` (CORS, auth, maps, prompt localizing), `_gmaps.js`, `_osmroutes.js` are helpers. |
| `data/nyc-*.js`, `data/city-data.js` | Neighborhoods, stations, lines and streets for every map |
| `data/routes/` | Transit route lines (generated by the Action; don't hand-edit) |
| `scripts/build-routes.js`, `.github/workflows/routes.yml` | Weekly transit-line builder |
| `supabase/*.sql` | Database setup: spots, lists, photos, reviews, public maps, delete account, push, share, friends, Coming Soon cities, Plus, codes, circles, stories, guides, list settings, paid lists (§6) |
| `sw.js` | Offline cache (bump `CACHE` when `src/` or `data/` changes) |
| `manifest.webmanifest`, `icons/` | Home-screen name and icons, Android share target |
| `vercel.json` | Function limits, `includeFiles` for ffmpeg, cache headers (`/path/:path*` patterns) |
| `config.js` | Supabase URL and publishable key, `siteUrl` for the iPhone app |
| `privacy.html`, `support.html`, `terms.html` | Privacy policy, support and Terms of Use pages |
| `map.html` | The public profile map page (`/m/<slug>`) |
| `native/` | iPhone app (Xcode project, Share extension, `APP_STORE.md`, `screenshots/`, `README.md`) and Android app (`native/android/`, `ANDROID.md`, `PLAY_STORE.md`, `play-store/`) |
| `src/guides.js`, `api/_guides.js` | Creator Guides: browsing, picks, making and buying guides, payouts |
| `src/guide-share.js` | Share Your Guide: draws the story and post pictures, then shares, saves or copies the link |
| `src/stories.js` | Stories, likes, badges and their share pictures |
| `src/import.js` | Import from Google Maps (Takeout file) |
| `src/back.js` | Going back: the left-edge swipe and Android's back button |
| `src/sell.js`, `api/_pay.js`, `list.html` | Paid lists on the web (Stripe) |
| `approvals.html` | Creator approvals (`/approvals`), only for accounts in `GUIDES_ADMIN`. English, Cantonese, light and dark in one file |
| `signups.html` | Sign-ups (`/signups`): everyone with an account, by day, with search. Only for accounts in `GUIDES_ADMIN`; the list comes from `admin-signups` in `api/_guides.js`. English, Cantonese, light and dark in one file |
| `creators.html`, `creators-zh.html` | The Become a Creator pages (also built by `scripts/home/build.py`) |
| `sbKey()`, `sbHeaders()` in `api/_shared.js` | The one way server code reads the Supabase key; use these instead of the variable itself |
| `api/_match.js`, `api/_siteimg.js` | Checks that a Google result is really the place; the website-photo picker |
| `src/plus.js`, `src/account.js`, `src/i18n.js`, `src/lang-zh-hk.js` | Plus paywall and limits; Your Account; Cantonese string swap and copy |
| `home.html`, `home-zh.html`, `scripts/home/` | The website (built from one template by `scripts/home/build.py`) |
| `marketing/`, `media/`, `scripts/marketing/` | Store and Instagram image frames, real app screens, homepage clips, the renderer |
| `CLAUDE.md` | Short rules for Claude in the repo |
| `HANDOFF.md` | This document |

---

## 10. Rules for working on it

- **No build step.** Edit `src/*.js` and `api/*.js` directly; views stay as htm templates in `view.js`.
- **Bump `CACHE` in `sw.js`** whenever `src/` or `data/` changes. **Bump the iPhone build** for any change that needs one.
- **Secrets only in Vercel.**
- **`vercel.json` header sources** use `/path/:path*` patterns.
- **preview.spottedinapp.com** is a Vercel domain on project nyc tied to one git branch (Vercel → Domains → edit its branch to preview a different one). DNS: Squarespace CNAME `preview` → Vercel's value. It's in `okHost` and uses `linkUrl` for shared links, so it isn't in Supabase's redirect URLs.
- **Adding a web address** (a new domain): add it in Vercel → Domains, in Supabase → Authentication → URL Configuration, and to `okHost` in `api/photo.js` and `api/mapkit-token.js` (otherwise photos and Apple Maps are refused there). For saved passwords in the iPhone app, also add `webcredentials:<domain>` to `App.entitlements` (needs a new build).
- **Copy:** follow §3 for every new string, and add its Cantonese in `src/lang-zh-hk.js`.
- **Vercel Hobby allows 12 functions, counting `middleware.ts`, and all 12 are used.** Fold a new endpoint into an existing function with a rewrite (examples: `/api/geocode` → `places.js`, `/api/pay` → `account.js?pay=1`).
- **New AI endpoints** call `aiGate()` right after `requireUser`; paid perks go behind `plusOn()`.
- **Adding a map:** also add it to the website's city strip in the same change.
- **Styles:** use the palette and glass tokens in §5 so dark mode keeps working.
- **Adding a map (city):** `CITIES`, `CITY_ORDER` and `TZ` in `logic.js`; neighborhoods/stations/lines in `data/city-data.js`; `box` and prompt names in `api/_shared.js`; its code in `post_city` in `api/extract.js`; bus/tram/ferry layers in `BOX`/`FILTER` in `api/_osmroutes.js`; bike GBFS feed. Claude's shell can't reach OpenStreetMap or most of the web, but GitHub Actions can: fetch data with a temporary workflow that commits a raw file, process it, then delete the workflow.
- **Test locally:** `python3 -m http.server` from the repo root with `window.NYC_CONFIG={}` served for `config.js` (local mode). The app instance is `window.__nycApp` and the maps `window.__nycMaps`; stub `/api/*`, `NYCSync.getToken` and `NYCSync.client` to test AI, lists and reviews. Playwright and Chromium are available for screenshots (`color_scheme='dark'` for dark mode).
- **Swift changes** can't compile in Claude's Linux workspace. Typecheck on a GitHub macOS runner through a temporary workflow, then remove it.
- **GitHub from Claude's workspace:** use `gh api` (REST); GraphQL isn't available.
- **Design work:** options on the design canvas first, then build the chosen one; preview bigger changes on a branch before merging to `main`.

---

## 11. Decided, not built yet

- **Take the I'm In / Skip It votes off spots in shared lists**, now that spots carry verdicts (keep the per-person notes on lists unless Kotis says otherwise).
- **Sign up with a phone number** (SMS code). Needs a Twilio account with Twilio Verify, connected in Supabase → Authentication → Providers → Phone, and a decision on whether email stays as a **Use Email Instead** option.
- **Saved passwords on spottedinapp.com:** add `webcredentials:spottedinapp.com` to `App.entitlements` (the association file is already served there; next build).
- **Android app on Google Play** (plan in §8b).
- Left for later from the design work: App Store / Play screenshot refresh after each visible change.
- **City data notes:** San Francisco, Hamilton and Burlington stations and neighborhoods were written by hand (swap in OpenStreetMap data any time; surface Muni stops have `k:1`). A city can have a `poly` outline (`[[lat,lng],…]`) that `inBox()` and the server's `inCityBox()` check after its box. Hamilton and London have no bike layer (Hamilton Bike Share's GBFS feed wasn't checked; Santander Cycles has no public GBFS feed). London stations come from Oliver O'Brien's tubecreature file (`github.com/oobrien/vis`; raw.githubusercontent.com is reachable from Claude's shell), keeping lines open in 2026; National Rail and Thameslink are left out; the Overground was split into its six named lines by hand; 183 neighborhoods written by hand; tram stops have `k:1`. `km()` scales longitude by latitude.

## 12. Open work and decisions

**Do first**

| What | Who | Why |
|---|---|---|
| **Test buying a guide** from start to finish with a TestFlight sandbox purchase, before 1.2.0 goes live | Kotis buys, Claude checks | The key that unlocks guides was broken until Dec 21, so no full purchase has been confirmed. |
| **Turn on `PLUS_ENFORCE=1`** in Vercel Production and redeploy | Claude, once Kotis says 1.2.0 is live | Decided Dec 21. Starts blocking past 10 AI reads a month and 3 lists. |
| **Change "15 AI reads" to 10** in the App Store description (English and Chinese) | Next time the listing can be edited | The corrected text is `store-listing/listing-1.2.0.md`. |
| **Try Import from Google Maps with a real Takeout file** on spottedinapp.com/app | Kotis | Only tested with sample files. |
| **Upload the next iPhone build** (60 or later) | Kotis in Xcode, or Claude through the Mac when Kotis says so | 60 adds the search on the Guides tab and fixes blank cards in More Guides to Try. |

**Also open**
- **Full sentences still in Title Case** across much of the app (§3 rule). Offered to Kotis, not started.
- **Marketing images on the Mac:** 79 re-rendered store and marketing images, `marketing/frames.html` and `scripts/marketing/render.js` are committed only on the Mac, on branch `claude/marketing-screenshots-dec20`, with a copy packed as `marketing-screenshots-dec20.bundle` in Documents › Spotted In App. They need pushing to GitHub. "Promo Kit", "Play Store images", "Plus review screenshots" and `native/screenshots/new` are also only on the Mac. Until then the store images in the repo are older than the ones on the App Store.
- **Guides on the web** (buying by link-out) planned for mid February 2027. **Paid lists on the web** still need `STRIPE_WEBHOOK_SECRET` and `paid-lists.sql`, and haven't been tested against real Stripe.
- **Approving creators** happens at spottedinapp.com/approvals (see Creator Guides below). Creators get 75% of net, paid monthly on the 15th, $10 minimum.
- **At least one new city a month** (Kotis's plan). Say "13 maps and counting" in marketing.
- **Google Play:** developer account, Firebase, the closed test (§8b).
- **Tokyo and Taipei** have no bus layers yet.

**Creator outreach (Dec 21).** Offer: a fee per Reel (amount not set) plus free Spotted In Plus, 50% before the Reel goes live and the rest right after. No rules on how the Reel looks, as long as it mentions the app and is an Instagram Reel and/or TikTok; don't pitch ideas to creators. Don't call the fee "cash". The deck still has blanks for the fee, Plus length, payment method and contact email. Tracker: a Google Sheet on the kotiskwok@spottedinapp.com account (https://docs.google.com/spreadsheets/d/1WAaIwU5cqH2IuTOBnHDBZJ485Hru27eAD0CmkdTeiEI/edit), with a blank copy in the handoff package.

**Paid lists (decided):** creators sell chosen lists at their own price. Fee **5%**, **2% for Plus members** (comped Plus included), no first-$100-free offer, minimum price $1.99, one-time purchase per list in v1. Stripe Connect direct charges with an application fee. Web checkout everywhere; no in-app Buy button for now (US iPhone link-out is allowed later; outside the US the iPhone would need Apple in-app purchase). Creator subscriptions and a browse store are phase 2. Plan doc: https://claude.ai/artifact/1KS1g5RXLubChVTVKkZK7f.

**Community features:** verdicts and Circles are built. Still on the canvas for Kotis to pick: **You Two** (overlap tab on a friend's profile), a friend's map over yours, **4 Friends Spotted This** on the spot card, friend faces on pins with a Friends' Picks chip, weekly Activity summary, monthly circle recap. No public leaderboards.

**Reading posts the app couldn't read**
- Instagram blocks Claude's cloud workspace (proxy 403) and web fetch (robots). A **Vercel Sandbox** in team kotis1, project nyc (region iad1) can fetch instagram.com and run `api/extract.js`'s `readPost` from a clone of the repo; stop the sandbox afterwards. It has no Anthropic or Google keys, so the AI and pinning steps only run in production.
- **Google always answers with its best guess**, so a new AI-read spot is checked before its pin is used. `pinPlace` (`api/extract.js`) sends `match` (what Google found, and whether the name fits: `likelyName` in `api/_match.js`), and `pinCheck` (`src/logic.js`) also checks the pin is within 1 km of the post's neighborhood in NYC (4 km in other cities, 20 km on state maps). A doubtful pin starts unticked, and Add a Spot asks "Is This the Right Place?". Google Maps links skip this. Test: `node scripts/test-pins.js`.
- The share path (`api/_share.js`) drops places without coordinates; if none pin, the phone gets "Couldn't Spot A Place In That".
- Public Instagram, TikTok and Threads pages give only comment counts, so reading comments isn't possible without unofficial APIs (not done).

**Marketing and growth**
- **Promo kit** (12 feed images, 2 stories) for Mon/Wed/Fri posts on IG and Threads plus one Cantonese Threads post a week; captions and calendar in https://claude.ai/artifact/HLLg4tS3X15ym2M38w8f69, images rendered by `promo-kit/_generator.py`. These use the older look; redo them in Island Line before reuse, and change footers to "iOS, Android and Web" once Play is live.
- **Store and Instagram images** in the current look come from `marketing/frames.html` (§5).
- **Promo reel** made in Higgsfield (28 s, 1080×1920, host is Kotis's sister, who agreed to appear; voice is a Higgsfield library voice). Versions: with music and city sound `2b8a1905-47ce-4758-8e6c-db708af283ed`; city sound only, for adding a trending sound in TikTok/IG, `e6e05b7f-475f-43ca-8acb-a2e2fcf5267f`. Trending TikTok sounds can only be added in the app when posting.
- **Free Plus codes** live in Supabase `nyc_plus_codes` (code, note, uses_left, months; null months = never expires). Codes are uppercased with symbols stripped (`^[A-Z0-9]{4,20}$`). Current codes: `FORLOVEDONESONLY` (50 uses), `FRDSFMLY` (typed as FRDS&FMLY too, 10 uses).
- **Campus idea (not confirmed):** promote through college Greek life, starting with a fraternity at Rowan University (Glassboro, NJ): a free Plus code for the house, a shared list and a Reel.
- Which Coming Soon city to open next: `select * from nyc_city_counts() order by people desc;` in Supabase.

- **Tokyo and Taipei data (2026-12-17):** Tokyo stations and line colours come from `nagix/mini-tokyo-3d` (`data/stations.json`, `data/railways.json`, MIT; raw.githubusercontent is reachable), kept inside the map's box, with stations of the same name within 700 m merged; badges use the official line letters (JY, G, M, A…; Yokohama subway is `YB`/`YG`). Minatomirai stations also carry `TY` because Toyoko trains run through. Taipei stations come from `repeat/northern-taiwan-metro-stations` (no Danhai or Ankeng light rail yet). Neighborhoods for both were written by hand and placed at their station. No bus layers yet: adding them means `BOX`/`FILTER` entries in `api/_osmroutes.js` and a run of the routes Action on `main`.

## Languages (English and Hong Kong Cantonese)
- Your Account → Language switches between English and 廣東話 (saved on the device as `nycList.lang`; a Hong Kong phone or browser starts in Cantonese until someone picks).
- `src/i18n.js` swaps strings as the views draw: `view.js` binds `html` to `I18N.h` when Cantonese is on, so app state and saved data stay English and English mode is untouched.
- The copy is in `src/lang-zh-hk.js`, keyed by the English text. A new English string just shows in English until it's added there. Use `I18N.pattern()` for labels with numbers in them.
- The iPhone share card reads the language from the app group (`appLang`, set by `AppGroup.setLang`).

### Creator Guides (free, Dec 2026)
- `src/guides.js` + `supabase/guides.sql` (run once in the SQL Editor). Plans → Guides tab, Your Profile → Creator Guides.
- Creators ask from the Guides tab. Approve them at **spottedinapp.com/approvals** (`approvals.html`): sign in with an account in `GUIDES_ADMIN`. It lists who is waiting and who is approved; tap a creator for the full profile (a panel on the right on a computer, a swipe-down sheet on a phone). Undo takes an approval back (their guides are hidden until they're approved again). It uses `admin-creators` and `admin-approve` in `api/_guides.js`. Creators aren't told when they're approved. The SQL line still works: `update public.nyc_creators set approved = true where handle = '<handle>';`.
- Guides can be free or paid (`GUIDES_PAID=1`). Creators get 75% of net, paid monthly on the 15th for sales two months before (after Apple pays), $10 minimum. Approved creators in the apps can also tap **Sell This List** to make a guide from a list.
- **Search** (top of Plans → Guides; `guideQ`, `guideFind`, `guideFound` in src/guides.js, `gdFound` in view.js): guide titles, and creators by name or @handle, with creators first and their guides below. Loaded guides (the newest 60) match as you type, ignoring accents; from 2 letters (1 in Chinese) it also asks Supabase, so older guides turn up. Only creators with a guide you can see are listed. Swipe back or X clears it.
- **Add Spots** (Make A Guide → Spots; `gPick…` in src/guides.js, `GuidePicker` in view.js): a full page like Explore's results, with a name search, category chips, filters (city, category, Been Here, neighborhood) and List or Map. Typing 3 letters also looks up places the creator hasn't saved (`/api/places` autocomplete, then `pin`, the cheapest lookup, once per place; Photon when Google is off). Those go in the guide only, not on the creator's map.
- **Add All to My Map** on a guide you got turns into **See on Map** once every spot is on your maps (`guideAllOn`); it closes the guide, clears the map's filters and fits the map to the spots (`guideSee`). Apple rejected build 60 on Dec 31 because the old button only said you had them all.
- Share links are `SITE()/?guide=<id>`. 3 reports hide a guide until reviewed.
- Recommendations (Dec 18): Plans → Guides opens with "Picked for You" (`guideRecs()` in src/guides.js: the open city, cities of your spots, spots you already saved, creators you follow, saves, new). Also: "In a Creator Guide" on the spot sheet, a dot on Plans/Guides for guides published since you last looked, "Want More Spots?" at the end of Explore and Browse Guides on an empty map. Not Interested (guide ⋯ menu) hides one on that device. Saves come from `nyc_guide_save_counts()` (end of guides.sql; falls back to one count per guide).

### Paid Creator Guides
- Buying: `NYCPlus.guideProduct/buyGuide` (src/plus.js) buy the consumable store product `guide_<cents + 1>` ($4.99 is `guide_500`; Apple never reuses ids, and the first `guide_499` set was deleted); then `/api/guides` `claim` checks the purchase with RevenueCat, records it in `nyc_guide_sales` and adds the guide to `nyc_guide_saves`. A claim that fails is kept in localStorage (`nycList.guideClaims`) and retried.
- Prices: `GUIDE_PRICES` in src/guides.js and the check in supabase/guides.sql ($0.99…$49.99 in $1 steps, 50 products). Each needs a consumable product in App Store Connect and Google Play, added to RevenueCat.
- Spots of a paid guide are only readable through `nyc_guide_spots()` (first 3 for people who haven't bought it).
- Payouts: creators connect Stripe Express from Plans → Guides. A Vercel cron on the 15th builds a draft (sales from before the 1st of last month, $10 minimum); the admin (GUIDES_ADMIN) sends it from Plans → Guides → Creator Payouts after adding funds to the Stripe balance.
- Set Up Payouts needs Spotted In's own Connect setup approved in Stripe (dashboard.stripe.com/connect/accounts/overview). Done Dec 22, 2026, and the first live creator account (Kotis's) shows as Enabled. If Stripe ever refuses again, the app says "Payouts Aren't Switched On Yet" and the reason is in the Vercel logs (`[guides]`).
- The Connect choices saved in Stripe fit guides: buyers purchase from Spotted In, creators use the Express Dashboard, and Spotted In covers losses and Stripe's fees. Paid lists (`_pay.js`) were built for direct charges with Stripe covering losses, so check they still work with these choices before launching them.
- Refunds: RevenueCat webhook → `/api/guides?do=rc`.
- Env: SUPABASE_SERVICE_ROLE_KEY, STRIPE_SECRET_KEY, REVENUECAT_WEBHOOK_AUTH, GUIDES_PAID=1, GUIDES_ADMIN, CRON_SECRET (see api/_guides.js; /api/guides is rewritten to /api/account?g=1 because the Hobby plan allows 12 functions).

### Import from Google Maps (Dec 2026)
- Add a Spot → Paste a Link, or Your Account → Import from Google Maps. `src/import.js` + `ImportSheet` in `src/view.js`. No AI.
- People make a file in Google Takeout (Saved, plus Maps (Your Places) for stars) and choose the zip, or the CSV/JSON files in it. It is read on the device. Google has no saved-places API for US users (its Data Portability API is only for people in the EEA, UK and Switzerland, and needs Google's app verification).
- Takeout's CSVs have no coordinates. The link's `!1s0x…:0x…` is the Google place id in another form (`placeIdOf`), so `/api/places` `pin` asks Google for exactly that place: 20 ids a call, 1,000 places a go. `pin` must keep to Place Details Essentials fields (10,000 free a month, then $5 per 1,000); adding `displayName`, `primaryType` or `priceLevel` moves it to a dearer tier.
- Food, shop and attraction categories are ticked; hotels, dropped pins and unknown ones sit under Everything Else, unticked. Places already saved are skipped. Imported spots have `via: 'import'` and no price.
