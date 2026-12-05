/*
 * M Prime Assistant: a DEMO of the site's interior design assistant, for showing the client how it would look and feel.
 * Nothing is sent anywhere: the replies are written here, the budget is worked out here, a photo stays in the browser,
 * and a "booking" only shows a confirmation card. Loaded on every page by curtain.js (and by /welcome/ itself).
 *
 * What it does, the way interior studios' best assistants do:
 *   - Find my style: pick the rooms you like from pictures, get your style with its palette, materials and a mood board.
 *   - Plan a room: room, size and how you live in it, then layout ideas and projects like it.
 *   - Budget: area and finish with sliders, an indicative range and where the money goes.
 *   - Show a photo of your room: it reads the room (light, size, style) and suggests what to change.
 *   - Our projects: a strip of cards that open the project pages.
 *   - Book a consultation: a day and a time, then a confirmation.
 *   - Typed questions are matched to these, so it answers like a person would in a demo.
 */
(function () {
  if (window.__mpConcierge) return;
  window.__mpConcierge = true;

  var INK = '#231b16', ACCENT = '#a2416d';
  var PROJECTS = [
    { t: 'Kaveri Residence', m: 'Residential, Coimbatore', s: 'kaveri-residence', i: 1, tags: 'living bedroom home warm residential' },
    { t: 'Anand Villa', m: 'Residential, Chennai', s: 'anand-villa', i: 2, tags: 'living villa luxe home residential' },
    { t: 'Mehta Penthouse', m: 'Residential, Bengaluru', s: 'mehta-penthouse', i: 5, tags: 'living penthouse modern luxe' },
    { t: 'Palm Grove Villa', m: 'Residential, Chennai', s: 'palm-grove-villa', i: 7, tags: 'villa kitchen bedroom earthy' },
    { t: 'Atrium Office', m: 'Commercial, Chennai', s: 'atrium-office', i: 4, tags: 'office workspace commercial' },
    { t: 'Brightline Studio', m: 'Commercial, Bengaluru', s: 'brightline-studio', i: 3, tags: 'office studio minimal commercial' },
    { t: 'Cedar Clinic', m: 'Commercial, Chennai', s: 'cedar-clinic', i: 6, tags: 'clinic calm commercial' },
    { t: 'Northfield Showroom', m: 'Commercial, Coimbatore', s: 'northfield-showroom', i: 8, tags: 'showroom retail commercial' },
  ];
  var STYLES = [
    { k: 'warm', name: 'Warm Minimal', img: '/dummy/square-8.jpg', palette: ['#efe7dc', '#d8c6ae', '#a88a6a', '#5b4a3c'], materials: ['Limewash walls', 'Oak veneer', 'Linen', 'Travertine'], line: 'Quiet rooms, soft light and natural textures. Fewer things, each one chosen.' },
    { k: 'luxe', name: 'Modern Luxe', img: '/dummy/square-1.jpg', palette: ['#f2ede6', '#c9b79c', '#7c6a58', '#1f1b18'], materials: ['Book-matched marble', 'Fluted panels', 'Brushed brass', 'Velvet'], line: 'Polished, layered and a little dramatic, with craft you notice up close.' },
    { k: 'indian', name: 'Indian Contemporary', img: '/dummy/square-3.jpg', palette: ['#f3e9da', '#d9a066', '#8c4a2f', '#2f3b2b'], materials: ['Teak and cane', 'Athangudi tiles', 'Handloom', 'Kota stone'], line: 'Our craft traditions in clean modern lines: cane, teak, handloom and warm colour.' },
    { k: 'earthy', name: 'Earthy Natural', img: '/dummy/square-4.jpg', palette: ['#eee6da', '#bfae8f', '#7d7259', '#3e4a3a'], materials: ['Terracotta', 'Rattan', 'Jute', 'Indoor greens'], line: 'Clay, wood and green: rooms that feel close to the garden, calm all day.' },
  ];
  var RATES = { Essential: [1600, 2200], Premium: [2600, 3600], Signature: [4200, 6000] };

  // ---------- styles ----------

  // ---------- styles ----------
  var css = [
    "@font-face{font-family:Outfit;font-weight:400;font-display:swap;src:url(/assets/fonts/outfit/outfit-latin-400-normal.woff2) format('woff2')}",
    "@font-face{font-family:Outfit;font-weight:500;font-display:swap;src:url(/assets/fonts/outfit/outfit-latin-500-normal.woff2) format('woff2')}",
    '.mpc,.mpc *{box-sizing:border-box;cursor:auto}',
    '.mpc button,.mpc a,.mpc label,.mpc input[type=range],.mpc [data-go]{cursor:pointer}',
    '.mpc{--ink:' + INK + ';--soft:#8a8079;--bg:#f7f5f3;--card:#fff;--line:rgba(42,33,27,.07);--accent:' + ACCENT + ';font:400 14px/1.5 Outfit,system-ui,sans-serif;color:var(--ink);-webkit-font-smoothing:antialiased}',
    // the mascot: a warm glass orb with two bright eyes
    '.mpc-orb{position:relative;display:block;border-radius:50%;isolation:isolate;background:radial-gradient(circle at 31% 24%,rgba(255,255,255,.98) 0,rgba(255,250,246,.85) 4%,rgba(255,236,226,.35) 11%,rgba(255,236,226,0) 22%),radial-gradient(circle at 74% 80%,rgba(48,12,40,.62) 0,rgba(48,12,40,.28) 26%,rgba(48,12,40,0) 52%),radial-gradient(circle at 50% 104%,rgba(255,170,140,.55) 0,rgba(255,170,140,0) 36%),radial-gradient(circle at 78% 70%,#7d4f8f 0,rgba(125,79,143,0) 50%),radial-gradient(circle at 26% 76%,#ef9155 0,rgba(239,145,85,0) 48%),radial-gradient(circle at 42% 38%,#e0628f 0,#c24a7d 40%,#9a4f95 72%,#6e3a78 100%);box-shadow:inset -7px -9px 16px rgba(55,14,45,.45),inset 5px 6px 12px rgba(255,255,255,.4),inset 0 0 0 1px rgba(255,255,255,.12);animation:mpc-breathe 5s ease-in-out infinite}',
    '.mpc-orb:before{content:"";position:absolute;left:14%;top:6%;width:62%;height:34%;border-radius:50%;background:linear-gradient(180deg,rgba(255,255,255,.55),rgba(255,255,255,0));filter:blur(.6px);transform:rotate(-18deg);z-index:2;pointer-events:none}',
    '.mpc-orb:after{content:"";position:absolute;left:14%;right:14%;bottom:-17%;height:14%;border-radius:50%;background:radial-gradient(rgba(70,25,55,.45),rgba(70,25,55,0) 70%);filter:blur(3px);z-index:-1;pointer-events:none}',
    '.mpc-eyes{position:absolute;left:0;right:0;top:30%;display:flex;justify-content:center;gap:16%;z-index:3;will-change:transform}',
    '.mpc-eyes i{width:13%;aspect-ratio:.62;background:#fff;border-radius:50% 50% 38% 38%/62% 62% 38% 38%;box-shadow:0 0 10px rgba(255,255,255,.7);transform-origin:center 70%;animation:mpc-blink 5s infinite}',
    '@keyframes mpc-blink{0%,45%,49%,100%{transform:scaleY(1)}47%{transform:scaleY(.12)}}',
    '@keyframes mpc-breathe{0%,100%{transform:translateY(0) scale(1)}50%{transform:translateY(-2px) scale(1.015)}}',
    // launcher + hello note
    '.mpc-launch{position:fixed;right:28px;bottom:92px;z-index:2147483000;width:50px;height:50px;padding:0;border:0;border-radius:50%;background:transparent;cursor:pointer!important;perspective:240px;transition:transform .6s cubic-bezier(.16,1,.3,1),opacity .4s}',
    '.mpc-launch .mpc-orb{width:50px;height:50px;cursor:pointer!important;will-change:transform;animation:none;filter:drop-shadow(0 10px 14px rgba(120,40,90,.35))}',
    '.mpc-launch:hover{transform:translateY(-2px) scale(1.08)}.mpc-launch *{cursor:pointer!important}',
    '.mpc-hello{position:fixed;right:88px;bottom:96px;z-index:2147483000;display:flex;align-items:center;gap:10px;padding:10px 14px 10px 10px;border-radius:18px 18px 4px 18px;background:#fff;box-shadow:0 14px 32px -16px rgba(42,33,27,.5),0 0 0 1px rgba(42,33,27,.05);font:500 14px/1.2 Outfit,system-ui,sans-serif;color:var(--ink);white-space:nowrap;opacity:0;transform:translateX(8px) scale(.92);transform-origin:100% 100%;pointer-events:none;transition:opacity .45s cubic-bezier(.16,1,.3,1),transform .55s cubic-bezier(.16,1,.3,1)}',
    '.mpc-hello small{display:block;margin-top:3px;font-weight:400;font-size:12.5px;color:#6b625b}.mpc-hello .mpc-wave{display:inline-block;font-size:20px;transform-origin:70% 80%}.mpc-hello.is-in .mpc-wave{animation:mpc-wave 1.6s ease-in-out .3s 2}@keyframes mpc-wave{0%,100%{transform:rotate(0)}20%,60%{transform:rotate(16deg)}40%,80%{transform:rotate(-8deg)}}',
    '.mpc-hello.is-in{opacity:1;transform:none;pointer-events:auto;cursor:pointer}',
    '.mpc.is-open .mpc-launch{transform:scale(.4) rotate(-30deg);opacity:0;pointer-events:none}',
    '.mpc.is-open .mpc-hello{opacity:0;transform:translateY(8px) scale(.9);pointer-events:none}',
    // panel: opens as a circle growing out of the orb, closes back into it
    '.mpc-panel{position:fixed;right:24px;bottom:24px;z-index:2147483001;width:368px;max-width:calc(100vw - 24px);height:min(640px,calc(100vh - 48px));display:flex;flex-direction:column;border-radius:26px;overflow:hidden;background:var(--bg);box-shadow:0 50px 100px -40px rgba(60,30,40,.55),0 0 0 1px rgba(42,33,27,.06);clip-path:circle(25px at calc(100% - 29px) calc(100% - 93px));opacity:0;visibility:hidden;transform:translateY(10px);transition:clip-path .55s cubic-bezier(.65,0,.35,1),opacity .35s ease .2s,transform .55s cubic-bezier(.65,0,.35,1),visibility 0s linear .56s}',
    '.mpc.is-open .mpc-panel{clip-path:circle(150% at calc(100% - 29px) calc(100% - 93px));opacity:1;visibility:visible;transform:none;transition:clip-path .8s cubic-bezier(.76,0,.24,1),opacity .2s ease,transform .8s cubic-bezier(.16,1,.3,1),visibility 0s}',
    '.mpc-views{position:relative;flex:1;min-height:0}',
    '.mpc-view{position:absolute;inset:0;display:flex;flex-direction:column;transition:transform .6s cubic-bezier(.76,0,.24,1),opacity .45s ease}',
    '.mpc-chat{transform:translateX(100%);opacity:0;pointer-events:none}',
    '.mpc.in-chat .mpc-chat{transform:none;opacity:1;pointer-events:auto}',
    '.mpc.in-chat .mpc-home{transform:translateX(-22%);opacity:0;pointer-events:none}',
    // the home screen's pieces rise in one after another as it opens
    '.mpc-home>*{opacity:0;transform:translateY(16px)}',
    '.mpc.is-open .mpc-home>*{animation:mpc-up .7s cubic-bezier(.16,1,.3,1) both}',
    '.mpc.is-open .mpc-home>:nth-child(1){animation-delay:.22s}.mpc.is-open .mpc-home>:nth-child(2){animation-delay:.3s}.mpc.is-open .mpc-home>:nth-child(3){animation-delay:.38s}.mpc.is-open .mpc-home>:nth-child(4){animation-delay:.44s}.mpc.is-open .mpc-home>:nth-child(5){animation-delay:.5s}.mpc.is-open .mpc-home>:nth-child(6){animation-delay:.56s}',
    '.mpc.is-open .mpc-foot{animation:mpc-up .7s cubic-bezier(.16,1,.3,1) .5s both}',
    '@keyframes mpc-up{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}',
    // top bars
    '.mpc-top{display:flex;align-items:center;gap:12px;padding:20px 18px 8px}',
    '.mpc-top h3{margin:0;font:500 20px/1.15 Outfit,system-ui,sans-serif;letter-spacing:-.02em}',
    '.mpc-top p{margin:4px 0 0;color:var(--soft);font-size:13px}',
    '.mpc-top--chat{padding:16px 16px 10px;justify-content:space-between}',
    '.mpc-top--chat h3{font-size:18px;text-align:center;flex:1}',
    '.mpc-round{flex:none;width:38px;height:38px;border-radius:50%;border:0;background:#fff;color:var(--ink);display:grid;place-items:center;box-shadow:0 6px 16px -10px rgba(42,33,27,.35);transition:transform .35s cubic-bezier(.16,1,.3,1),background .3s}',
    '.mpc-round:hover{transform:scale(1.06)}',
    '.mpc-round svg{width:16px;height:16px}',
    '.mpc-home .mpc-x{margin-left:auto}',
    // home: hero card, task cards, questions
    '.mpc-scroll{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none}',
    '.mpc-scroll::-webkit-scrollbar{display:none}',
    '.mpc-intro{display:flex;align-items:center;gap:12px;margin:6px 16px 4px;padding:12px 12px 12px 12px;border-radius:18px;background:#fff;box-shadow:0 1px 0 rgba(42,33,27,.04),0 10px 24px -20px rgba(42,33,27,.45)}',
    '.mpc-intro .mpc-orb{flex:none;width:46px;height:46px}',
    '.mpc-intro>div{flex:1;min-width:0}',
    '.mpc-intro>div>b{display:block;font:500 14px/1.25 Outfit,system-ui,sans-serif}',
    '.mpc-intro div>span{display:block;margin-top:2px;font-size:12.5px;color:var(--soft)}',
    '.mpc-btn{flex:none;padding:9px 14px;border-radius:20px;border:0;background:var(--ink);color:#fff;font:500 12.5px/1 Outfit,system-ui,sans-serif;transition:background .3s}',
    '.mpc-btn:hover{background:var(--accent)}',
    '.mpc-sec{padding:18px 18px 8px;font:500 11px/1 Outfit,system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:var(--soft)}',
    '.mpc-grid4{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:0 16px}',
    '.mpc-task{display:flex;flex-direction:column;align-items:flex-start;gap:10px;padding:14px;border:1px solid rgba(42,33,27,.06);border-radius:16px;background:#fff;color:var(--ink);text-align:left;transition:border-color .3s,box-shadow .35s,transform .35s cubic-bezier(.16,1,.3,1)}',
    '.mpc-task:hover{border-color:rgba(162,65,109,.25);box-shadow:0 12px 24px -20px rgba(42,33,27,.6);transform:translateY(-2px)}',
    '.mpc-task b{display:block;font:500 13.5px/1.2 Outfit,system-ui,sans-serif}',
    '.mpc-task small{display:block;margin-top:3px;font-size:12px;line-height:1.35;color:var(--soft)}',
    '.mpc-ico{width:32px;height:32px;border-radius:10px;display:grid;place-items:center;background:rgba(162,65,109,.08);color:var(--accent)}',
    '.mpc-ico svg{width:17px;height:17px}',
    '.mpc-qs{margin:0 16px 16px;border-radius:16px;background:#fff;border:1px solid rgba(42,33,27,.06);overflow:hidden}',
    '.mpc-q{display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;padding:13px 14px;border:0;border-top:1px solid rgba(42,33,27,.06);background:transparent;text-align:left;color:var(--ink);font:400 13.5px/1.35 Outfit,system-ui,sans-serif;transition:background .3s}',
    '.mpc-q:first-child{border-top:0}',
    '.mpc-q:hover{background:#faf7f4}',
    '.mpc-q svg{flex:none;width:14px;height:14px;color:#b3a9a1;transition:transform .35s cubic-bezier(.16,1,.3,1),color .3s}',
    '.mpc-q:hover svg{transform:translateX(3px);color:var(--accent)}',
    '.mpc-q:hover{padding-left:6px}',
    // chat
    '.mpc-body{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:6px 16px 10px;scrollbar-width:none}',
    '.mpc-body::-webkit-scrollbar{display:none}',
    '.mpc-row{margin:0 0 14px;animation:mpc-in .55s cubic-bezier(.16,1,.3,1) both}',
    '@keyframes mpc-in{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}',
    '.mpc-who{display:flex;align-items:center;gap:10px;margin-bottom:6px}',
    '.mpc-who .mpc-orb{width:28px;height:28px;animation:none}',
    '.mpc-who .mpc-eyes i{animation:none}',
    '.mpc-who small{display:block;font-size:11px;color:var(--soft);line-height:1.2}',
    '.mpc-who b{display:block;font-weight:500;font-size:13.5px;line-height:1.2}',
    '.mpc-msg{font-size:14px;line-height:1.55}',
    '.mpc-row.me{display:flex;justify-content:flex-end}',
    '.mpc-row.me .mpc-msg{max-width:82%;padding:10px 15px;border-radius:18px 18px 4px 18px;background:#fff;box-shadow:0 10px 24px -20px rgba(42,33,27,.6)}',
    '.mpc-msg b{font-weight:500}',
    '.mpc-msg h4{margin:0 0 4px;font:500 17px/1.25 Outfit,system-ui,sans-serif;letter-spacing:-.01em}',
    '.mpc-msg p{margin:0}',
    '.mpc-msg p+p{margin-top:6px}',
    '.mpc-msg ul{margin:6px 0 0;padding:0 0 0 18px}',
    '.mpc-msg li{margin:3px 0}',
    '.mpc-typing{display:inline-flex;gap:5px;padding:6px 0}',
    '.mpc-typing span{width:7px;height:7px;border-radius:50%;background:linear-gradient(135deg,#c94c78,#7d4f8f);animation:mpc-dot 1.1s infinite ease-in-out}',
    '.mpc-typing span:nth-child(2){animation-delay:.15s}.mpc-typing span:nth-child(3){animation-delay:.3s}',
    '@keyframes mpc-dot{0%,80%,100%{transform:translateY(0);opacity:.35}40%{transform:translateY(-4px);opacity:1}}',
    '.mpc-chips{display:flex;flex-wrap:wrap;gap:8px;margin:-4px 0 16px;justify-content:flex-end;animation:mpc-in .6s .05s cubic-bezier(.16,1,.3,1) both}',
    '.mpc-chip{padding:9px 14px;border-radius:20px;border:0;background:#fff;color:var(--ink);font:500 13px/1 Outfit,system-ui,sans-serif;box-shadow:0 8px 20px -16px rgba(42,33,27,.6);transition:background .3s,color .3s,transform .3s}',
    '.mpc-chip:hover,.mpc-chip.is-on{background:var(--accent);color:#fff;transform:translateY(-1px)}',
    // tools inside answers
    '.mpc-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:0 0 14px;animation:mpc-in .6s cubic-bezier(.16,1,.3,1) both}',
    '.mpc-tile{position:relative;padding:0;border:0;border-radius:18px;overflow:hidden;aspect-ratio:1/1;background:#ddd;outline:2px solid transparent;outline-offset:2px;transition:outline-color .3s}',
    '.mpc-tile img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .9s cubic-bezier(.16,1,.3,1)}',
    '.mpc-tile:hover img{transform:scale(1.07)}',
    '.mpc-tile span{position:absolute;left:0;right:0;bottom:0;padding:22px 10px 9px;text-align:left;color:#fff;font:500 13px/1.1 Outfit,system-ui,sans-serif;background:linear-gradient(transparent,rgba(20,14,10,.7))}',
    '.mpc-tile.is-on{outline-color:var(--accent)}',
    '.mpc-tile.is-on:after{content:"\\2713";position:absolute;top:8px;right:8px;width:22px;height:22px;border-radius:50%;background:var(--accent);color:#fff;display:grid;place-items:center;font-size:12px}',
    '.mpc-card{margin-top:10px;border-radius:18px;overflow:hidden;background:#fff;box-shadow:0 10px 26px -22px rgba(42,33,27,.5)}',
    '.mpc-swatches{display:flex;height:48px}',
    '.mpc-swatches i{flex:1}',
    '.mpc-tags{display:flex;flex-wrap:wrap;gap:5px;margin-top:8px}',
    '.mpc-tags span{font-size:11.5px;padding:4px 10px;border-radius:20px;background:rgba(201,76,120,.08);color:#8e3c63}',
    '.mpc-mood{display:grid;grid-template-columns:2fr 1fr;grid-template-rows:1fr 1fr;gap:4px;height:170px}',
    '.mpc-mood img{width:100%;height:100%;object-fit:cover;display:block}',
    '.mpc-mood img:first-child{grid-row:1/3}',
    '.mpc-carousel{margin:0 0 16px;animation:mpc-in .6s cubic-bezier(.16,1,.3,1) both}',
    '.mpc-strip{display:flex;gap:10px;overflow-x:auto;scroll-snap-type:x mandatory;scroll-behavior:smooth;scrollbar-width:none;padding:2px 0 4px}',
    '.mpc-strip::-webkit-scrollbar{display:none}',
    '.mpc-proj{flex:0 0 calc(50% - 5px);min-width:0;scroll-snap-align:start;border-radius:16px;overflow:hidden;background:#fff;color:var(--ink);text-decoration:none;border:1px solid rgba(42,33,27,.06);transition:transform .45s cubic-bezier(.16,1,.3,1),box-shadow .45s}',
    '.mpc-proj:hover{transform:translateY(-2px);box-shadow:0 12px 24px -20px rgba(42,33,27,.6)}',
    '.mpc-proj div{aspect-ratio:4/3;overflow:hidden}',
    '.mpc-proj img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .9s cubic-bezier(.16,1,.3,1)}',
    '.mpc-proj:hover img{transform:scale(1.06)}',
    '.mpc-proj b{display:block;padding:9px 10px 1px;font:500 13px/1.25 Outfit,system-ui,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.mpc-proj small{display:block;padding:0 10px 10px;color:var(--soft);font-size:11.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.mpc-nav{display:flex;align-items:center;justify-content:space-between;margin-top:8px}',
    '.mpc-nav span{font-size:12px;color:var(--soft)}',
    '.mpc-nav div{display:flex;gap:6px}',
    '.mpc-arrow{width:32px;height:32px;border-radius:50%;border:1px solid rgba(42,33,27,.12);background:#fff;color:var(--ink);display:grid;place-items:center;padding:0;transition:background .3s,color .3s,opacity .3s,border-color .3s}',
    '.mpc-arrow:hover:not(:disabled){background:var(--ink);border-color:var(--ink);color:#fff}',
    '.mpc-arrow:disabled{opacity:.35;cursor:default}',
    '.mpc-arrow svg{width:14px;height:14px}',
    '.mpc-tool{margin:0 0 14px;padding:16px;border-radius:20px;background:#fff;box-shadow:0 10px 26px -22px rgba(42,33,27,.5);animation:mpc-in .6s cubic-bezier(.16,1,.3,1) both}',
    '.mpc-tool label{display:flex;justify-content:space-between;font-size:12.5px;color:var(--soft);margin-bottom:6px}',
    '.mpc-tool label b{color:var(--ink);font-weight:500}',
    '.mpc-tool input[type=range]{width:100%;accent-color:' + ACCENT + ';margin:0 0 12px}',
    '.mpc-seg{display:flex;padding:3px;border-radius:30px;background:var(--bg);margin-bottom:14px}',
    '.mpc-seg button{flex:1;padding:9px 0;border:0;border-radius:30px;background:transparent;color:var(--ink);font:500 12.5px/1 Outfit,system-ui,sans-serif;transition:background .3s,color .3s}',
    '.mpc-seg button.is-on{background:var(--accent);color:#fff}',
    '.mpc-total{font:500 20px/1.15 Outfit,system-ui,sans-serif;letter-spacing:-.02em}',
    '.mpc-total small{display:block;margin-top:5px;font:400 12px/1.3 Outfit,system-ui,sans-serif;color:var(--soft)}',
    '.mpc-bars{margin-top:12px}',
    '.mpc-bar{display:grid;grid-template-columns:100px 1fr 34px;align-items:center;gap:8px;font-size:12px;margin:6px 0}',
    '.mpc-bar i{height:6px;border-radius:6px;background:var(--bg);overflow:hidden}',
    '.mpc-bar i em{display:block;height:100%;border-radius:6px;background:linear-gradient(90deg,#ef9155,#c94c78,#7d4f8f);transition:width .8s cubic-bezier(.16,1,.3,1)}',
    '.mpc-photo{position:relative;border-radius:20px;overflow:hidden;max-width:220px}',
    '.mpc-photo img{display:block;width:100%}',
    '.mpc-photo.is-scan:after{content:"";position:absolute;left:0;right:0;height:40%;top:-40%;background:linear-gradient(transparent,rgba(255,220,235,.6),transparent);animation:mpc-scan 1.4s ease-in-out infinite}',
    '@keyframes mpc-scan{to{top:100%}}',
    '.mpc-meter{display:grid;grid-template-columns:70px 1fr;gap:6px 8px;align-items:center;font-size:12px;margin-top:8px}',
    '.mpc-meter i{height:5px;border-radius:5px;background:#ece6e1;overflow:hidden}',
    '.mpc-meter i em{display:block;height:100%;background:linear-gradient(90deg,#ef9155,#c94c78)}',
    '.mpc-days{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;margin-bottom:10px}',
    '.mpc-day{flex:0 0 58px;padding:9px 0;border-radius:16px;border:0;background:var(--bg);color:var(--ink);text-align:center;font:500 11px/1.25 Outfit,system-ui,sans-serif;transition:background .3s,color .3s}',
    '.mpc-day b{display:block;font:500 16px/1.25 Outfit,system-ui,sans-serif}',
    '.mpc-day.is-on,.mpc-day:hover{background:var(--accent);color:#fff}',
    '.mpc-tool .mpc-chips{justify-content:flex-start;margin:0}',
    '.mpc-confirm{display:flex;gap:12px;align-items:center;padding:14px;border-radius:20px;background:#fff}',
    '.mpc-confirm .mpc-ok{flex:none;width:42px;height:42px;border-radius:50%;background:linear-gradient(135deg,#ef9155,#c94c78);color:#fff;display:grid;place-items:center;font-size:18px;animation:mpc-pop .6s cubic-bezier(.34,1.56,.64,1) both}',
    '@keyframes mpc-pop{from{transform:scale(0)}to{transform:scale(1)}}',
    // composer
    '.mpc-foot{position:relative;padding:8px 12px 12px}',
    '.mpc-form{display:flex;align-items:center;gap:4px;padding:5px 5px 5px 10px;border-radius:30px;background:#fff;box-shadow:0 12px 30px -22px rgba(42,33,27,.6),0 0 0 1px var(--line);transition:box-shadow .3s}',
    '.mpc-form:focus-within{box-shadow:0 12px 30px -22px rgba(42,33,27,.6),0 0 0 2px rgba(201,76,120,.25)}',
    '.mpc-form input[type=text]{flex:1;min-width:0;border:0;outline:0;background:transparent;color:var(--ink);font:400 14px/1.2 Outfit,system-ui,sans-serif;padding:10px 4px;cursor:text}',
    '.mpc-form input::placeholder{color:#a39a93}',
    '.mpc-ic{flex:none;width:32px;height:32px;border-radius:50%;border:0;background:transparent;color:#8a8079;display:grid;place-items:center;transition:background .3s,color .3s}',
    '.mpc-ic:hover{background:var(--bg);color:var(--ink)}',
    '.mpc-ic svg{width:19px;height:19px}',
    '.mpc-spark{flex:none;display:flex;align-items:center;gap:4px;padding:0 6px;color:#a2416d;font-size:12px;font-weight:500}',
    '.mpc-spark svg{width:14px;height:14px}',
    '.mpc-go{flex:none;width:42px;height:42px;border-radius:50%;border:0;color:#fff;display:grid;place-items:center;background:radial-gradient(circle at 30% 25%,#ffb38a,#c94c78 55%,#7d4f8f);box-shadow:0 10px 22px -10px rgba(150,60,100,.8);transition:transform .35s cubic-bezier(.16,1,.3,1)}',
    '.mpc-go:hover{transform:scale(1.06)}',
    '.mpc-go svg{width:20px;height:20px}',
    '.mpc-go .s-send{display:none}.mpc-form.has-text .mpc-go .s-send{display:block}.mpc-form.has-text .mpc-go .s-mic{display:none}',
    '.mpc-go.is-rec{animation:mpc-rec 1s infinite}',
    '@keyframes mpc-rec{50%{box-shadow:0 0 0 8px rgba(201,76,120,.18)}}',
    '.mpc-note{margin-top:8px;text-align:center;font-size:10.5px;color:#a39a93}',
    '@media (max-width:600px){.mpc-panel{right:8px;bottom:8px;width:calc(100vw - 16px);height:calc(100vh - 16px);border-radius:24px}.mpc-launch{right:16px;bottom:80px}.mpc-hello{right:76px;bottom:84px}}',
    '@media (prefers-reduced-motion:reduce){.mpc *{animation:none!important;transition:none!important}}',
  ].join('');

  var ICON = {
    close: '<svg viewBox="0 0 14 14"><path d="M1 1l12 12M13 1L1 13" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>',
    back: '<svg viewBox="0 0 20 20"><path d="M17 10H3m6-6l-6 6 6 6" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    clip: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M21 11.5l-8.6 8.6a5.5 5.5 0 01-7.8-7.8l9.2-9.2a3.7 3.7 0 015.2 5.2l-9.2 9.2a1.8 1.8 0 01-2.6-2.6l8.5-8.5"/></svg>',
    mic: '<svg class="s-mic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor"/><path d="M5.5 11a6.5 6.5 0 0013 0M12 17.5V21"/></svg>',
    send: '<svg class="s-send" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    spark: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l1.8 5.6L19.5 9.5l-5.7 1.9L12 17l-1.8-5.6L4.5 9.5l5.7-1.9zM19 15l.8 2.2 2.2.8-2.2.8L19 21l-.8-2.2-2.2-.8 2.2-.8z"/></svg>',
    style: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 3a9 9 0 100 18c1.2 0 1.6-.9 1.2-1.8-.5-1 .2-2.2 1.3-2.2H17a4 4 0 004-4c0-5.5-4-10-9-10z"/><circle cx="7.5" cy="11" r="1.2" fill="currentColor"/><circle cx="10.5" cy="7" r="1.2" fill="currentColor"/><circle cx="15.5" cy="7.5" r="1.2" fill="currentColor"/></svg>',
    plan: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M3 4h18v16H3zM3 12h8V4M15 12h6M11 16v4"/></svg>',
    budget: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4h10M7 8.5h10M7 4c4.5 0 6 2 6 4.5S11.5 13 7 13l8 7"/></svg>',
    proj: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 16l5-5 4 4 3-3 6 6"/><circle cx="16" cy="9" r="1.6"/></svg>',
    chev: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3l5 5-5 5"/></svg>',
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
  };
  var ORB = '<span class="mpc-orb"><span class="mpc-eyes"><i></i><i></i></span></span>';
  var TASKS = [
    { k: 'style', t: 'Find my style', d: 'Pick rooms you love', i: 'style' },
    { k: 'plan', t: 'Plan a room', d: 'Layout and first ideas', i: 'plan' },
    { k: 'budget', t: 'Cost estimate', d: 'An indicative range', i: 'budget' },
    { k: 'projects', t: 'Our projects', d: 'Homes we have made', i: 'proj' },
  ];
  var QUESTIONS = [
    { c: 'Process', q: 'How long does a home take?' },
    { c: 'Kitchen', q: 'What does a modular kitchen cost?' },
    { c: 'Process', q: 'Which cities do you work in?' },
  ];

  function ready(fn) { if (document.body) fn(); else document.addEventListener('DOMContentLoaded', fn); }
  ready(function () {
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

    var root = document.createElement('div'); root.className = 'mpc';
    var h = new Date().getHours(), hi = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
    root.innerHTML =
      '<div class="mpc-hello" role="status"><span class="mpc-wave" aria-hidden="true">\uD83D\uDC4B</span><span>Hi, I\'m Maya<small>May I help you with your space?</small></span></div>' +
      '<button class="mpc-launch" type="button" aria-label="Open the M Prime assistant">' + ORB + '</button>' +
      '<section class="mpc-panel" role="dialog" aria-label="M Prime assistant" aria-hidden="true"><div class="mpc-views">' +
        '<div class="mpc-view mpc-home">' +
          '<header class="mpc-top"><div><h3>' + hi + '</h3><p>How may I help with your space today?</p></div><button class="mpc-round mpc-x" type="button" aria-label="Close">' + ICON.close + '</button></header>' +
          '<div class="mpc-scroll">' +
            '<div class="mpc-intro">' + ORB + '<div><b>Talk to a designer</b><span>Your first consultation is free</span></div><button class="mpc-btn" type="button" data-go="book">Book</button></div>' +
            '<div class="mpc-sec">How can I help</div>' +
            '<div class="mpc-grid4">' + TASKS.map(function (t) { return '<button class="mpc-task" type="button" data-go="' + t.k + '"><span class="mpc-ico">' + ICON[t.i] + '</span><span><b>' + t.t + '</b><small>' + t.d + '</small></span></button>'; }).join('') + '</div>' +
            '<div class="mpc-sec">Common questions</div>' +
            '<div class="mpc-qs"></div>' +
          '</div>' +
        '</div>' +
        '<div class="mpc-view mpc-chat">' +
          '<header class="mpc-top mpc-top--chat"><button class="mpc-round mpc-back" type="button" aria-label="Back">' + ICON.back + '</button><h3 class="mpc-ctitle">Assistant</h3><button class="mpc-round mpc-x" type="button" aria-label="Close">' + ICON.close + '</button></header>' +
          '<div class="mpc-body" aria-live="polite"></div>' +
        '</div>' +
      '</div>' +
      '<footer class="mpc-foot"><form class="mpc-form"><button class="mpc-ic mpc-clip" type="button" aria-label="Share a photo of your room">' + ICON.clip + '</button><input type="file" accept="image/*" hidden><input type="text" placeholder="Message" aria-label="Your message"><span class="mpc-spark">' + ICON.spark + 'Demo</span><button class="mpc-go" type="submit" aria-label="Speak or send">' + ICON.mic + ICON.send + '</button></form>' +
      '<div class="mpc-note">Demo: nothing you type or share leaves this page.</div></footer>' +
      '</section>';
    document.body.appendChild(root);

    var panel = root.querySelector('.mpc-panel'), body = root.querySelector('.mpc-body');
    var form = root.querySelector('.mpc-form'), input = root.querySelector('input[type=text]'), file = root.querySelector('input[type=file]');
    var ctitle = root.querySelector('.mpc-ctitle');

    // the 3D site listens to the wheel, touch and keys on the whole page: keep them inside the assistant
    ['wheel', 'touchmove', 'touchstart', 'keydown', 'keyup', 'pointerdown', 'mousedown', 'click'].forEach(function (t) {
      panel.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true });
    });

    function open() {
      root.classList.add('is-open'); panel.setAttribute('aria-hidden', 'false');
      hideHello();
    }
    function close() { root.classList.remove('is-open'); panel.setAttribute('aria-hidden', 'true'); }
    function toChat(title) { ctitle.textContent = title || 'Assistant'; root.classList.add('in-chat'); }
    function toHome() { root.classList.remove('in-chat'); }
    root.querySelector('.mpc-launch').addEventListener('click', open);
    root.querySelectorAll('.mpc-x').forEach(function (b) { b.addEventListener('click', close); });
    root.querySelector('.mpc-back').addEventListener('click', toHome);
    var esc = function (e) { if (e.key === 'Escape' && root.classList.contains('is-open')) close(); };
    document.addEventListener('keydown', esc); panel.addEventListener('keydown', esc);
    window.mpConcierge = { open: open, close: close };

    // "Hi, I'm Maya" beside the orb: once, briefly, a few seconds in; then whenever the orb is hovered
    var hello = root.querySelector('.mpc-hello'), helloT = 0, launch = root.querySelector('.mpc-launch');
    function showHello(ms) { if (root.classList.contains('is-open')) return; clearTimeout(helloT); hello.classList.add('is-in'); if (ms) helloT = setTimeout(hideHello, ms); }
    function hideHello() { clearTimeout(helloT); hello.classList.remove('is-in'); }
    var seen = false; try { seen = !!sessionStorage.getItem('mpc-hello-seen'); sessionStorage.setItem('mpc-hello-seen', '1'); } catch (e) {}
    // (on the home page, not over the welcome: it waits until the welcome has lifted)
    if (!seen) (function later() { if (document.querySelector('.approach:not(.is-revealed)')) return void setTimeout(later, 400); setTimeout(function () { if (!document.querySelector('.approach:not(.is-revealed)')) showHello(4200); else later(); }, 2600); })();
    launch.addEventListener('mouseenter', function () { showHello(0); });
    launch.addEventListener('mouseleave', function () { clearTimeout(helloT); helloT = setTimeout(hideHello, 900); });
    hello.addEventListener('mouseenter', function () { clearTimeout(helloT); });
    hello.addEventListener('mouseleave', function () { helloT = setTimeout(hideHello, 700); });
    hello.addEventListener('click', open);

    // the orbs follow the cursor: the small one turns its whole face toward it, and both orbs' eyes look at it.
    // Eased every frame, so it feels alive; the closer the cursor, the wider the eyes.
    var mx = innerWidth / 2, my = innerHeight / 2, track = [];
    root.querySelectorAll('.mpc-launch .mpc-orb, .mpc-intro .mpc-orb').forEach(function (o) { track.push({ o: o, eyes: o.querySelector('.mpc-eyes'), turn: !!o.closest('.mpc-launch'), rx: 0, ry: 0, ex: 0, ey: 0, sc: 1 }); });
    // Each orb's place is measured only when the page is resized or scrolled (measuring every frame forced a layout
    // each frame), and the loop stops once the orbs have settled; the next pointer move starts it again.
    var dirty = true, running = false;
    var remeasure = function () { dirty = true; wake(); };
    addEventListener('resize', remeasure, { passive: true });
    addEventListener('scroll', remeasure, { passive: true, capture: true });
    addEventListener('pointermove', function (e) { mx = e.clientX; my = e.clientY; wake(); }, { passive: true });
    function wake() { if (!running) { running = true; requestAnimationFrame(tick); } }
    function tick() {
      // nothing to follow while the tab is hidden or a page change curtain covers the orb
      if (document.hidden || /mp-(tc-on|leaving|curtain)/.test(document.documentElement.className)) { running = false; return; }
      if (dirty) {
        dirty = false;
        track.forEach(function (t) {
          // its place without the lean it is given here
          var r = t.o.getBoundingClientRect();
          t.r = { w: r.width, cx: r.left + r.width / 2 - (t.turn ? t.ry : 0), cy: r.top + r.height / 2 - (t.turn ? t.rx : 0) };
        });
      }
      var moving = false;
      track.forEach(function (t) {
        var r = t.r; if (!r || !r.w) return;
        var dx = mx - r.cx, dy = my - r.cy, d = Math.max(1, Math.hypot(dx, dy));
        var near = Math.max(0, 1 - d / 420);
        var tx = dx / d * Math.min(1, d / 160), ty = dy / d * Math.min(1, d / 160);
        var ex = (tx * r.w * 0.16 - t.ex) * 0.2, ey = (ty * r.w * 0.12 - t.ey) * 0.2, sc = ((1 + near * 0.25) - t.sc) * 0.15;
        t.ex += ex; t.ey += ey; t.sc += sc;
        if (Math.abs(ex) + Math.abs(ey) > 0.01 || Math.abs(sc) > 0.0005) moving = true;
        // on a sphere: the further round the face turns, the narrower (x) or flatter (y) it looks
        var fx = 1 - Math.min(0.32, Math.abs(t.ex) / r.w * 2.4), fy = 1 - Math.min(0.26, Math.abs(t.ey) / r.w * 2.6);
        t.eyes.style.transform = 'translate(' + t.ex.toFixed(2) + 'px,' + t.ey.toFixed(2) + 'px) scale(' + fx.toFixed(3) + ',' + (fy * t.sc).toFixed(3) + ')';
        if (t.turn) {
          var ry = (tx * 3 - t.ry) * 0.14, rx = (ty * 3 - t.rx) * 0.14;   // a lean of a few pixels, not a tilt
          t.ry += ry; t.rx += rx;
          if (Math.abs(ry) + Math.abs(rx) > 0.01) moving = true;
          t.o.style.transform = 'translate(' + t.ry.toFixed(2) + 'px,' + t.rx.toFixed(2) + 'px)';
        }
      });
      if (moving) requestAnimationFrame(tick); else running = false;
    }
    // the curtain lifting or the tab coming back: measure again and settle
    new MutationObserver(remeasure).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    document.addEventListener('visibilitychange', remeasure);
    wake();

    // ---------- building blocks ----------
    function scroll() { requestAnimationFrame(function () { body.scrollTop = body.scrollHeight; }); }
    function add(node) { body.appendChild(node); scroll(); return node; }
    function el(tag, cls, html) { var n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; }
    function now() { return new Date().toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }).replace(' ', '').toLowerCase(); }
    function me(text) { var r = el('div', 'mpc-row me'); r.appendChild(el('div', 'mpc-msg')).textContent = text; add(r); }
    var queue = Promise.resolve();
    // the assistant "types" for a moment that grows with the length of what it says
    function say(html, extra) {
      queue = queue.then(function () {
        return new Promise(function (done) {
          var head = '<div class="mpc-who">' + ORB + '<div><small>' + now() + '</small><b>M Prime Assistant</b></div></div>';
          var t = add(el('div', 'mpc-row', head + '<div class="mpc-typing"><span></span><span></span><span></span></div>'));
          var wait = Math.min(1500, 450 + html.replace(/<[^>]+>/g, '').length * 9);
          setTimeout(function () {
            t.remove();
            var r = el('div', 'mpc-row', head), m = el('div', 'mpc-msg', html); r.appendChild(m); add(r);
            if (extra) extra(m);
            scroll(); setTimeout(done, 160);
          }, wait);
        });
      });
      return queue;
    }
    function after(fn) { queue = queue.then(function () { fn(); scroll(); }); return queue; }
    function chips(list) {
      after(function () {
        var c = el('div', 'mpc-chips');
        list.forEach(function (it) {
          var b = el('button', 'mpc-chip'); b.type = 'button'; b.textContent = it[0];
          b.addEventListener('click', function () { c.remove(); me(it[0]); it[1](); });
          c.appendChild(b);
        });
        add(c);
      });
    }
    var MENU = [
      ['Find my style', style], ['Plan a room', plan], ['Estimate a budget', budget],
      ['Show our projects', function () { projects('Here are some of the homes and spaces we have designed. Tap one to step inside.'); }],
      ['Book a consultation', book],
    ];
    function more() { chips(MENU); }
    function money(n) { return '₹' + (n >= 100000 ? (n / 100000).toFixed(n >= 1000000 ? 1 : 2).replace(/\.?0+$/, '') + ' lakh' : n.toLocaleString('en-IN')); }

    // ---------- home screen ----------
    var GO = {
      style: ['Find my style', function () { style(); }],
      plan: ['Plan a room', function () { plan(); }],
      budget: ['Cost estimate', function () { budget(); }],
      projects: ['Our projects', function () { projects('Here are some of the homes and spaces we have designed. Tap one to step inside.'); }],
      book: ['Book a visit', function () { book(); }],
    };
    function start(key) {
      var g = GO[key]; if (!g) return;
      body.innerHTML = ''; queue = Promise.resolve();
      toChat(g[0]); me(g[0]); g[1]();
    }
    root.querySelectorAll('[data-go]').forEach(function (b) { b.addEventListener('click', function () { start(b.getAttribute('data-go')); }); });
    var qs = root.querySelector('.mpc-qs');
    QUESTIONS.forEach(function (q) {
      var b = el('button', 'mpc-q', '<span>' + q.q + '</span>' + ICON.chev); b.type = 'button';
      b.addEventListener('click', function () { body.innerHTML = ''; queue = Promise.resolve(); toChat('Assistant'); me(q.q); answer(q.q); });
      qs.appendChild(b);
    });
    input.addEventListener('input', function () { form.classList.toggle('has-text', !!input.value.trim()); });

    // ---------- flows ----------
    function welcome() {
      var h = new Date().getHours(), hi = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
      say('<h4>' + hi + '.</h4><p>I am the M Prime concierge. I can help you find your style, plan a room, see what it may cost, or book time with our designers.</p>');
      say('<p>Where would you like to begin?</p>');
      more();
    }

    function style() {
      say('<p>Pick the rooms that feel most like you. Choose one or more, then tell me when you are done.</p>');
      after(function () {
        var g = el('div', 'mpc-grid'), on = {};
        STYLES.forEach(function (s) {
          var b = el('button', 'mpc-tile', '<img src="' + s.img + '" alt=""><span>' + s.name + '</span>'); b.type = 'button';
          b.addEventListener('click', function () { on[s.k] = !on[s.k]; b.classList.toggle('is-on', on[s.k]); });
          g.appendChild(b);
        });
        add(g);
        var c = el('div', 'mpc-chips'), d = el('button', 'mpc-chip', 'These are me'); d.type = 'button';
        d.addEventListener('click', function () {
          var pick = STYLES.filter(function (s) { return on[s.k]; }); if (!pick.length) pick = [STYLES[0]];
          g.style.pointerEvents = 'none'; c.remove(); me(pick.map(function (s) { return s.name; }).join(', '));
          styleResult(pick);
        });
        c.appendChild(d); add(c);
      });
    }
    function styleResult(pick) {
      var s = pick[0], second = pick[1];
      var name = second ? s.name + ' with a touch of ' + second.name : s.name;
      say('<p>Lovely choice. Your style reads as</p><h4 style="margin-top:6px">' + name + '</h4><p>' + s.line + '</p>', function (m) {
        var card = el('div', 'mpc-card');
        card.innerHTML = '<div class="mpc-swatches">' + s.palette.map(function (c) { return '<i style="background:' + c + '"></i>'; }).join('') + '</div>' +
          '<div style="padding:10px 12px 12px"><div style="font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:rgba(42,33,27,.55)">Palette and materials</div><div class="mpc-tags">' +
          s.materials.concat(second ? second.materials.slice(0, 2) : []).map(function (x) { return '<span>' + x + '</span>'; }).join('') + '</div></div>';
        m.appendChild(card);
      });
      say('<p>I made you a small mood board to start from.</p>', function (m) {
        var imgs = STYLES.indexOf(s) % 2 ? ['/dummy/wide-2.jpg', '/dummy/tall-2.jpg', '/dummy/square-6.jpg'] : ['/dummy/wide-1.jpg', '/dummy/tall-4.jpg', '/dummy/square-2.jpg'];
        var mood = el('div', 'mpc-card mpc-mood', imgs.map(function (x) { return '<img src="' + x + '" alt="">'; }).join(''));
        m.appendChild(mood);
      });
      chips([['Plan a room in this style', plan], ['What would it cost?', budget], ['Book a consultation', book]]);
    }

    function plan() {
      var choice = {};
      say('<p>Which room are we designing?</p>');
      chips(['Living room', 'Bedroom', 'Kitchen', 'Home office', 'Whole home'].map(function (r) {
        return [r, function () {
          choice.room = r;
          say('<p>And roughly how big is it?</p>');
          chips(['Compact, under 150 sq ft', 'Medium, 150 to 300 sq ft', 'Generous, over 300 sq ft'].map(function (z) {
            return [z, function () {
              choice.size = z;
              planResult(choice);
            }];
          }));
        }];
      }));
    }
    var IDEAS = {
      'Living room': ['Float the sofa off the wall to make a calm conversation circle', 'Layer light: a cove for evenings, a floor lamp to read by, daylight kept clear', 'One long, low storage wall to keep surfaces quiet'],
      'Bedroom': ['Bed on the longest wall, facing the window light', 'Upholstered headboard in a soft texture to calm the room', 'Wardrobes flush and handle-less so the room feels larger'],
      'Kitchen': ['A working triangle under 6 metres between hob, sink and fridge', 'Tall units on one wall, open shelves only where you reach daily', 'Quartz counters with a warm wood or fluted front'],
      'Home office': ['Desk side-on to the window so light falls across the page', 'Acoustic panels behind the screen for calls', 'Closed storage so the work can be put away at the end of the day'],
      'Whole home': ['One palette that flows room to room, with a change of texture in each', 'Built-ins planned early so the joinery and lighting work together', 'A clear arrival: the first view from the door sets the mood'],
    };
    function planResult(c) {
      var small = /Compact/.test(c.size);
      var ideas = IDEAS[c.room].slice();
      if (small) ideas.push('Mirrors and pale floors to open it up');
      say('<h4>Your ' + c.room.toLowerCase() + ', first thoughts</h4><ul>' + ideas.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>');
      projects('Here are a few spaces we designed for people with a similar brief.', c.room);
      chips([['Estimate a budget', budget], ['Book a consultation', book], ['Something else', more]]);
    }

    function projects(text, hint) {
      say('<p>' + text + '</p>');
      after(function () {
        var words = (hint || '').toLowerCase().split(/\W+/);
        var list = PROJECTS.slice().sort(function (a, b) {
          var sa = words.filter(function (w) { return w && a.tags.indexOf(w) >= 0; }).length, sb = words.filter(function (w) { return w && b.tags.indexOf(w) >= 0; }).length;
          return sb - sa;
        }).slice(0, 6);
        // two at a time, inside the panel; the arrows move one card along, and the count says where you are
        var box = el('div', 'mpc-carousel'), s = el('div', 'mpc-strip');
        list.forEach(function (p) {
          var a = el('a', 'mpc-proj', '<div><img src="/dummy/card-' + p.i + '.jpg" alt="' + p.t + '"></div><b>' + p.t + '</b><small>' + p.m + '</small>');
          a.href = '/projects/' + p.s + '/';
          s.appendChild(a);
        });
        var arrow = function (d) { return '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' + (d < 0 ? 'M10 3L5 8l5 5' : 'M6 3l5 5-5 5') + '"/></svg>'; };
        var nav = el('div', 'mpc-nav', '<span></span><div><button class="mpc-arrow" type="button" aria-label="Previous projects">' + arrow(-1) + '</button><button class="mpc-arrow" type="button" aria-label="More projects">' + arrow(1) + '</button></div>');
        var count = nav.querySelector('span'), prev = nav.querySelectorAll('.mpc-arrow')[0], next = nav.querySelectorAll('.mpc-arrow')[1];
        var step = function () { var c = s.querySelector('.mpc-proj'); return c ? c.getBoundingClientRect().width + 10 : s.clientWidth / 2; };
        var sync = function () {
          var first = Math.round(s.scrollLeft / step());
          count.textContent = (first + 1) + '\u2013' + Math.min(list.length, first + 2) + ' of ' + list.length;
          prev.disabled = s.scrollLeft < 4; next.disabled = s.scrollLeft + s.clientWidth >= s.scrollWidth - 4;
        };
        prev.addEventListener('click', function () { s.scrollBy({ left: -step(), behavior: 'smooth' }); });
        next.addEventListener('click', function () { s.scrollBy({ left: step(), behavior: 'smooth' }); });
        s.addEventListener('scroll', function () { requestAnimationFrame(sync); }, { passive: true });
        box.appendChild(s); box.appendChild(nav);
        add(box); setTimeout(sync, 60);
      });
    }

    function budget() {
      say('<p>Move the sliders and I will work out an indicative range for you.</p>');
      after(function () {
        var t = el('div', 'mpc-tool');
        t.innerHTML = '<label>Area <b class="v-area"></b></label><input type="range" min="150" max="5000" step="50" value="1400" class="r-area">' +
          '<label>Rooms <b class="v-rooms"></b></label><input type="range" min="1" max="8" step="1" value="3" class="r-rooms">' +
          '<div class="mpc-seg">' + Object.keys(RATES).map(function (k, i) { return '<button type="button" class="' + (i === 1 ? 'is-on' : '') + '">' + k + '</button>'; }).join('') + '</div>' +
          '<div class="mpc-total"></div><div class="mpc-bars"></div>';
        var area = t.querySelector('.r-area'), rooms = t.querySelector('.r-rooms'), finish = 'Premium';
        t.querySelectorAll('.mpc-seg button').forEach(function (b) {
          b.addEventListener('click', function () { t.querySelectorAll('.mpc-seg button').forEach(function (x) { x.classList.remove('is-on'); }); b.classList.add('is-on'); finish = b.textContent; calc(); });
        });
        var SPLIT = [['Joinery', 34], ['Civil and flooring', 22], ['Lighting and electrical', 14], ['Furniture', 18], ['Styling and decor', 12]];
        function calc() {
          var a = +area.value, r = RATES[finish], lo = a * r[0] * (1 + (+rooms.value - 3) * 0.02), hi = a * r[1] * (1 + (+rooms.value - 3) * 0.02);
          t.querySelector('.v-area').textContent = a.toLocaleString('en-IN') + ' sq ft';
          t.querySelector('.v-rooms').textContent = rooms.value;
          t.querySelector('.mpc-total').innerHTML = money(Math.round(lo / 10000) * 10000) + ' to ' + money(Math.round(hi / 10000) * 10000) + '<small>' + finish + ' finish, design and execution, about ' + Math.round(10 + a / 220) + ' weeks</small>';
          t.querySelector('.mpc-bars').innerHTML = SPLIT.map(function (s) { return '<div class="mpc-bar"><span>' + s[0] + '</span><i><em style="width:' + s[1] * 2.6 + '%"></em></i><span>' + s[1] + '%</span></div>'; }).join('');
        }
        area.addEventListener('input', calc); rooms.addEventListener('input', calc); calc();
        add(t);
      });
      say('<p>This is only a guide. Our designers give a fixed, itemised quote after a site visit.</p>');
      chips([['Book a site visit', book], ['Find my style', style], ['Show our projects', function () { projects('Here are a few of our recent projects.'); }]]);
    }

    function book() {
      say('<p>Our designers would love to meet you. Pick a day that suits you.</p>');
      after(function () {
        var t = el('div', 'mpc-tool'), days = el('div', 'mpc-days'), d0 = new Date(), picked = null;
        for (var i = 1; i <= 7; i++) {
          var d = new Date(d0.getFullYear(), d0.getMonth(), d0.getDate() + i);
          if (d.getDay() === 0) continue;
          (function (d) {
            var b = el('button', 'mpc-day', d.toLocaleDateString('en-IN', { weekday: 'short' }) + '<b>' + d.getDate() + '</b>' + d.toLocaleDateString('en-IN', { month: 'short' })); b.type = 'button';
            b.addEventListener('click', function () { days.querySelectorAll('.mpc-day').forEach(function (x) { x.classList.remove('is-on'); }); b.classList.add('is-on'); picked = d; slots.style.display = 'flex'; });
            days.appendChild(b);
          })(d);
        }
        var slots = el('div', 'mpc-chips'); slots.style.display = 'none'; slots.style.margin = '0';
        ['10:30 am', '12:00 pm', '3:00 pm', '5:30 pm'].forEach(function (s) {
          var b = el('button', 'mpc-chip', s); b.type = 'button';
          b.addEventListener('click', function () {
            t.style.pointerEvents = 'none'; t.style.opacity = '.6';
            var when = picked.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' }) + ', ' + s;
            me(when);
            say('<p>In person at our studio, or a video call?</p>');
            chips([['At the studio', function () { confirm(when, 'At the M Prime studio'); }], ['Video call', function () { confirm(when, 'Video call, link sent by email'); }], ['At my site', function () { confirm(when, 'Site visit at your home'); }]]);
          });
          slots.appendChild(b);
        });
        t.appendChild(days); t.appendChild(slots); add(t);
      });
    }
    function confirm(when, where) {
      say('<div class="mpc-confirm"><span class="mpc-ok">✓</span><div><h4 style="margin:0">You are booked</h4><p>' + when + '<br>' + where + '</p></div></div>', null);
      say('<p>Bring a few photos of your space and anything you love. In the live version this would send a calendar invite and a WhatsApp reminder.</p>');
      chips([['Find my style first', style], ['Something else', more]]);
    }

    function photo(src) {
      var r = el('div', 'mpc-row me'), w = el('div', 'mpc-photo is-scan', '<img alt="Your room" src="' + src + '">'); r.appendChild(w); add(r);
      say('<p>Looking at your room…</p>');
      after(function () { setTimeout(function () { w.classList.remove('is-scan'); }, 1400); });
      say('<h4>What I see</h4><p>A bright room with good daylight and a simple layout, a little busy along one wall.</p>', function (m) {
        m.appendChild(el('div', 'mpc-meter', '<span>Daylight</span><i><em style="width:78%"></em></i><span>Space</span><i><em style="width:58%"></em></i><span>Clutter</span><i><em style="width:46%"></em></i><span>Warmth</span><i><em style="width:40%"></em></i>'));
      });
      say('<p>Three changes would make the biggest difference:</p><ul><li>Warm the light with 2700K bulbs and one lamp at eye level</li><li>Move storage into one built-in wall so the room breathes</li><li>Add texture: a wool rug, linen curtains, a wood accent</li></ul>');
      chips([['Find my style', style], ['Estimate a budget', budget], ['Book a consultation', book]]);
    }
    root.querySelector('.mpc-clip').addEventListener('click', function () { file.click(); });
    file.addEventListener('change', function () {
      var f = file.files && file.files[0]; if (!f) return;
      if (!root.classList.contains('in-chat')) { body.innerHTML = ''; queue = Promise.resolve(); toChat('Your room'); }
      var rd = new FileReader(); rd.onload = function () { photo(rd.result); }; rd.readAsDataURL(f); file.value = '';
    });

    // the round button: speaks (a demo) while the box is empty, sends once something is typed
    var go = root.querySelector('.mpc-go');
    function listen() {
      if (go.classList.contains('is-rec')) return;
      go.classList.add('is-rec'); input.placeholder = 'Listening…';
      setTimeout(function () { go.classList.remove('is-rec'); input.placeholder = 'Message'; input.value = 'I want a calm bedroom with warm wood'; form.classList.add('has-text'); input.focus(); }, 1800);
    }

    // typed questions, matched to the flows
    function answer(q) {
      var s = q.toLowerCase();
      if (/budget|cost|price|how much|quote|lakh|rate/.test(s)) return budget();
      if (/book|meet|visit|appointment|call|consult/.test(s)) return book();
      if (/style|taste|look|vibe|mood|aesthetic/.test(s)) return style();
      if (/project|portfolio|work|example|show/.test(s)) return projects('Here are a few of our projects you might like.', s);
      if (/time|long|weeks|duration|when/.test(s)) { say('<p>Most homes take <b>10 to 16 weeks</b> from the first conversation to handover: two to three weeks of design, then build and joinery, then styling. Single rooms can be ready in six to eight weeks.</p>'); return more(); }
      if (/where|city|location|chennai|bengaluru|coimbatore|madurai/.test(s)) { say('<p>We have studios in Coimbatore, Madurai and Chennai, and work across Tamil Nadu and Bengaluru. For other cities, our designers travel for larger homes.</p>'); return more(); }
      if (/process|how do you|steps|work with/.test(s)) { say('<ul><li><b>Listen:</b> a first conversation and a site visit</li><li><b>Design:</b> mood boards, layouts and 3D views</li><li><b>Build:</b> our own joinery and site supervision</li><li><b>Style:</b> the finishing touches, then handover</li></ul>'); return chips([['Book a consultation', book], ['Something else', more]]); }
      if (/bed|living|kitchen|office|room|bath|dining|wood|calm|warm/.test(s)) {
        var room = /bed/.test(s) ? 'Bedroom' : /kitchen/.test(s) ? 'Kitchen' : /office/.test(s) ? 'Home office' : 'Living room';
        say('<p>That sounds beautiful. Here are first thoughts for your ' + room.toLowerCase() + ':</p><ul>' + IDEAS[room].map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>');
        projects('And a few spaces we made with a similar feeling.', room + ' ' + s);
        return chips([['Find my style', style], ['Estimate a budget', budget], ['Book a consultation', book]]);
      }
      if (/hi|hello|hey|namaste|vanakkam/.test(s)) { say('<p>Hello! How can I help with your space today?</p>'); return more(); }
      say('<p>Good question. A designer would answer that best, but I can help you find your style, plan a room or estimate a budget right now.</p>');
      more();
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var q = input.value.trim(); if (!q) return listen();
      input.value = ''; form.classList.remove('has-text'); body.querySelectorAll('.mpc-chips').forEach(function (c) { c.remove(); });
      if (!root.classList.contains('in-chat')) { body.innerHTML = ''; queue = Promise.resolve(); toChat('Assistant'); }
      me(q); answer(q);
    });
  });
})();
