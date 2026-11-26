/*
 * Welcome gate (a blocking script at the top of <body> on every engine page, after gsap.min.js).
 *
 * /welcome/ is the home page with this intro in front of it:
 *   1. The loader: a black page cut by a fine 3 x 3 grid, a dotted cube in the middle, a bronze bar with a hatched
 *      tail, a large percentage at the foot, glyph marks down the left that light one by one.
 *   2. The waiting room: the grid opens out into a hairline frame and the night courtyard's floor appears behind
 *      (welcome-world.js). "Hold to enter M Prime": holding fills the cube with points; letting go early drains it.
 *   3. The build: the courtyard draws itself and the form gathers (welcome-world.js), then the interface arrives:
 *      menu, the four forms, a label joined to the form by a fine line, the cursor's position and the time.
 *   4. Scrolling (or swiping, or the arrows) re-forms the point sculpture as the next shape. Past the last one, or
 *      with "View projects", the visitor goes on to the Projects page. "Home" opens into the home hero: the address
 *      becomes "/", the home headline plays its reveal. Back, or scrolling up on the home hero, returns here.
 */
(function () {
  if (window.__mpGate) return;
  window.__mpGate = true;
  var gsap = window.gsap;
  if (!gsap) return;
  gsap.ticker.lagSmoothing(0);

  var isWelcomePath = function (p) { return /^\/welcome\/?$/.test(p); };
  var engineSite = !/^\/(symphony-of-spaces|studio|signature|gravity|clients)\//.test(location.pathname);
  if (!engineSite) return;

  var root = document.documentElement;
  var state = isWelcomePath(location.pathname) ? 'welcome' : 'home';
  var busy = false, lastMove = 0, built = false, gate = null, el = {}, world = null, worldLoading = null;
  var stage = 'loader'; // loader, waiting, build, world
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var CREAM = '#efe7dc', BRONZE = '#9a6a3e', BLACK = '#050608';
  var SERIF = '"Cormorant Garamond",Georgia,serif', SANS = '"Hanken Grotesk",Helvetica,Arial,sans-serif';
  var FORMS = [
    { name: 'Residential', tag: 'The Arch' },
    { name: 'Commercial', tag: 'The Column' },
    { name: 'Hospitality', tag: 'The Vessel' },
    { name: 'Styling', tag: 'The Stones' },
  ];
  var GREY = 'rgba(239,231,220,.5)', DIM = 'rgba(239,231,220,.3)';

  var CSS =
    '#mp-gate{position:fixed;inset:0;z-index:2147480000;overflow:hidden;background:' + BLACK + ';color:' + CREAM + ';font-family:' + SANS + ';-webkit-font-smoothing:antialiased;touch-action:none;user-select:none;-webkit-user-select:none}' +
    '#mp-gate *{box-sizing:border-box}#mp-gate.is-gone{visibility:hidden;pointer-events:none}' +
    '#mp-gate button{appearance:none;border:0;background:none;color:inherit;font:inherit;letter-spacing:inherit;text-transform:inherit;padding:0;cursor:pointer}' +
    '.mpw{position:absolute;inset:0}.mpw__canvas{display:block;width:100%!important;height:100%!important}' +
    '#mp-gate .mpk{font:500 11px/1.5 ' + SANS + ';letter-spacing:.09em;text-transform:uppercase}' +
    // the loader and the waiting room
    '.mpl{position:absolute;inset:0;z-index:4}' +
    '.mpl__bg{position:absolute;inset:0;overflow:hidden;background:radial-gradient(120% 85% at 50% 42%,#141a26 0%,#0a0d13 55%,#050608 100%)}' +
    '.mpl__bg::before,.mpl__bg::after{content:"";position:absolute;width:70vmax;height:70vmax;border-radius:50%;filter:blur(60px);opacity:.55}' +
    '.mpl__bg::before{left:-18vmax;top:-22vmax;background:radial-gradient(closest-side,rgba(92,112,150,.32),rgba(92,112,150,0));animation:mplDriftA 22s ease-in-out infinite alternate}' +
    '.mpl__bg::after{right:-22vmax;bottom:-30vmax;background:radial-gradient(closest-side,rgba(154,106,62,.2),rgba(154,106,62,0));animation:mplDriftB 26s ease-in-out infinite alternate}' +
    '@keyframes mplDriftA{to{transform:translate(12vmax,8vmax) scale(1.12)}}@keyframes mplDriftB{to{transform:translate(-10vmax,-9vmax) scale(1.1)}}' +
    '.mpl__grain{position:absolute;inset:-50%;opacity:.07;pointer-events:none;background-image:url("data:image/svg+xml;utf8,<svg xmlns=%27http://www.w3.org/2000/svg%27 width=%27160%27 height=%27160%27><filter id=%27n%27><feTurbulence type=%27fractalNoise%27 baseFrequency=%27.9%27 numOctaves=%272%27 stitchTiles=%27stitch%27/></filter><rect width=%27100%25%27 height=%27100%25%27 filter=%27url(%23n)%27/></svg>");animation:mplGrain 1.2s steps(6) infinite}' +
    '@keyframes mplGrain{0%{transform:translate(0,0)}20%{transform:translate(-3%,2%)}40%{transform:translate(2%,-3%)}60%{transform:translate(-2%,-1%)}80%{transform:translate(3%,3%)}100%{transform:translate(0,0)}}' +
    '.mpl__halo{position:absolute;left:50%;top:44%;width:min(46vw,520px);height:min(46vw,520px);transform:translate(-50%,-50%);border-radius:50%;pointer-events:none;' +
    'background:radial-gradient(closest-side,rgba(205,214,232,.09),rgba(205,214,232,0));animation:mplHalo 5s ease-in-out infinite}' +
    '@keyframes mplHalo{50%{opacity:.6;transform:translate(-50%,-50%) scale(1.08)}}' +
    '.mpl__ln,.mpl__sq,.mpl__side,.mpl__menu,.mpl__beam{display:none!important}' +
    '.mpl__ln{position:absolute;background:rgba(239,231,220,.09)}' +
    '.mpl__ln--v{top:0;bottom:0;width:1px}.mpl__ln--h{left:0;right:0;height:1px}' +
    '.mpl__sq{position:absolute;width:5px;height:5px;margin:-2px 0 0 -2px;background:rgba(239,231,220,.8)}' +
    '.mpl__mid{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;gap:22px}' +
    '#mp-gate{--hold:0}' +
    '.mpl__beam{position:absolute;left:50%;top:0;height:calc(50% - 30px);width:min(52vw,620px);transform:translateX(-50%);pointer-events:none;opacity:0}' +
    '.mpl__cone{position:absolute;inset:0;background:radial-gradient(ellipse 13% 105% at 50% 0%,rgba(214,222,240,calc(.07 + var(--hold) * .12)),rgba(214,222,240,0) 72%),' +
    'radial-gradient(ellipse 34% 55% at 50% 100%,rgba(214,222,240,calc(.06 + var(--hold) * .12)),rgba(214,222,240,0) 70%);' +
    '-webkit-mask:linear-gradient(to bottom,transparent,#000 30%);mask:linear-gradient(to bottom,transparent,#000 30%)}' +
    '.mpl__core{position:absolute;left:50%;top:0;bottom:0;width:1px;margin-left:-.5px;overflow:hidden;' +
    'background:linear-gradient(to bottom,rgba(232,236,245,0),rgba(232,236,245,calc(.35 + var(--hold) * .5)))}' +
    '.mpl__core::after{content:"";position:absolute;left:0;width:1px;height:22%;top:-22%;background:linear-gradient(to bottom,rgba(255,255,255,0),#fff);' +
    'animation:mplPulse 2.6s cubic-bezier(.55,0,.45,1) infinite}' +
    '@keyframes mplPulse{to{top:100%}}' +
    '.mpl__touch{position:absolute;left:50%;bottom:-26px;width:220px;height:70px;margin-left:-110px;border-radius:50%;' +
    'background:radial-gradient(closest-side,rgba(225,232,246,calc(.16 + var(--hold) * .3)),rgba(225,232,246,0));animation:mplBreath 3.2s ease-in-out infinite}' +
    '@keyframes mplBreath{50%{transform:scale(1.12);opacity:.75}}' +
    '.mpl__cube{display:block;width:104px;height:124px;animation:mplFloat 6s ease-in-out infinite}' +
    '@keyframes mplFloat{0%,100%{transform:translateY(-4px)}50%{transform:translateY(5px)}}' +
    '.mpl__welcome{display:flex;flex-direction:column;align-items:center;text-align:center;opacity:0;pointer-events:none}' +
    '.mpl__welcome h1{margin:0;display:flex;flex-direction:column;align-items:center;font-weight:400}' +
    '.mpw__k{display:block;font:400 clamp(11px,1vw,14px)/1 ' + SANS + ';letter-spacing:.02em;text-transform:uppercase;color:rgba(239,231,220,.85);margin-bottom:.9rem}' +
    '.mpw__i{display:block;font:italic 300 clamp(44px,5.4vw,82px)/.95 ' + SERIF + ';letter-spacing:-.01em;color:' + CREAM + '}' +
    '.mpw__s{display:block;font:400 clamp(40px,5vw,76px)/1 ' + SANS + ';letter-spacing:-.035em;color:' + CREAM + ';margin-top:.05em}' +
    '.mpl__welcome p{margin:1.1rem 0 0;max-width:min(30em,82vw);font:400 14px/1.6 ' + SANS + ';color:rgba(239,231,220,.62)}' +
    // the reveal mask: a noisy diagonal edge slides across each line (see reveal())
    '.mpw__r{-webkit-mask-size:300% 100%;mask-size:300% 100%;-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat;-webkit-mask-position:100% 0;mask-position:100% 0}' +
    '.mpl__slot{position:relative;width:200px;height:21px;display:grid;place-items:center}' +
    '.mpl__bar{display:flex;width:150px;height:1px;background:rgba(239,231,220,.14)}' +
    '.mpl__fill{display:block;height:100%;width:0;background:' + BRONZE + '}' +
    '.mpl__tail{display:none}' +
    '#mp-gate .mpl__hold{position:absolute;left:50%;top:0;transform:translateX(-50%);white-space:nowrap;font:400 13px/1.5 ' + SANS + ';letter-spacing:.05em;text-transform:uppercase;opacity:0;color:rgba(232,229,224,.88)}' +
    '.mpl__hold i{font-style:normal;animation:mplBlink 1s steps(1) infinite}' +
    '@keyframes mplBlink{50%{opacity:0}}' +
    '.mpl__pct{position:absolute;left:32px;bottom:26px;font:400 clamp(40px,6.5vh,64px)/1 ' + SANS + ';letter-spacing:-.04em;opacity:.72;font-variant-numeric:tabular-nums;color:rgba(232,236,239,.92);transform:scaleX(.8);transform-origin:0 100%}' +
    '.mpl__side{position:absolute;left:16px;top:50%;transform:translateY(-50%);display:flex;flex-direction:column;gap:9px}' +
    '.mpl__side i{display:block;width:18px;height:18px;opacity:0;transition:opacity .4s ease;background-image:radial-gradient(' + CREAM + ' 1px,transparent 1.4px);background-size:6px 6px}' +
    '.mpl__side i:nth-child(3n+2){background-size:4px 4px;opacity:0}.mpl__side i:nth-child(3n){-webkit-mask:linear-gradient(90deg,#000 50%,transparent 0);mask:linear-gradient(90deg,#000 50%,transparent 0)}' +
    '.mpl__side i.on{opacity:.55}' +
    '.mpl__menu{position:absolute;right:16px;top:16px;display:flex;flex-direction:column;align-items:center;gap:13px}' +
    '.mpl__menu i{display:block;width:26px;height:26px;background-image:radial-gradient(' + CREAM + ' 1.6px,transparent 2px);background-size:13px 13px;background-position:0 0}' +
    '.mpl__menu i+i{background-image:radial-gradient(' + CREAM + ' .9px,transparent 1.2px);background-size:4.3px 4.3px;opacity:.8}' +
    '.mpl__sess{writing-mode:vertical-rl;font:300 13px/1 ' + SANS + ';letter-spacing:.12em;text-transform:uppercase;color:rgba(239,231,220,.6);margin-top:14px}' +
    // the interface after entry
    '.mph{position:absolute;inset:0;z-index:5;pointer-events:none;opacity:0}' +
    '.mph a,.mph button,.mph [data-go]{pointer-events:auto}' +
    '.mph__nav{display:none!important}' +
    '.mph__col{display:flex;flex-direction:column;align-items:flex-start}' +
    '.mph__col>span{color:' + DIM + ';margin-bottom:12px}' +
    '#mp-gate .mph__col button{color:' + GREY + ';transition:color .3s ease;padding:1px 0;text-align:left}#mp-gate .mph__col button:hover,#mp-gate .mph__col button.on{color:' + CREAM + '}' +
    '#mp-gate .mph__col button.on::before{content:"";display:inline-block;width:6px;height:6px;margin:0 8px 1px 0;background:' + BRONZE + '}' +
    '.mph__cap{position:absolute;left:67%;top:32px;color:' + GREY + ';max-width:13em}' +
    '#mp-gate .mph__touch{position:absolute;right:32px;top:32px}' +
    '.pb{position:relative;display:inline-flex;align-items:center;height:36px;padding:0 18px;border-radius:999px;text-decoration:none;font:400 14.4px/1 ' + SANS + ';letter-spacing:0;text-transform:none;cursor:pointer;transition:background .45s cubic-bezier(.16,1,.3,1),color .45s cubic-bezier(.16,1,.3,1),border-color .45s ease}' +
    '#mp-gate .pb{border:1px solid rgba(239,231,220,.55)!important;color:' + CREAM + '!important;background:transparent;padding:0 18px!important;font:400 14.4px/1 ' + SANS + ';letter-spacing:0;text-transform:none}' +
    '#mp-gate .pb--fill{background:' + CREAM + ';color:#212121!important;border-color:' + CREAM + '!important}' +
    '.pb__in{position:relative;display:block;overflow:hidden;height:1.25em}' +
    '.pb__row{display:flex;align-items:flex-end;gap:7px;height:1.25em;line-height:1.25em;transition:transform .55s cubic-bezier(.16,1,.3,1)}' +
    '.pb__row+.pb__row{position:absolute;left:0;top:0;transform:translateY(110%)}' +
    '.pb__row svg{width:9px;height:9px;margin-bottom:.32em;fill:currentColor;stroke:currentColor}' +
    '#mp-gate .pb:hover .pb__row,#mp-gate.is-over .pb--over .pb__row{transform:translateY(-110%)}' +
    '#mp-gate .pb:hover .pb__row+.pb__row,#mp-gate.is-over .pb--over .pb__row+.pb__row{transform:translateY(0)}' +
    '#mp-gate .pb:not(.pb--fill):hover{background:' + CREAM + ';color:#212121!important;border-color:' + CREAM + '!important}' +
    '#mp-gate .pb--fill:hover,#mp-gate.is-over .pb--fill.pb--over{background:transparent;color:' + CREAM + '!important;border-color:rgba(239,231,220,.55)!important}' +
    '.hv{position:relative;display:inline-block}.hv__t{display:inline-block;white-space:nowrap}' +
    '.hv__sw{position:absolute;inset:0;background:' + CREAM + ';transform:scaleX(0);transform-origin:0 50%;pointer-events:none}' +
    '.hv__cur{display:inline-block;width:.55em;height:1em;margin-left:1px;vertical-align:-2px;background:' + CREAM + '}' +
    '.mph__line{position:absolute;inset:0;width:100%;height:100%;overflow:visible}' +
    '.mph__line path{fill:none;stroke:rgba(239,231,220,.75);stroke-width:1}' +
    '.mph__label{position:absolute;left:72%;top:23%}' +
    '.mph__tags{display:flex;gap:6px;color:rgba(239,231,220,.7)}' +
    '.mph__tags span{border:1px solid rgba(239,231,220,.28);padding:1px 7px}' +
    '.mph__title{margin:6px 0 10px;font:300 clamp(40px,4vw,60px)/1 ' + SERIF + ';letter-spacing:.02em;text-transform:uppercase;white-space:nowrap}' +
    '#mp-gate .mph__view{margin-top:4px}' +
    '#mp-gate.is-over .mpw{cursor:pointer}' +
    '#mp-gate .mph__next{position:absolute;left:66%;top:50%;transform:translateY(-50%);width:83px;height:40px;color:' + GREY + ';font-size:14px;letter-spacing:-.1em}' +
    '#mp-gate .mph__next:hover{color:' + CREAM + '}' +
    '.mph__marks{position:absolute;left:32px;top:50%;transform:translateY(-50%);display:flex;flex-direction:column;gap:10px}' +
    '.mph__marks i{display:block;width:1px;height:8px;background:' + DIM + ';transition:height .5s cubic-bezier(.16,1,.3,1),background .5s ease}' +
    '.mph__marks i.on{height:26px;background:' + CREAM + '}' +
    '.mph__foot{position:absolute;right:32px;bottom:26px;display:flex;gap:64px;color:' + GREY + '}' +
    '.mph__foot b{font-weight:500;color:' + DIM + ';margin-left:10px}' +
    '.mph__mob{display:none}' +
    '#mp-gate .mph__snd{position:absolute;left:32px;bottom:26px;display:flex;align-items:center;gap:8px;color:' + GREY + ';transition:color .3s ease}' +
    '#mp-gate .mph__snd:hover{color:' + CREAM + '}' +
    '.mph__snd i{display:flex;align-items:flex-end;gap:2px;height:10px}.mph__snd i b{display:block;width:2px;background:currentColor;animation:mphEq 1s ease-in-out infinite}' +
    '.mph__snd i b:nth-child(2){animation-delay:-.4s}.mph__snd i b:nth-child(3){animation-delay:-.7s}' +
    '.mph__snd.off i b{animation:none;height:2px!important}' +
    '@keyframes mphEq{0%,100%{height:3px}50%{height:10px}}' +
    '@media (max-width:767px){#mp-gate .mph__snd{left:auto;right:20px;top:64px;bottom:auto}}' +
    '.mpw__white{position:absolute;inset:0;z-index:7;background:#fffaf2;opacity:0;pointer-events:none}' +
    '.mpw__black{position:absolute;inset:0;z-index:7;background:' + BLACK + ';opacity:0;pointer-events:none}' +
    '@media (max-width:767px){' +
    '.mpl__pct{font-size:30px;left:16px;bottom:12px}.mpl__cube{width:150px;height:178px}.mpl__side{display:none}.mpl__sess{display:none}' +
    '.mph__nav{left:20px;top:22px}.mph__nav .mph__col+.mph__col,.mph__cap,.mph__next,.mph__marks,.mph__foot,.mph__line,.mph__label{display:none}' +
    '#mp-gate .mph__touch{right:20px;top:20px}' +
    '.mph__mob{display:block;position:absolute;left:20px;right:20px;bottom:22px}' +
    '.mph__mob .mph__title{font-size:min(46px,11.5vw);margin:0 0 10px}' +
    '.mph__row{display:grid;grid-template-columns:40px 1fr 40px;gap:8px;margin-top:22px}' +
    '#mp-gate .mph__row button{height:40px;border:1px solid rgba(239,231,220,.3)!important;color:' + CREAM + '}' +
    '#mp-gate .mph__row .pb{height:40px;justify-content:center}' +
    '.mph__segs{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:16px}' +
    '.mph__segs i{height:2px;background:rgba(239,231,220,.2);transition:background .4s ease}.mph__segs i.on{background:' + CREAM + '}}';

  function build() {
    if (built) return;
    built = true;
    var st = document.createElement('style');
    st.textContent = CSS;
    document.head.appendChild(st);
    gate = document.createElement('div');
    gate.id = 'mp-gate';
    gate.setAttribute('role', 'region');
    gate.setAttribute('aria-label', 'Welcome to M Prime Interiors');
    var side = '';
    for (var s = 0; s < 9; s++) side += '<i></i>';
    var pill = function (t) {
      var row = '<span class="pb__row">' + t + '<svg aria-hidden="true"><use href="/assets/images/svgsprite.svg#arrow"></use></svg></span>';
      return '<span class="pb__in">' + row + row.replace('pb__row', 'pb__row') + '</span>';
    };
    var hv = function (t) { return '<span class="hv"><span class="hv__t">' + t + '</span><i class="hv__sw"></i></span>'; };
    var index = FORMS.map(function (f, i) { return '<button type="button" class="mpk" data-form="' + i + '">' + hv(f.name) + '</button>'; }).join('');
    gate.innerHTML =
      '<div class="mpw"></div>' +
      '<div class="mpl">' +
      '<div class="mpl__bg"><i class="mpl__grain"></i><i class="mpl__halo"></i></div>' +
      '<i class="mpl__ln mpl__ln--v" data-l="x0"></i><i class="mpl__ln mpl__ln--v" data-l="x1"></i>' +
      '<i class="mpl__ln mpl__ln--h" data-l="y0"></i><i class="mpl__ln mpl__ln--h" data-l="y1"></i>' +
      '<i class="mpl__sq"></i><i class="mpl__sq"></i><i class="mpl__sq"></i><i class="mpl__sq"></i>' +
      '<div class="mpl__side" aria-hidden="true">' + side + '</div>' +
      '<div class="mpl__menu" aria-hidden="true"><i></i><i></i><span class="mpl__sess">M Prime Interiors</span></div>' +
      '<div class="mpl__beam" aria-hidden="true"><i class="mpl__cone"></i><i class="mpl__core"></i><i class="mpl__touch"></i></div>' +
      '<div class="mpl__mid"><canvas class="mpl__cube" width="208" height="248" aria-hidden="true"></canvas>' +
      '<div class="mpl__welcome"><h1><span class="mpw__k mpw__r">Welcome to</span><span class="mpw__i mpw__r">M&nbsp;Prime</span><span class="mpw__s mpw__r">interiors</span></h1><p class="mpw__r">Calm, crafted interiors for homes, workspaces and hospitality.</p></div>' +
      '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="mpLiquid" x="-10%" y="-30%" width="120%" height="160%"><feTurbulence type="fractalNoise" baseFrequency="0.011 0.045" numOctaves="2" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="0" xChannelSelector="R" yChannelSelector="G"/></filter></svg>' +
      '<div class="mpl__slot"><div class="mpl__bar"><i class="mpl__fill"></i><i class="mpl__tail"></i></div>' +
      '<p class="mpl__hold mpk" role="button" tabindex="0">Hold to enter M Prime<i>_</i></p></div></div>' +
      '<div class="mpl__pct" aria-live="polite">0%</div>' +
      '</div>' +
      '<div class="mph" aria-hidden="true">' +
      '<svg class="mph__line" aria-hidden="true"><path d=""/></svg>' +
      '<div class="mph__nav">' +
      '<div class="mph__col mpk"><span>[ Menu ]</span><button type="button" class="mpk on" data-go="home">' + hv('Home') + ' ,</button><button type="button" class="mpk" data-go="projects">' + hv('Projects') + '</button></div>' +
      '<div class="mph__col mpk"><span>[ Our work ]</span>' + index + '</div>' +
      '</div>' +
      '<p class="mph__cap mpk">Interiors for homes,<br>work and hospitality</p>' +
      '<a class="mph__touch pb" href="/contact/">' + pill('Get in touch') + '</a>' +
      '<div class="mph__label"><div class="mph__tags mpk"><span data-t="tag"></span><span data-t="num"></span></div>' +
      '<div class="mph__title" data-t="title"></div><button type="button" class="mph__view pb pb--fill pb--over" data-go="projects">' + pill('View projects') + '</button></div>' +
      '<button type="button" class="mph__next" aria-label="Next">&gt;&gt;</button>' +
      '<div class="mph__marks"><i></i><i></i><i></i><i></i></div>' +
      '<button type="button" class="mph__snd mpk" data-snd><i><b></b><b></b><b></b></i><span>Sound on</span></button>' +
      '<div class="mph__foot mpk"><span data-t="xy">X 0.500 &middot; Y 0.500</span><span><span data-t="clock">00:00:00</span><b>Local time</b></span></div>' +
      '<div class="mph__mob"><div class="mph__title" data-t="title"></div><div class="mph__tags mpk"><span data-t="tag"></span><span data-t="num"></span></div>' +
      '<div class="mph__row mpk"><button type="button" data-step="-1" aria-label="Previous">&lt;</button><button type="button" class="pb pb--fill" data-go="projects">' + pill('View projects') + '</button><button type="button" data-step="1" aria-label="Next">&gt;</button></div>' +
      '<div class="mph__segs"><i></i><i></i><i></i><i></i></div></div>' +
      '</div>' +
      '<div class="mpw__white"></div><div class="mpw__black"></div>';
    (document.body || root).appendChild(gate);
    el.world = gate.querySelector('.mpw');
    el.loader = gate.querySelector('.mpl');
    el.bg = gate.querySelector('.mpl__bg');
    el.lines = [].slice.call(gate.querySelectorAll('.mpl__ln'));
    el.squares = [].slice.call(gate.querySelectorAll('.mpl__sq'));
    el.side = [].slice.call(gate.querySelectorAll('.mpl__side i'));
    el.cube = gate.querySelector('.mpl__cube');
    el.beam = gate.querySelector('.mpl__beam');
    el.bar = gate.querySelector('.mpl__bar');
    el.fill = gate.querySelector('.mpl__fill');
    el.hold = gate.querySelector('.mpl__hold');
    el.welcome = gate.querySelector('.mpl__welcome');
    el.pct = gate.querySelector('.mpl__pct');
    el.ui = gate.querySelector('.mph');
    el.path = gate.querySelector('.mph__line path');
    el.label = gate.querySelector('.mph__label');
    el.marks = [].slice.call(gate.querySelectorAll('.mph__marks i'));
    el.segs = [].slice.call(gate.querySelectorAll('.mph__segs i'));
    el.index = [].slice.call(gate.querySelectorAll('[data-form]'));
    el.titles = [].slice.call(gate.querySelectorAll('[data-t="title"]'));
    el.tags = [].slice.call(gate.querySelectorAll('[data-t="tag"]'));
    el.nums = [].slice.call(gate.querySelectorAll('[data-t="num"]'));
    el.xy = gate.querySelector('[data-t="xy"]');
    el.clock = gate.querySelector('[data-t="clock"]');
    el.white = gate.querySelector('.mpw__white');
    el.black = gate.querySelector('.mpw__black');
    gate.addEventListener('click', function (e) {
      var t = e.target.closest && e.target.closest('[data-go],[data-form],[data-step],.mph__next');
      var snd = e.target.closest && e.target.closest('[data-snd]');
      if (snd) { var isOn = music.toggle(); snd.classList.toggle('off', !isOn); snd.querySelector('span').textContent = isOn ? 'Sound on' : 'Sound off'; return; }
      if (!t && stage === 'world' && gate.classList.contains('is-over') && e.target.closest('.mpw')) return goProjects();
      if (!t) return;
      if (t.getAttribute('data-go') === 'projects') goProjects();
      else if (t.getAttribute('data-go') === 'home') enter(true);
      else if (t.hasAttribute('data-form')) goForm(+t.getAttribute('data-form'));
      else if (t.hasAttribute('data-step')) stepForm(+t.getAttribute('data-step'));
      else stepForm(1);
    });
    layoutGrid(0);
  }

  // ---- the grid: 3 x 3 while loading, a hairline frame round the edge once loaded ----
  function layoutGrid(k) {
    var w = window.innerWidth, h = window.innerHeight, mob = w < 768;
    var inset = 16;
    var x0 = lerp(w * (mob ? 0.29 : 0.26), inset, k), x1 = lerp(w * (mob ? 0.71 : 0.74), w - inset, k);
    var y0 = lerp(h * (mob ? 0.35 : 0.335), inset, k), y1 = lerp(h * (mob ? 0.65 : 0.665), h - inset, k);
    var L = el.lines;
    L[0].style.left = x0 + 'px'; L[1].style.left = x1 + 'px'; L[2].style.top = y0 + 'px'; L[3].style.top = y1 + 'px';
    [[x0, y0], [x1, y0], [x0, y1], [x1, y1]].forEach(function (p, i) { el.squares[i].style.left = p[0] + 'px'; el.squares[i].style.top = p[1] + 'px'; });
    // once open, the lines become the frame: they stop at the corners
    L.forEach(function (l, i) {
      if (i < 2) { l.style.top = (y0 * k) + 'px'; l.style.bottom = ((h - y1) * k) + 'px'; }
      else { l.style.left = (x0 * k) + 'px'; l.style.right = ((w - x1) * k) + 'px'; }
    });
  }
  function lerp(a, b, k) { return a + (b - a) * k; }
  var gridK = 0;
  window.addEventListener('resize', function () { if (built) layoutGrid(gridK); });

  // ---- the dotted cube: turning slowly; holding fills it with points from the bottom up ----
  var cubeFill = 0, cubeOn = true;
  // ---- the M Prime monogram in points: a solid "M" with depth, turning slowly; holding fills it from the bottom up ----
  var CUBE = (function () {
    var pts = [];
    // the four strokes of the M (x, y in -1..1): two legs and the V between them
    var strokes = [[-0.95, -1, -0.95, 1], [-0.95, 1, 0, -0.18], [0, -0.18, 0.95, 1], [0.95, 1, 0.95, -1]];
    var D = 0.24, Wd = 0.14, STEP = 0.105;
    strokes.forEach(function (s, si) {
      var dx = s[2] - s[0], dy = s[3] - s[1], L = Math.sqrt(dx * dx + dy * dy), nx = -dy / L, ny = dx / L;
      var n = Math.ceil(L / STEP);
      for (var i = 0; i <= n; i++) {
        if ((si === 1 || si === 2) && (i === 0 || i === n)) continue; // the joints are already there
        var px = s[0] + dx * i / n, py = s[1] + dy * i / n;
        [-Wd, 0, Wd].forEach(function (o, oi) {
          [-D, 0, D].forEach(function (z, zi) {
            var edge = oi !== 1 && zi !== 1;   // the four long edges of each stroke
            var face = zi === 2;                // the front face
            pts.push({ p: [px + nx * o, py + ny * o, z], e: edge, f: face, k: si + ',' + i + ',' + oi + ',' + zi });
          });
        });
      }
    });
    return pts;
  })();
  var EDGE = CUBE.filter(function (q) { return q.e; });
  function drawCube(t) {
    if (!cubeOn) return;
    var c = el.cube, x = c.getContext('2d'), W = c.width, H = c.height;
    x.clearRect(0, 0, W, H);
    // a three quarter view that sways gently, so the depth reads
    var ry = -0.12 + Math.sin(t * 0.32) * 0.5, rx = 0.16 + Math.sin(t * 0.23) * 0.07, cy = Math.cos(ry), sy = Math.sin(ry), cx = Math.cos(rx), sx = Math.sin(rx);
    var S = Math.min(W, H) * 0.42;
    var sp = EDGE[Math.floor(t * 12) % EDGE.length];
    var fill = cubeFill * cubeFill * (3 - 2 * cubeFill);
    var list = CUBE.map(function (q) {
      var p = q.p, X = p[0] * cy + p[2] * sy, Z = -p[0] * sy + p[2] * cy, Y = p[1];
      var Y2 = Y * cx - Z * sx, Z2 = Y * sx + Z * cx;
      return { q: q, x: W / 2 + X * S, y: H / 2 - Y2 * S, z: Z2 };
    }).sort(function (u, v) { return u.z - v.z; });
    list.forEach(function (o) {
      var q = o.q, front = o.z > 0.02;
      var lit = fill > 0 && (q.p[1] + 1) / 2 <= fill * 1.04;
      var a = q.e ? (front ? 0.8 : 0.36) : (q.f ? 0.3 : 0.12);
      // the sheen: a soft band of light sweeping across the letter
      var band = Math.exp(-Math.pow(((q.p[0] - q.p[1] * 0.6) - (((t * 0.45) % 3.2) * 2 - 3.2)) * 1.6, 2));
      a = Math.min(1, a * (0.8 + 0.2 * Math.sin(t * 1.4 + q.p[0] * 2 + q.p[1] * 3)) + band * 0.55);
      var s = 2.4;
      if (lit) { a = front ? 1 : 0.6; s = front ? 3.2 : 2.5; }
      if (q === sp) { a = 1; s = 3.2; }
      x.fillStyle = 'rgba(236,238,242,' + a + ')';
      x.fillRect(o.x - s / 2, o.y - s / 2, s, s);
    });
  }

  // ---- the world (three.js), loaded as a module ----
  function loadWorld() {
    if (worldLoading) return worldLoading;
    worldLoading = import('/assets/scripts/welcome-world.js').then(function (m) {
      world = m.createWorld(el.world);
      window.__mpIntro = world; // for checks from the console
      return world;
    }).catch(function (e) { console.warn('[welcome] world not built:', e); return null; });
    return worldLoading;
  }

  // ---- the home scene: ready, and its headline reveal ----
  function engineReady() { return !!window.__mpReady; }
  function homeReveal() {
    var S = window.store, H = S && S.HomeContact;
    if (!H || !H.homeTextMesh) return;
    var u = H.homeTextMesh.material.uniforms;
    if (!u || !u.uProgress) return;
    gsap.killTweensOf([u.uProgress, u.uOpacity]);
    u.uProgress.value = 0;
    if (u.uOpacity) gsap.fromTo(u.uOpacity, { value: 0 }, { value: 1, duration: 1.4, ease: 'power2.out' });
    gsap.to(u.uProgress, { value: 1, duration: 4.5, ease: 'power4.out' });
    try { H.textFluidSim.tweenMousePos({ x: 0, y: 1 }, { x: 1, y: 0 }, 4.5, 'power4.out'); } catch (e) {}
  }
  function syncRouter() {
    var Hw = window.store && window.store.Highway;
    try { if (Hw && Hw.Helpers) Hw.location = Hw.Helpers.getLocation(window.location.href); } catch (e) {}
  }
  function setState(s) {
    state = s;
    root.classList.toggle('mp-welcome', s === 'welcome');
    if (s === 'home') root.style.backgroundColor = '';
    document.title = s === 'welcome' ? 'Welcome | M Prime Interiors' : 'M Prime Interiors | Interior Design Studio';
  }

  // ---- the home scene behind the gate renders one frame in four while the gate covers it ----
  var covering = false;
  (function lighten() {
    var S = window.store;
    if (!S || !S.Gl || !S.Gl.onRaf || !S.RAFCollection || !S.RAFCollection.callbacks) return void setTimeout(lighten, 120);
    var orig = S.Gl.onRaf, n = 0, hooked = false;
    var wrapped = function (e) { if (covering && (++n % 4) !== 0) return; orig(e); };
    S.RAFCollection.callbacks.forEach(function (c) { if (c.cb === orig) { c.cb = wrapped; hooked = true; } });
    if (!hooked) setTimeout(lighten, 250);
  })();

  // ---- 1. the loader ----
  var MIN_LOAD = 3.2;
  function loader() {
    build();
    covering = true;
    stage = 'loader';
    music.prefetch();
    gate.classList.remove('is-gone');
    var t0 = performance.now(), shown = 0, worldOk = false, done = false, lastPct = -1;
    worldFailed = false;
    // never trap a visitor: if the 3D intro has not loaded after 30 s, go on as if it had failed
    setTimeout(function () { if (!worldOk) { console.warn('[welcome] intro took too long; going on to the site'); worldFailed = true; worldOk = true; } }, 30000);
    loadWorld().then(function (w) {
      if (!w) { worldFailed = true; worldOk = true; return; }
      (w.ready || Promise.resolve()).then(function () { worldOk = true; }, function (e) { console.warn('[welcome] courtyard not loaded:', e); worldFailed = true; worldOk = true; });
    });
    gsap.fromTo(el.lines, { opacity: 0 }, { opacity: 1, duration: 1.2, ease: 'power2.out', stagger: 0.08 });
    gsap.fromTo(el.squares, { opacity: 0, scale: 0 }, { opacity: 1, scale: 1, duration: 0.6, ease: 'back.out(2)', stagger: 0.06, delay: 0.3 });
    (function tick() {
      if (done) return;
      var t = (performance.now() - t0) / 1000;
      var real = world && world.loaded ? world.loaded : 0;
      var want = Math.min(t / MIN_LOAD, worldOk ? 1 : Math.max(0.35 * Math.min(1, t / 1.2), 0.99 * real));
      // it moves in jumps, as the files arrive
      if (want - shown > 0.012 || want >= 1) shown += (want - shown) * (Math.random() < 0.18 ? 0.6 : 0.05);
      if (want >= 1 && shown > 0.992) shown = 1;
      var pct = Math.floor(shown * 100);
      if (pct !== lastPct) {
        lastPct = pct; el.pct.textContent = pct + '%';
        el.fill.style.width = pct + '%';
        el.side.forEach(function (s, i) { s.classList.toggle('on', pct >= (i + 1) * 10); });
      }
      drawCube(t);
      if (shown >= 1) { done = true; setTimeout(worldFailed ? skipToSite : opened, worldFailed ? 300 : 1100); return; }
      requestAnimationFrame(tick);
    })();
  }

  // ---- if the 3D intro could not load: straight on to the home page (or load it, if the engine is not there) ----
  var worldFailed = false;
  function skipToSite() {
    busy = false;
    var tries = 0;
    (function wait() {
      if (engineReady()) return enter(true);
      if (++tries > 60) { try { sessionStorage.setItem('mp-welcomed', '1'); } catch (e) {} return location.assign('/'); }
      setTimeout(wait, 250);
    })();
  }

  // ---- the home headline's reveal, in the page: a soft, blotchy edge wipes from the top left to the bottom right
  // (a noise mask slid across each line), while the letters ripple like liquid and settle
  var revealMask = null;
  function makeRevealMask() {
    if (revealMask) return revealMask;
    var W = 900, H = 160, c = document.createElement('canvas'); c.width = W; c.height = H;
    var x = c.getContext('2d'), img = x.createImageData(W, H), d = img.data;
    var grid = [], GX = 46, GY = 9;
    for (var i = 0; i <= GX * GY + GX + 2; i++) grid.push(Math.random());
    function vn(u, v) { var i0 = Math.floor(u), j0 = Math.floor(v), fu = u - i0, fv = v - j0; fu = fu * fu * (3 - 2 * fu); fv = fv * fv * (3 - 2 * fv);
      var a = grid[j0 * (GX + 1) + i0], b = grid[j0 * (GX + 1) + i0 + 1], cc = grid[(j0 + 1) * (GX + 1) + i0], dd = grid[(j0 + 1) * (GX + 1) + i0 + 1];
      return a + (b - a) * fu + (cc - a) * fv * (1 - fu) + (dd - b) * fu * fv; }
    for (var py = 0; py < H; py++) for (var px = 0; px < W; px++) {
      // left third shows, right third hides; the middle third is the edge: diagonal, broken up by noise
      var u = px / W * 3 - 1, v = py / H;
      var e = u - 0.5 + (v - 0.5) * 0.35 + (vn(px / W * (GX - 1), v * (GY - 1)) - 0.5) * 0.55;
      var al = 1 - Math.min(1, Math.max(0, (e + 0.06) / 0.12));
      var k = (py * W + px) * 4; d[k] = d[k + 1] = d[k + 2] = 255; d[k + 3] = Math.round(al * 255);
    }
    x.putImageData(img, 0, 0);
    revealMask = 'url(' + c.toDataURL() + ')';
    return revealMask;
  }
  function revealWelcome() {
    var m = makeRevealMask();
    var lines = [].slice.call(el.welcome.querySelectorAll('.mpw__r'));
    var disp = gate.querySelector('#mpLiquid feDisplacementMap');
    gsap.set(el.welcome, { opacity: 1, y: 0 });
    lines.forEach(function (n, i) {
      n.style.webkitMaskImage = n.style.maskImage = m;
      n.style.filter = 'url(#mpLiquid)';
      var o = { p: 100 };
      gsap.fromTo(o, { p: 100 }, { p: 0, duration: 2.6, ease: 'power3.out', delay: 0.12 * i, onUpdate: function () {
        n.style.webkitMaskPosition = n.style.maskPosition = o.p + '% 0';
      }, onComplete: function () { n.style.webkitMaskImage = n.style.maskImage = 'none'; n.style.filter = 'none'; } });
    });
    var s = { v: 38 };
    gsap.to(s, { v: 0, duration: 3, ease: 'power3.out', onUpdate: function () { if (disp) disp.setAttribute('scale', s.v.toFixed(1)); } });
  }

  // ---- 2. the waiting room: the frame opens, the floor appears, hold to enter ----
  function opened() {
    stage = 'waiting';
    if (world) world.start();
    var o = { k: 0 };
    gsap.to(o, { k: 1, duration: 1.5, ease: 'expo.inOut', onUpdate: function () { gridK = o.k; layoutGrid(o.k); } });
    gsap.to(el.lines, { opacity: 0.55, duration: 1.5 });
    gsap.to(el.bg, { opacity: 0, duration: 1.8, ease: 'power2.inOut', delay: 0.2 });
    gsap.to([el.pct, el.bar], { opacity: 0, duration: 0.5 });
    gsap.to(el.side, { opacity: 0, duration: 0.6, stagger: 0.03 });
    setTimeout(function () {
      var label = el.hold.firstChild;
      var text = 'Hold to enter M Prime'.toUpperCase();
      label.textContent = '';
      revealWelcome();
      gsap.set(el.hold, { opacity: 1 });
      gsap.to(el.beam, { opacity: 1, duration: 1.6, ease: 'power2.out' });
      scramble(label, text, 900);
      busy = false;
    }, 900);
    (function loop() {
      if (stage !== 'waiting' && stage !== 'build') return;
      drawCube(performance.now() / 1000);
      requestAnimationFrame(loop);
    })();
    holdLoop();
  }
  var holding = false, holdT = performance.now(), releasedAt = 0, pressedAt = 0;
  function holdLoop() {
    var now = performance.now(), dt = Math.min(0.6, (now - holdT) / 1000); holdT = now;
    if (stage === 'waiting') {
      if (holding) cubeFill = Math.min(1, cubeFill + Math.min(dt, (now - pressedAt) / 1000) / 1.1);
      else if (now - releasedAt > 160) cubeFill = Math.max(0, cubeFill - dt / 1.3);
      if (world && world.preview) world.preview(cubeFill);
      gate.style.setProperty('--hold', cubeFill.toFixed(3));
      if (cubeFill >= 1) startBuild();
    }
    if (stage === 'waiting') requestAnimationFrame(holdLoop);
  }
  function startBuild() {
    if (stage === 'waiting' && world) music.enter();
    if (stage !== 'waiting' || !world) return;
    stage = 'build';
    holding = false;
    gate.setAttribute('data-stage', 'build');
    gsap.to(el.hold, { opacity: 0, duration: 0.5, delay: 1.1 });
    gsap.to(el.welcome, { opacity: 0, y: -10, duration: 0.8, delay: 0.9, ease: 'power2.in' });
    gsap.to(el.beam, { opacity: 0, duration: 1.2, delay: 0.3 });
    gsap.to(el.cube, { opacity: 0, duration: 0.7, delay: 1.5, onComplete: function () { cubeOn = false; } });
    gsap.to(el.lines.concat(el.squares), { opacity: 0, duration: 1.4, delay: 0.4 });
    gsap.to('.mpl__menu', { opacity: 0, duration: 1, delay: 0.4 });
    var entered = false;
    try { world.enter().then(function () { entered = true; showInterface(); }, function (e) { console.warn('[welcome] intro failed:', e); skipToSite(); }); } catch (e) { console.warn('[welcome] intro failed:', e); return skipToSite(); }
    // the build takes about 8 s; if it has not finished in 35, something went wrong: go on to the site
    setTimeout(function () { if (!entered && state === 'welcome') { console.warn('[welcome] intro stalled; going on to the site'); skipToSite(); } }, 35000);
  }
  function isUi(e) { return e.target && e.target.closest && e.target.closest('a,button,[data-go],[data-form],[data-step]'); }
  window.addEventListener('pointerdown', function (e) {
    if (state === 'welcome' && stage === 'waiting' && !isUi(e)) { music.unlock(); if (!holding) pressedAt = performance.now(); holding = true; cubeFill = Math.min(0.95, cubeFill + 0.025); }
  }, true);
  window.addEventListener('pointerup', function () { if (holding) releasedAt = performance.now(); holding = false; }, true);
  window.addEventListener('pointercancel', function () { holding = false; }, true);
  window.addEventListener('blur', function () { holding = false; });

  // ---- 3. the interface ----
  var formAt = 0;
  function showInterface() {
    stage = 'world';
    el.loader.style.visibility = 'hidden';
    el.ui.setAttribute('aria-hidden', 'false');
    setForm(world ? world.index : 0, true);
    gsap.to(el.ui, { opacity: 1, duration: 1.2, ease: 'power2.out' });
    var len = 600;
    el.path.style.strokeDasharray = len; el.path.style.strokeDashoffset = len;
    gsap.to(el.path.style, { strokeDashoffset: 0, duration: 1.4, ease: 'expo.out', delay: 0.3 });
    gsap.fromTo(gate.querySelectorAll('.mph__nav .mph__col > *, .mph__cap, .mph__touch, .mph__foot > *'), { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.8, ease: 'expo.out', stagger: 0.035, delay: 0.1 });
    busy = false;
  }
  var GLYPHS = '#%&/\\<>_=+*▪▫01[]';
  function scramble(node, text, dur) {
    if (node.__sc) cancelAnimationFrame(node.__sc);
    var t0 = performance.now(), from = node.textContent || '';
    var len = Math.max(text.length, from.length);
    (function run() {
      var k = Math.min(1, (performance.now() - t0) / dur), out = '';
      for (var i = 0; i < len; i++) {
        var settle = (i / len) * 0.6 + 0.4;
        if (k >= settle) out += text[i] || '';
        else if (k > (i / len) * 0.3) out += text[i] === ' ' ? ' ' : GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
        else out += from[i] || '';
      }
      node.textContent = out;
      if (k < 1) node.__sc = requestAnimationFrame(run); else node.textContent = text;
    })();
  }
  function setForm(i, instant) {
    formAt = i;
    var f = FORMS[i], num = '0' + (i + 1) + ' / 04';
    el.titles.forEach(function (n) { if (instant) n.textContent = f.name; else scramble(n, f.name, 560); });
    el.tags.forEach(function (n) { if (instant) n.textContent = f.tag; else scramble(n, f.tag, 420); });
    el.nums.forEach(function (n) { if (instant) n.textContent = num; else scramble(n, num, 420); });
    el.index.forEach(function (b, k) { b.classList.toggle('on', k === i); });
    el.marks.forEach(function (m, k) { m.classList.toggle('on', k === i); });
    el.segs.forEach(function (m, k) { m.classList.toggle('on', k === i); });
  }
  var lockUntil = 0;
  function stepForm(d) {
    if (stage !== 'world' || state !== 'welcome' || busy || !world) return;
    var now = performance.now();
    if (now < lockUntil) return;
    if (d > 0 && formAt === FORMS.length - 1) return goProjects();
    if (d < 0 && formAt === 0) return;
    lockUntil = now + 1100;
    if (world.step(d)) setForm(world.index);
  }
  function goForm(i) {
    if (stage !== 'world' || i === formAt) return;
    var d = i > formAt ? 1 : -1, steps = Math.abs(i - formAt);
    // one morph straight to the chosen form
    if (world && world.step) { world.index = (i - d + 4) % 4; lockUntil = 0; world.step(d); setForm(world.index); lockUntil = performance.now() + 1100; }
    void steps;
  }

  // hover on the menu and the index: a light block wipes across the word while it decodes underneath
  function wipe(btn) {
    var sw = btn.querySelector('.hv__sw'), t = btn.querySelector('.hv__t');
    if (!sw || !t || btn.__wiping) return;
    btn.__wiping = true;
    var text = t.getAttribute('data-text') || t.textContent;
    t.setAttribute('data-text', text);
    gsap.killTweensOf(sw);
    gsap.timeline({ onComplete: function () { btn.__wiping = false; } })
      .set(sw, { transformOrigin: '0% 50%', scaleX: 0 })
      .to(sw, { scaleX: 1, duration: 0.2, ease: 'power2.inOut' })
      .add(function () { decode(t, text, 520); }, '+=0.08')
      .set(sw, { transformOrigin: '100% 50%' })
      .to(sw, { scaleX: 0, duration: 0.3, ease: 'power2.inOut' });
  }
  function decode(node, text, dur) {
    if (node.__dc) cancelAnimationFrame(node.__dc);
    var t0 = performance.now();
    (function run() {
      var k = Math.min(1, (performance.now() - t0) / dur), n = Math.floor(k * text.length), out = text.slice(0, n);
      for (var i = n; i < text.length; i++) out += text[i] === ' ' ? ' ' : GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
      node.textContent = '';
      node.appendChild(document.createTextNode(k < 1 ? out.slice(0, Math.max(n + 2, 1)) : text));
      if (k < 1) { var c = document.createElement('i'); c.className = 'hv__cur'; node.appendChild(c); node.__dc = requestAnimationFrame(run); }
    })();
  }
  document.addEventListener('pointerover', function (e) {
    var b = e.target.closest && e.target.closest('#mp-gate .mph__col button');
    if (b && !(e.relatedTarget && b.contains(e.relatedTarget))) wipe(b);
  });

  // the leader line, the cursor's position and the clock, every frame
  (function hud() {
    requestAnimationFrame(hud);
    if (stage !== 'world' || !world || state !== 'welcome') return;
    if (window.innerWidth >= 768 && world.anchor) {
      var a = world.anchor(), r = el.label.getBoundingClientRect();
      var ly = r.top + r.height * 0.58, lx = r.left - 14;
      var bx = Math.min(lx - 30, a.x + Math.max(30, (ly - a.y) * -0.8 + 40));
      el.path.setAttribute('d', 'M' + a.x.toFixed(1) + ' ' + a.y.toFixed(1) + ' L' + bx.toFixed(1) + ' ' + ly.toFixed(1) + ' L' + lx.toFixed(1) + ' ' + ly.toFixed(1));
    }
    gate.classList.toggle('is-over', !!world.overForm);
    var p = world.pointer || { x: 0.5, y: 0.5 };
    el.xy.textContent = 'X ' + p.x.toFixed(3) + ' · Y ' + p.y.toFixed(3);
    var d = new Date(), z = function (n) { return (n < 10 ? '0' : '') + n; };
    el.clock.textContent = z(d.getHours()) + ':' + z(d.getMinutes()) + ':' + z(d.getSeconds());
  })();

  // scrolling, swiping and the keys step through the forms
  var acc = 0, accAt = 0;
  window.addEventListener('wheel', function (e) {
    if (state === 'welcome') {
      e.stopImmediatePropagation();
      var now = performance.now();
      if (now - accAt > 300) acc = 0;
      accAt = now; acc += e.deltaY;
      if (Math.abs(acc) > 60) { stepForm(acc > 0 ? 1 : -1); acc = 0; }
      return;
    }
    homeWheel(e);
  }, { capture: true, passive: true });
  var ty = null;
  window.addEventListener('touchstart', function (e) { ty = e.touches[0].clientY; }, { passive: true });
  window.addEventListener('touchend', function (e) {
    if (state !== 'welcome' || ty === null) return;
    var dy = ty - e.changedTouches[0].clientY; ty = null;
    if (Math.abs(dy) > 50) stepForm(dy > 0 ? 1 : -1);
  }, { passive: true });
  window.addEventListener('keydown', function (e) {
    if (state !== 'welcome') return;
    if (stage === 'waiting' && (e.key === 'Enter' || e.key === ' ')) { music.unlock(); holding = true; e.preventDefault(); return; }
    if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === 'ArrowRight') stepForm(1);
    if (e.key === 'ArrowUp' || e.key === 'PageUp' || e.key === 'ArrowLeft') stepForm(-1);
  });
  window.addEventListener('keyup', function (e) { if (e.key === 'Enter' || e.key === ' ') holding = false; });

  // ---- music ----
  var music = (function () {
    var SEG = { static: [48.8, 5.295], loop: [68.2, 12.8] };
    var ctx = null, master = null, buf = null, raw = null, decoding = null, on = true, playing = [];
    var fetched = null;
    function prefetch() { if (!fetched) fetched = fetch('/assets/audio/audio.webm').then(function (r) { return r.arrayBuffer(); }).then(function (a) { raw = a; }).catch(function () {}); return fetched; }
    function ensure() {
      if (ctx) return true;
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC(); master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
      return true;
    }
    function ready() {
      if (decoding) return decoding;
      decoding = prefetch().then(function () {
        if (!raw || !ensure()) return null;
        return new Promise(function (res) { ctx.decodeAudioData(raw.slice(0), res, function () { res(null); }); });
      }).then(function (b) { buf = b; return b; });
      return decoding;
    }
    // called on the visitor's first press, so the browser lets sound start
    function unlock() { if (ensure() && ctx.state === 'suspended') ctx.resume(); ready(); }
    function voice(name, at, loop, vol) {
      var s = ctx.createBufferSource(), v = ctx.createGain(), seg = SEG[name];
      s.buffer = buf; v.gain.value = vol; s.connect(v); v.connect(master);
      if (loop) { s.loop = true; s.loopStart = seg[0]; s.loopEnd = seg[0] + seg[1]; s.start(at, seg[0]); }
      else s.start(at, seg[0], seg[1]);
      playing.push(s);
      return v;
    }
    function level(to, sec) {
      if (!ctx) return;
      var t = ctx.currentTime;
      master.gain.cancelScheduledValues(t); master.gain.setValueAtTime(master.gain.value, t); master.gain.linearRampToValueAtTime(to, t + sec);
    }
    function stopAll() { playing.forEach(function (s) { try { s.stop(); } catch (e) {} }); playing = []; }
    // the M Prime World theme, looping, rising in
    function theme(at, fadeIn) {
      var b = voice('loop', at, true, 0);
      b.gain.setValueAtTime(0, at); b.gain.linearRampToValueAtTime(0.85, at + fadeIn);
    }
    return {
      unlock: unlock,
      prefetch: prefetch,
      // the entry, exactly as the World page enters: its static sweep at once, then its theme rising in from 1 s over 3 s
      enter: function () {
        unlock();
        ready().then(function () {
          if (!buf) return;
          stopAll();
          var t = ctx.currentTime + 0.05;
          level(on ? 0.9 : 0, 0.5);
          voice('static', t, false, 1);
          theme(t + 1, 3);
        });
      },
      // coming back from home: the backing track again
      again: function () {
        if (!ctx || !buf) return;
        stopAll(); level(on ? 0.9 : 0, 1.2); theme(ctx.currentTime + 0.05, 2.2);
      },
      fadeOut: function (sec) { level(0, sec || 1.5); setTimeout(stopAll, (sec || 1.5) * 1000 + 150); },
      toggle: function () { on = !on; level(on ? 0.9 : 0, 0.4); return on; },
      isOn: function () { return on; },
    };
  })();

  // ---- 4. on to the Projects page ----
  function goProjects() {
    if (busy) return;
    busy = true;
    try { sessionStorage.setItem('mp-welcomed', '1'); if (!sessionStorage.getItem('mp-entered')) sessionStorage.setItem('mp-entered', '2'); } catch (e) {}
    var Hw = window.store && window.store.Highway;
    music.fadeOut(1.4);
    var hard = function () { gsap.to(el.black, { opacity: 1, duration: 0.6, ease: 'power2.in', onComplete: function () { location.assign('/projects/'); } }); };
    gsap.to(el.ui, { opacity: 0, duration: 0.45 });
    if (!engineReady() || !Hw || !Hw.redirect || !Hw.on) return hard();
    // the engine sees the visitor on the home page, so it uses its in-place home-to-projects transition (no loader)
    history.replaceState({ mpRoom: 'home' }, '', '/');
    syncRouter();
    setState('home');
    covering = false;
    var done = false;
    var finish = function () {
      if (done) return;
      done = true;
      try { Hw.off('NAVIGATE_END', finish); } catch (e) {}
      gsap.to(gate, { opacity: 0, duration: 1.3, ease: 'power2.inOut', delay: 0.35, onComplete: function () {
        gate.classList.add('is-gone'); gsap.set(gate, { opacity: 1 }); gsap.set(el.ui, { opacity: 1 });
        if (world) world.stop(); busy = false; lastMove = performance.now();
      } });
    };
    Hw.on('NAVIGATE_END', finish);
    var ok = false;
    try { ok = Hw.redirect(location.origin + '/projects/') !== false; } catch (e) { ok = false; }
    if (!ok) { try { Hw.off('NAVIGATE_END', finish); } catch (e) {} return hard(); }
    setTimeout(function () { if (!done) { if (location.pathname.indexOf('/projects') === 0) finish(); else hard(); } }, 8000);
  }

  // ---- 5. into home, and back ----
  function enter(push) {
    if (state !== 'welcome' || busy || !engineReady()) return;
    busy = true;
    music.fadeOut(1.8);
    if (push) history.pushState({ mpRoom: 'home' }, '', '/');
    syncRouter();
    setState('home');
    covering = false;
    try { sessionStorage.setItem('mp-welcomed', '1'); } catch (e) {}
    var tl = gsap.timeline({ onComplete: function () { gate.classList.add('is-gone'); if (world) world.stop(); busy = false; lastMove = performance.now(); runPending(); } });
    tl.to(el.white, { opacity: 1, duration: 0.7, ease: 'power2.in' }, 0)
      .to(el.ui, { opacity: 0, duration: 0.5 }, 0)
      .add(homeReveal, 1.1)
      .to(gate, { opacity: 0, duration: 1.4, ease: 'power2.inOut' }, 1.0);
  }
  function back(push) {
    if (state !== 'home' || busy) return;
    busy = true;
    lastMove = performance.now();
    build();
    if (push) history.pushState({ mpRoom: 'welcome' }, '', '/welcome/');
    syncRouter();
    setState('welcome');
    covering = true;
    gate.classList.remove('is-gone');
    var go = function () {
      music.again();
      el.loader.style.visibility = 'hidden';
      cubeOn = false;
      if (world) { (world.ready || Promise.resolve()).then(function () { world.finish(); world.start(); }); }
      stage = 'world';
      gsap.set(el.white, { opacity: 1 });
      gsap.set(el.ui, { opacity: 1 });
      el.path.style.strokeDashoffset = 0;
      setForm(world ? world.index : 0, true);
      gsap.fromTo(gate, { opacity: 0 }, { opacity: 1, duration: 0.8, ease: 'power2.out' });
      gsap.to(el.white, { opacity: 0, duration: 1.4, ease: 'power2.out', delay: 0.4, onComplete: function () { busy = false; runPending(); } });
    };
    if (world) go(); else loadWorld().then(go);
  }

  var pending = null;
  function runPending() {
    var p = pending; pending = null;
    if (p === 'welcome' && state === 'home') back(false);
    else if (p === 'home' && state === 'welcome' && engineReady()) enter(false);
  }
  window.addEventListener('popstate', function (e) {
    var path = location.pathname;
    var Hw = window.store && window.store.Highway;
    var here = Hw && Hw.location ? Hw.location.pathname : null;
    if (busy && (isWelcomePath(path) || path === '/')) { e.stopImmediatePropagation(); pending = isWelcomePath(path) ? 'welcome' : 'home'; return; }
    if (isWelcomePath(path)) {
      e.stopImmediatePropagation();
      if (state === 'home' && (here === '/' || here === null)) back(false);
      else if (state !== 'welcome') location.reload();
    } else if (path === '/' && state === 'welcome') {
      e.stopImmediatePropagation();
      if (engineReady()) enter(false); else location.reload();
    }
  }, true);

  // on the home hero: scrolling up (or swiping down) returns to the intro
  function settledHome() {
    if (busy || performance.now() - lastMove < 1600 || location.pathname !== '/') return false;
    var H = window.store && window.store.HomeContact;
    if (H && H.tweenParams && H.tweenParams.cameraPathProgress !== 1) return false;
    return !/has-open-mobile-menu|is-menu-open|menu-open/.test(root.className + ' ' + document.body.className);
  }
  var hacc = 0, haccAt = 0;
  function homeWheel(e) {
    var now = performance.now();
    if (now - haccAt > 450) hacc = 0;
    haccAt = now; hacc += e.deltaY;
    if (hacc < -140) { hacc = 0; if (settledHome() && world) back(true); }
  }
  var hy = null;
  window.addEventListener('touchstart', function (e) { hy = e.touches[0].clientY; }, { passive: true });
  window.addEventListener('touchend', function (e) {
    if (hy === null || state !== 'home') return;
    var dy = hy - e.changedTouches[0].clientY; hy = null;
    if (dy < -70 && settledHome() && world) back(true);
  }, { passive: true });

  // ---- start ----
  setState(state);
  if (state === 'welcome') {
    busy = true;
    build();
    var start = function () { if (!start.done) { start.done = true; loader(); } };
    if (document.fonts && document.fonts.load) {
      Promise.all([document.fonts.load('300 100px "Cormorant Garamond"'), document.fonts.load('500 11px "Hanken Grotesk"')]).then(start, start);
      setTimeout(start, 900);
    } else start();
  }
  void reduce;
})();
