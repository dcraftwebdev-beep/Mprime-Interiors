// Idempotent string patches for the minified engine (public/assets/scripts/theme.js).
//   node scripts/patch-engine.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const file = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public', 'assets', 'scripts', 'theme.js');
let s = fs.readFileSync(file, 'utf8');

const PATCHES = [
  // hero copy drawn in WebGL
  ['text:"A BRAND, DIGITAL & MOTION STUDIO"', 'text:"DESIGNED IN 3D FIRST"'],
  ['text:"Creating the"', 'text:"Walk through it"'],
  ['text:"unexpected"', 'text:"before we build it"'],
  // smooth scroll: the glide used a fixed 5% per frame, so it crawled whenever frames dropped.
  // Time-based version covers the same distance per second at any frame rate.
  [
    'updateScrollPos(){this.allowControl&&(this.tweenParams.smoothScrollPos+=.05*(this.scrollPos-this.tweenParams.smoothScrollPos))}',
    'updateScrollPos(){if(this.allowControl){const n=performance.now(),d=this._scrollTs?Math.min((n-this._scrollTs)/16.667,6):1;this._scrollTs=n;this.tweenParams.smoothScrollPos+=(1-Math.pow(.92,d))*(this.scrollPos-this.tweenParams.smoothScrollPos)}else this._scrollTs=0}',
  ],
  // a video removed mid-play (leaving a page) rejects play() with AbortError; that is expected, so do not log it
  ['t[e].play().catch((e=>{console.error(e)', 't[e].play().catch((e=>{"AbortError"!==e.name&&console.error(e)'],
  // render resolution: the screen's own up to 2x, as the engine shipped. (An earlier cap at 1.5x, below, left the
  // WebGL titles soft on 2x screens.)
  ['this.renderer.setPixelRatio(o.window.dpr<=2?o.window.dpr:2)', 'this.renderer.setPixelRatio(Math.min(o.window.dpr,2))'],
  ['this.renderer.setPixelRatio(Math.min(o.window.dpr,1.5))', 'this.renderer.setPixelRatio(Math.min(o.window.dpr,2))'],
  // a slow frame check (often just the busy first seconds of a page load) stepped 2x down to 1.5x, then 1.5x down to
  // 1x for good, so the WebGL titles were drawn below the screen's pixels and stretched: blurred. Keep the first
  // step for slow machines, never the drop to 1x on a hi-dpi screen
  ['1.5!==this.renderer.getPixelRatio()||o.isTouch||(', '1.5!==this.renderer.getPixelRatio()||o.isTouch||o.window.dpr>1||('],
  // Highway parses URLs with a regex, so a RELATIVE url gets origin:null and redirect() falls back to a hard
  // page load (full loader + robot + Enter). Make every redirect target absolute so the real transition runs.
  [
    'redirect(e,t=!1,i="script"){if(this.trigger=i,this.running||e===this.location.href)return!1;',
    'redirect(e,t=!1,i="script"){if(e=new URL(e,window.location.href).href,this.trigger=i,this.running||e===this.location.href)return!1;',
  ],
  // no loader screen (pink panel + robot) when opening a project from Home / Contact (homeToProject)
  [
    'class zo extends h.Z.Transition{in({from:e,to:t,trigger:i,done:s}){o.AssetLoader.loaded.then((()=>{o.PageLoader.hide().then((()=>{s()}))}))}out({from:e,trigger:t,done:i}){o.Highway.cached=o.Highway.cache.has(o.Highway.location.href),o.PageLoader.show().then((()=>{o.Audio.isPlaying("audio.backing")&&o.Audio.filterTo({key:"audio.backing",duration:1800,type:"lowpass",from:{frequency:14e3},to:{frequency:160}}),e.parentNode.removeChild(e),i()}))}}',
    'class zo extends h.Z.Transition{in({from:e,to:t,trigger:i,done:s}){o.AssetLoader.loaded.then((()=>{s()}))}out({from:e,trigger:t,done:i}){o.Highway.cached=o.Highway.cache.has(o.Highway.location.href),o.Audio.isPlaying("audio.backing")&&o.Audio.filterTo({key:"audio.backing",duration:1800,type:"lowpass",from:{frequency:14e3},to:{frequency:160}}),e.parentNode.removeChild(e),i()}}',
  ],
  // same for the default transition (e.g. World to a project)
  [
    'class Ao extends h.Z.Transition{in({from:e,to:t,trigger:i,done:s}){o.AssetLoader.loaded.then((()=>{o.PageLoader.hide().then((()=>{s()}))}))}out({from:e,trigger:t,done:i}){o.Highway.cached=o.Highway.cache.has(o.Highway.location.href),o.PageLoader.show().then((()=>{e.parentNode.removeChild(e),i()}))}}',
    'class Ao extends h.Z.Transition{in({from:e,to:t,trigger:i,done:s}){o.AssetLoader.loaded.then((()=>{s()}))}out({from:e,trigger:t,done:i}){o.Highway.cached=o.Highway.cache.has(o.Highway.location.href),e.parentNode.removeChild(e),i()}}',
  ],
  // /process/ and /process/<step>/ reuse the Projects list and project page transitions
  [
    'this.addContextualRoute("/contact/","/projects/.+","homeToProject"),',
    'this.addContextualRoute("/contact/","/projects/.+","homeToProject"),this.addContextualRoute("/process/","/process/.+","toProject"),this.addContextualRoute("/process/.+","/process/","toProjectMenu"),this.addContextualRoute("/process/.+","/process/.+","projectToProject"),',
  ],
  // tell the page curtain (public/assets/scripts/curtain.js) when the loader is gone and the page can be shown
  [
    '.call((()=>{this.hiddenResolve()}),null,.3),this.hiddenPromise}',
    '.call((()=>{this.hiddenResolve(),window.__mpReady=1,window.dispatchEvent(new Event("mp:ready"))}),null,.3),this.hiddenPromise}',
  ],
  // the robot (components/LoaderRobot.tsx) leaves quickly like the eyes it replaces, instead of zooming over the page
  [
    'hide(e=0){return this.removeEvents(),this.hidden=!0,l.ZP.timeline({delay:e,defaults:{ease:"expo.inOut"}}).to(this.eyes.el,',
    'hide(e=0){return this.removeEvents(),this.hidden=!0,l.ZP.timeline({delay:e,defaults:{ease:"expo.inOut"}}).to(".loader-robot",{autoAlpha:0,duration:.35,ease:"power2.out"},0).to(this.eyes.el,',
  ],
  // one card list for Projects and Process: build every card, show only the group of the current URL
  [
    'buildProjects(){this.projects=new s.ZAu,this.projectsHeight=0;for(let e=0;e<window.projects.length;e++){const t=new s.ZAu;t.name=window.projects[e].project.title,',
    'buildProjects(){this.projects=new s.ZAu,this.projectsHeight=0;const G=window.mpGroupOf();window.__mpGroup=G;for(let e=0;e<window.projects.length;e++){const t=new s.ZAu;t.visible=window.projects[e].project.group===G,t.name=window.projects[e].project.title,',
  ],
  [
    'categorizeItems(){window.projects.forEach((e=>{const t=e.project.project_grid_category;',
    'categorizeItems(){const G=window.mpGroupOf();window.projects.forEach((e=>{if(e.project.group!==G)return;const t=e.project.project_grid_category;',
  ],
  [
    '&&this.items.experiment.push(e.project.title))}))}updateButtonNumbers(){',
    '&&this.items.experiment.push(e.project.title))})),window.mpApplyGroup(G,this,n)}updateButtonNumbers(){',
  ],
  // moving between the two lists, and from a step or project back to the other list
  [
    'this.addContextualRoute("/process/","/process/.+","toProject"),',
    'this.addContextualRoute("/process/","/process/.+","toProject"),this.addContextualRoute("/process/.+","/projects/","toProjectMenu"),this.addContextualRoute("/projects/.+","/process/","toProjectMenu"),',
  ],
  // entering a list page from the other list (or from a project of the other group): switch the cards and filters first
  [
    'o.AssetLoader.loaded.then((()=>{o.ProjectMenu.build(o.Highway.firstLoad),',
    'o.AssetLoader.loaded.then((()=>{if(window.mpListSwap(o.ProjectFilters,o.ProjectMenu,o.Highway))return;window.mpEnterList(o.ProjectFilters,o.ProjectMenu),o.ProjectMenu.build(o.Highway.firstLoad),',
  ],
  // earlier build of the line above (mpEnterList only)
  [
    'o.AssetLoader.loaded.then((()=>{window.mpEnterList(o.ProjectFilters,o.ProjectMenu),o.ProjectMenu.build(o.Highway.firstLoad),',
    'o.AssetLoader.loaded.then((()=>{if(window.mpListSwap(o.ProjectFilters,o.ProjectMenu,o.Highway))return;window.mpEnterList(o.ProjectFilters,o.ProjectMenu),o.ProjectMenu.build(o.Highway.firstLoad),',
  ],
  // Projects <-> Process: keep the 3D card list alive and let the cards swap with the engine's own filter animation
  [
    'onLeaveCompleted(){super.onLeaveCompleted(),this.isTransitioningToProject||o.ProjectMenu.destroy()}}function bo(',
    'onLeaveCompleted(){super.onLeaveCompleted(),this.isTransitioningToProject||window.mpNextIsList()||o.ProjectMenu.destroy()}}function bo(',
  ],
  // camera drift: one NaN frame time (first frame, or a resumed background tab) poisoned the noise forever and the
  // whole 3D scene vanished until reload. Only feed it sane frame times.
  [
    'this.brownianMotion.update(.5*o.clockDelta)',
    'this.brownianMotion.update(.5*(o.clockDelta>0&&o.clockDelta<1?o.clockDelta:0))',
  ],
  // end of a project: it used to need about two screens of unbroken wheel scrolling and rewound to zero after a
  // 75ms pause. Now a short push past the end (30%) carries on by itself, smoothly, to the next project, and a
  // pause only rewinds after a full second.
  [
    'bo(this,"onScroll",(e=>{if(this.transitioning)return;if(o.ASScroll.currentPos<o.ASScroll.maxScroll-10)return void(this.params.scrollPos=this.params.dragPos=this.params.transitionProgress=0);this.setTransitionTimeout(),this.params.scrollPos+=e.deltaY;const t=2*o.window.h;this.params.transitionProgress=(this.params.scrollPos-0)/(t-0)}))',
    'bo(this,"onScroll",(e=>{if(this.transitioning||this._autoGo)return;if(o.ASScroll.currentPos<o.ASScroll.maxScroll-10)return void(this.params.scrollPos=this.params.dragPos=this.params.transitionProgress=0);this.params.scrollPos+=e.deltaY;const t=.9*o.window.h;this.params.transitionProgress=Math.max(0,this.params.scrollPos/t);this.params.transitionProgress>.3?(clearTimeout(this.transitionTimeout),this._autoGo=!0,v.ZP.killTweensOf(this.params,"scrollPos,dragPos,transitionProgress"),v.ZP.to(this.params,{transitionProgress:1,duration:1.6,ease:"power2.inOut"})):this.setTransitionTimeout()}))',
  ],
  [
    'bo(this,"onDrag",(({oy:e,py:t,y:i})=>{if(this.transitioning)return;',
    'bo(this,"onDrag",(({oy:e,py:t,y:i})=>{if(this.transitioning||this._autoGo)return;',
  ],
  ['this.params.dragPos+=t-i;this.params.transitionProgress=(this.params.dragPos-0)/400}))', 'this.params.dragPos+=t-i;this.params.transitionProgress=Math.max(0,this.params.dragPos/260);this.params.transitionProgress>.3&&(clearTimeout(this.transitionTimeout),this._autoGo=!0,v.ZP.killTweensOf(this.params,"scrollPos,dragPos,transitionProgress"),v.ZP.to(this.params,{transitionProgress:1,duration:1.6,ease:"power2.inOut"}))}))'],
  ['transitionProgress:0,duration:1,ease:"power2.in"})}),75)}', 'transitionProgress:0,duration:1.2,ease:"power2.out"})}),1100)}'],
  // World videos: keep playing (muted, looped) instead of freezing on the first frame, and share one <video> and one
  // texture per file, so the same clip can sit on many tiles without decoding it many times over
  [
    'this.assets.itemTextures[t]=n,e.pause(),e.currentTime=0,i()}',
    'this.assets.itemTextures[t]=n,e.__mpDone&&e.__mpDone(n),e.play().catch((()=>{})),i()}',
  ],
  [
    'o.AssetLoader.add(new Promise((i=>{const s=document.createElement("video");s.crossOrigin=""',
    'o.AssetLoader.add(new Promise((i=>{const _f=window.worldData[t].file,_c=this.assets._vid||(this.assets._vid={});if(_c[_f])return void _c[_f].then((v=>{this.assets.itemTextures[t]=v,i()}));let _r;_c[_f]=new Promise((r=>{_r=r}));const s=document.createElement("video");s.__mpDone=_r,s.crossOrigin=""',
  ],
  // ...and leaving a hovered World video only mutes it again, it keeps playing
  [
    'onComplete:()=>{e.material.uniforms.u_texture.value.image.pause()}',
    'onComplete:()=>{e.material.uniforms.u_texture.value.image.muted=!0}',
  ],
  // project cards with no link do nothing when clicked
  ['this.hoveredItem&&(this.toProjectTransitionData.bgColor=this.hoveredItem.bgColor', 'this.hoveredItem&&this.hoveredItem.url&&(this.toProjectTransitionData.bgColor=this.hoveredItem.bgColor'],
  // sound filters: a sound that is not playing (autoplay blocked, or already stopped) has no bufferSource, and adding
  // a filter to it threw "Cannot read properties of null (reading 'disconnect')". Skip those sounds.
  [
    'if(s._sprite===r){const e=ho.Howler.ctx.createBiquadFilter();',
    'if(s._sprite===r){if(!s._node||!s._node.bufferSource)continue;const e=ho.Howler.ctx.createBiquadFilter();',
  ],
  // the projects page butterfly flock, reachable from home-decor.js (the home page uses the same swarm, fewer of them)
  ['.assets.textures.matcap=e}))}}function Es(e,t)', '.assets.textures.matcap=e}))}}window.__mpFlockClass=Ls;function Es(e,t)'],
  ['build(){this.count=120;const e=[];for(let t=0,i=4*this.count;t<i;t+=4){const i=Math.random()*js-As', 'build(){this.count=this.mpCount||120;const e=[];for(let t=0,i=4*this.count;t<i;t+=4){const i=Math.random()*js-As'],
  // the visitor's own choice of sound, kept apart from the site's automatic entries (curtain.js): "Enter without
  // audio" is remembered as mp-audio-off; "Enter" clears it
  ['w(this,"onEnterButtonClick",(()=>{try{sessionStorage.setItem("mp-entered","1")}catch(e){}', 'w(this,"onEnterButtonClick",(()=>{try{sessionStorage.setItem("mp-entered","1"),sessionStorage.removeItem("mp-audio-off")}catch(e){}'],
  ['w(this,"onEnterNoAudioButtonClick",(()=>{try{sessionStorage.setItem("mp-entered","2")}catch(e){}', 'w(this,"onEnterNoAudioButtonClick",(()=>{try{sessionStorage.setItem("mp-entered","2"),sessionStorage.setItem("mp-audio-off","1")}catch(e){}'],
  // World page, an opened picture: the two pointing hands (previous / next) are hidden; the page shows "Prev" and
  // "Next" buttons instead (home-decor.js), which call switchItem on the engine exposed here
  ['this.detailsScene.add(this.navHands),this.resourceTracker.track(this.navHands)}', 'this.detailsScene.add(this.navHands),this.navHands.visible=!1,window.__mpWorld=this,this.resourceTracker.track(this.navHands)}'],
  // project pages: the paragraphs' scroll reveal lifted a cover painted in the page colour, which the 3D layer's grain
  // turned into a visible box. The cover is hidden; the reveal is done on the text itself (public/assets/scripts/text-reveal.js).
  ['this.item.material.uniforms.u_bgColor.value=o.Project.backgroundColorGl,this.renderOrder=-2', 'this.item.material.uniforms.u_bgColor.value=o.Project.backgroundColorGl,this.renderOrder=-2,this.item.visible=!1'],
  // the paragraph reveal hides its cover when done; after a page change (or before the cover is built) there is none,
  // which threw "Cannot set properties of undefined (setting 'visible')"
  ['onComplete(){e[0]._webGLItem.visible=!1}', 'onComplete(){e[0]._webGLItem&&(e[0]._webGLItem.visible=!1)}'],
  // project pages, the way on to the next project: its 3D model may not have loaded yet when the transition is built,
  // which threw "Cannot read properties of undefined (reading 'material')". Use a stand-in until it is there.
  [',this.nextModel.item.children[0].material.uniforms.uTransitionProgress,', ',this.nextModel.item&&this.nextModel.item.children&&this.nextModel.item.children[0]?this.nextModel.item.children[0].material.uniforms.uTransitionProgress:{value:0},'],
  // ...and the same in the project page's exit (leaving after a project-to-project move): it threw inside the router's
  // hide step, so the router stayed "running" and the menu, the World button and every link stopped working
  [',o.Project.nextModel.item.children[0].material.uniforms.uTransitionProgress,', ',o.Project.nextModel.item&&o.Project.nextModel.item.children&&o.Project.nextModel.item.children[0]?o.Project.nextModel.item.children[0].material.uniforms.uTransitionProgress:{value:0},'],
  // World page: a click sound when a picture or video opens, and when it changes to the previous / next one
  ['showItem(){this.openTimeline&&this.openTimeline.kill(),', 'showItem(){try{o.Audio.play({key:"audio.click",isInteraction:!0})}catch(e){}this.openTimeline&&this.openTimeline.kill(),'],
  ['switchItem(e){if(!this.itemOpen)return;', 'switchItem(e){if(!this.itemOpen)return;try{o.Audio.play({key:"audio.click",isInteraction:!0})}catch(e){}'],
  // text drawn in WebGL uses the earlier welcome scroll's fonts, like the rest of the site: Geist and Cormorant Unicase
  ['url:`${o.assetsUrl}fonts/HankenGrotesk-Regular.woff`', 'url:`${o.assetsUrl}fonts/mprime/geist-latin-400-normal.woff`'],
  ['url:`${o.assetsUrl}fonts/CormorantGaramond-LightItalic.ttf`', 'url:`${o.assetsUrl}fonts/mprime/cormorant-unicase-latin-400-normal.woff`'],
];

// Process joins the same page transitions as Projects (home, contact, world and the lists)
const R = (a, b, t) => 'this.addContextualRoute("' + a + '","' + b + '","' + t + '"),';
const E2 = [
  R('/', '/process/', 'toProjectMenu'), R('/contact/', '/process/', 'toProjectMenu'), R('/world/', '/process/', 'toProjectMenu'),
  R('/process/', '/', 'toHome'), R('/process/', '/contact/', 'toContact'), R('/process/', '/world/', 'toWorld'),
  R('/process/.+', '/', 'toHome'), R('/process/.+', '/contact/', 'toContact'), R('/process/.+', '/world/', 'toWorld'),
].join('');
PATCHES.push(['this.cached=!1,this.on("NAVIGATE_IN"', E2 + 'this.cached=!1,this.on("NAVIGATE_IN"']);

// Step Inside: the 3D room's entrance (the engine's home view) lives at /step-inside/ (pages/step-inside.tsx); the
// site's home page (/) is its own Next page now (components/home/HomePage.tsx). Every route to or from the engine's
// home, and its "is this the home view" checks, use /step-inside/ instead of /, so Contact and Step Inside glide
// between each other in the same room.
const HOME = '/step-inside/';
const atHome = (x) => x
  .split('addContextualRoute("/",').join('addContextualRoute("' + HOME + '",')
  .split(',"/","toHome")').join(',"' + HOME + '","toHome")');
// (applied before the other patches, so the routes they add or look for are already in their /step-inside/ form)
s = atHome(s)
  .split('"/"===o.Highway.location.pathname').join('"' + HOME + '"===o.Highway.location.pathname')
  .split('pathname.match(/^\\/$/)').join('pathname.match(/^' + HOME.replace(/\//g, '\\/') + '$/)')
  // the words the room shows: the studio's promise, that every space is walked through in 3D before it is built
  .split('"AN INTERIOR DESIGN STUDIO"').join('"DESIGNED IN 3D FIRST"')
  .split('"Crafting calm"').join('"Walk through it"')
  .split('?"Interiors":"interiors"').join('?"Interiors":"before we build it"')
  // the rooms' painted colour textures load only on the pages that show the room (other 3D pages get a light stand-in);
  // that was Contact alone, so opening the room at its own address showed the stand-in: blue walls, a black painting
  .split('const __mpRooms=location.pathname.indexOf("/contact")===0;').join('const __mpRooms=location.pathname.indexOf("/contact")===0||location.pathname.indexOf("' + HOME + '")===0;')
  // the serif line: Cormorant Unicase mixes capital and small letter shapes ("Walk tHROUGH It"), so the room's line
  // uses the plain Cormorant Garamond (Light), with a little less tightening. ("WORLD" keeps the unicase.)
  // set like the reference's hero (layout only, our own fonts): a slanted serif line sitting tight over a large, closely
  // spaced sans line, the two nearly touching
  .split('"Walk through it",font:o.Gl.webglFonts["Cormorant Garamond"].url').join('"Walk through it",font:o.assetsUrl+"fonts/mprime/cormorant-garamond-light-italic.woff"')
  .split('fontSize:.009,letterSpacing:-.04').join('fontSize:.009,letterSpacing:-.035')
  .split('this.line1.position.y=this.line1.fontSize/2-4e-4').join('this.line1.position.y=this.line1.fontSize*.37')
  .split('this.line2.position.y=-this.line2.fontSize/2+4e-4').join('this.line2.position.y=-this.line2.fontSize*.43')
  // the small label over them was a blur on phones: larger there, and closer to the lines below it
  .split('fontSize:.0014,letterSpacing:-.01').join('fontSize:innerWidth<600?.002:.0012,letterSpacing:-.01')
  .split('this.introText.position.y=this.introText.fontSize/2+.0082').join('this.introText.position.y=this.introText.fontSize/2+(innerWidth<600?.0047:.0066)')
  // the two big lines are longer than the old words: on phones they ran past both edges, so smaller there
  .split('fontSize:.009,letterSpacing:-.035').join('fontSize:innerWidth<600?.0048:.0072,letterSpacing:-.035')
  .split('fontSize:.009,letterSpacing:-.02').join('fontSize:innerWidth<600?.0048:.0072,letterSpacing:-.045');

// a WebGL text whose item was not built yet (a page reached while the loader was held) threw in Object.assign
PATCHES.push(['calcPixelScale(){}syncDomSize(){const e=window.getComputedStyle(this.domEl)', 'calcPixelScale(){}syncDomSize(){if(!this.item)return;const e=window.getComputedStyle(this.domEl)']);

// ABOUT_3D_VIEW: the React pages inside the 3D site (About, Our Clients, Design Your Space; components/engine/
// EngineReactPage.tsx), the real page mounted into it by components/engine/EnginePageMount.tsx on the mp:about-* events.
//  - view "about": a plain page over the 3D layer, which it hides; the 3D pages treat a move from it like a move from
//    the 404 page (each enables its own scene)
//  - toAbout: the 3D page leaves its own way (Projects: the cards rise away and the filters go; a project: it slides
//    away; the room: the camera draws back; World: its own exit) while About's film fades in over it, already playing
//    (mp:about-cover); the real page then takes over from that film. No room or blank screen in between.
//  - fromAbout: About fades, then the next page's scene comes straight in (Projects: the cards come down into place,
//    the room: the camera moves in)
const AB_VIEW = 'class AbV extends wo{onEnter(){super.onEnter(),document.body.classList.remove("dark"),l.ZP.set(o.Gl.renderer.domElement,{autoAlpha:0}),window.dispatchEvent(new CustomEvent("mp:about-enter",{detail:this.page})),o.PageLoader.hiddenPromise.then((()=>{"/"===location.pathname||o.Audio.isPlaying("audio.backing")||o.Audio.play({key:"audio.backing",fade:{from:0,to:1,duration:1}})}))}onLeave(){super.onLeave();const r=this.page&&this.page.querySelector("#mp-about-root");r&&v.ZP.to(r,{autoAlpha:0,duration:.45,ease:"power2.out"}),window.dispatchEvent(new Event("mp:about-leave"))}}';
const AB_IN = 'class AbIn extends h.Z.Transition{in({done:i}){o.AssetLoader.loaded.then((()=>i()))}out({from:e,done:i}){o.Highway.cached=o.Highway.cache.has(o.Highway.location.href);const r=e.dataset.routerView,cv=o.Gl.renderer.domElement,cover=()=>window.dispatchEvent(new Event("mp:about-cover")),fin=()=>{v.ZP.set(cv,{autoAlpha:0}),e.parentNode&&e.parentNode.removeChild(e),i()};if("world"===r){setTimeout(cover,300),o.World.out().then(fin);return}const tl=v.ZP.timeline({onComplete:fin});if("projects"===r)o.Audio.play({key:"audio.contact_swoosh"}),tl.to(o.ProjectMenu.tweenParams,{cameraYOffset:2*o.window.h,duration:1.6,ease:"expo.inOut"},0).to([".js-project-filters",".js-project-grid-cta"],{y:"-40vh",autoAlpha:0,duration:1.2,ease:"expo.inOut"},0).set([".js-project-filters",".js-project-grid-cta"],{y:0},1.6);else if("project"===r){const t=o.Project.camera.position.y,c=[o.ASScroll.containerElement,o.Project.dom&&o.Project.dom.headerClone].filter(Boolean);o.Project.transitioning=!0,o.Audio.play({key:"audio.contact_swoosh"}),tl.to(o.Project.camera.position,{y:"-="+o.window.h,duration:1.5,ease:"power4.inOut"},0).to(c,{y:"-="+.6*o.window.h,autoAlpha:0,duration:1.2,ease:"power4.inOut"},0).call((()=>{v.ZP.set(o.ASScroll.containerElement,{clearProps:"transform,opacity,visibility"}),o.Project.camera.position.y=t}),null,1.5)}else"homeContact"===r?(o.Audio.play({key:"audio.contact_swoosh"}),tl.to(o.HomeContact.options,{cameraTranslateZ:-.09,duration:1.6,ease:"power2.inOut"},0).to(e,{autoAlpha:0,duration:.6,ease:"power2.out"},0)):tl.to(e,{autoAlpha:0,duration:.5,ease:"power2.out"},0).to({},{duration:1.4},0);tl.call(cover,null,.45)}}';
const AB_OUT = 'class AbOut extends h.Z.Transition{in({to:e,done:i}){const r=e.dataset.routerView;v.ZP.fromTo(o.Gl.renderer.domElement,{autoAlpha:0},{autoAlpha:1,duration:1.2,ease:"power2.out"}),"projects"===r&&(v.ZP.fromTo(o.ProjectMenu.tweenParams,{cameraYOffset:2*o.window.h},{cameraYOffset:0,duration:2.2,ease:"power4.out"}),v.ZP.fromTo(".js-project-filters",{y:"30vh",autoAlpha:0},{y:0,autoAlpha:1,duration:1.6,ease:"power4.out",delay:.3})),"homeContact"===r&&v.ZP.fromTo(o.HomeContact.options,{cameraTranslateZ:-.09},{cameraTranslateZ:0,duration:2.4,ease:"power3.out"}),o.AssetLoader.loaded.then((()=>i()))}out({from:e,done:i}){o.Highway.cached=o.Highway.cache.has(o.Highway.location.href),o.Audio.play({key:"audio.contact_swoosh"}),v.ZP.delayedCall(.45,(()=>{e.parentNode&&e.parentNode.removeChild(e),i()}))}}';
PATCHES.push(['class Uo extends h.Z.Core{', AB_VIEW + AB_IN + AB_OUT + 'class Uo extends h.Z.Core{']);
PATCHES.push(['notFound:jo,ktxPreview:Go}', 'notFound:jo,ktxPreview:Go,about:AbV}']);
PATCHES.push(['projectToProject:Do}', 'projectToProject:Do,toAbout:AbIn,fromAbout:AbOut}']);
PATCHES.push(['"notFound"===o.Highway.From.properties.slug', '("notFound"===o.Highway.From.properties.slug||"about"===o.Highway.From.properties.slug)']);
// while About is on screen (the 3D layer hidden under it) the 3D layer stops drawing, so About's own smooth scroll has
// the frames to itself; EnginePageMount sets window.__mpPauseGl once the page is up and clears it as it leaves
PATCHES.push(['class Lt{constructor(){At(this,"onRaf",(e=>{', 'class Lt{constructor(){At(this,"onRaf",(e=>{if(window.__mpPauseGl)return;']);
// the React pages inside the 3D site (components/engine/EngineReactPage.tsx), and the moves between them and the 3D pages
// Home (pages/index.tsx, homev7 in a frame) is one of them too. It is written /? here: a route from "/" would be
// moved to /step-inside/ by atHome above (the engine's own home), and ^/?$ matches the home page all the same.
const ABP = ['/?', '/about/', '/clients/', '/design-your-space/'];
const ABR = ABP.map((ab) => ['/step-inside/', '/contact/', '/projects/', '/projects/.+', '/process/', '/process/.+', '/world/']
  .map((p) => R(p, ab, 'toAbout') + R(ab, p, 'fromAbout')).join('') +
  ABP.filter((o) => o !== ab).map((o) => R(o, ab, 'toAbout')).join('')).join('');
// (put before the engine's first route, so the Process routes' own anchor above stays as it was)
PATCHES.push(['this.addContextualRoute("/step-inside/","/contact/","toContact"),', ABR + 'this.addContextualRoute("/step-inside/","/contact/","toContact"),']);

for (const [from, raw] of PATCHES) {
  const to = atHome(raw);
  if (s.includes(to)) continue;
  if (s.includes(from)) { s = s.split(from).join(to); console.log('patched:', from.slice(0, 50)); }
  else if (!s.includes(to)) console.warn('NOT FOUND:', from.slice(0, 50));
}
fs.writeFileSync(file, s);
