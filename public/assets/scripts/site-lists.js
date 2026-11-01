/*
 * The Projects page and the Process page share one engine card list (see content/all.mjs). Each card belongs to a
 * group; the group of the current URL decides which cards, heading and filter labels are shown.
 *
 * The engine calls these hooks (patched in scripts/patch-engine.mjs):
 *   mpApplyGroup  from ProjectFilters.categorizeItems, every time the filters are (re)built
 *   mpListSwap    when a list page is entered from the other list: the 3D menu stays alive, only the cards change
 *   mpEnterList   when a list page is entered from anywhere else: pick the group before the cards are laid out
 *   mpNextIsList  so the menu is not torn down when the next page is also a list
 * Moving between Projects and Process is therefore an in-page transition, not a page load.
 */
(function () {
  var GROUPS = {
    projects: { title: 'Selected Projects', labels: ['All', 'Residential', 'Commercial', 'Hospitality', 'Styling'] },
    process: { title: 'Our Process', labels: ['All', 'Discover', 'Design', 'Build and deliver', ''] },
  };
  var EMPTY = function () { return { all: [], branding: [], digital: [], motion: [], experiment: [] }; };

  window.mpGroupOf = function (path) {
    return (path || location.pathname).indexOf('/process') === 0 ? 'process' : 'projects';
  };

  // filters: the engine's ProjectFilters instance, bus: its event emitter
  window.mpApplyGroup = function (group, filters, bus) {
    var cfg = GROUPS[group];
    document.documentElement.setAttribute('data-mp-group', group);

    var h1 = document.querySelector('.project-filters__title');
    if (h1) h1.textContent = cfg.title;
    var btns = document.querySelectorAll('.project-filters__filter__button');
    for (var i = 0; i < btns.length; i++) {
      var node = btns[i].firstChild;
      if (node && node.nodeType === 3) node.nodeValue = cfg.labels[i] + '\n';
      btns[i].classList.toggle('is-active', i === 0);
    }

    // the menu is showing the other group: swap the cards with the engine's own filter animation
    if (window.__mpGroup !== group) {
      window.__mpGroup = group;
      setTimeout(function () { bus.emit('ProjectFilters:change', filters.items.all); }, 150);
    }
  };

  window.mpNextIsList = function () {
    var p = location.pathname.replace(/\/+$/, '');
    return p === '/projects' || p === '/process';
  };

  // returns true when the page we came from was a list: the menu stays alive and only the cards change
  window.mpListSwap = function (filters, menu, hw) {
    var fromList = hw && !hw.firstLoad && hw.From && hw.From.properties && hw.From.properties.slug === 'projects';
    if (!fromList) return false;
    filters.items = EMPTY();
    filters.categorizeItems(); // swaps heading and labels, and animates the cards over
    filters.updateButtonNumbers();
    menu.scrollPos = menu.initialScrollPos;
    menu.tweenParams.smoothScrollPos = menu.initialScrollPos;
    var f = document.querySelector('.js-project-filters');
    if (f) { f.style.visibility = 'inherit'; f.style.opacity = '1'; }
    return true;
  };

  // entering a list from anywhere else (a project, home, a hard load): choose the group before layout
  window.mpEnterList = function (filters, menu) {
    var group = window.mpGroupOf();
    if (window.__mpGroup === group) return;
    window.__mpGroup = group; // so mpApplyGroup does not animate a second swap
    filters.items = EMPTY();
    filters.categorizeItems();
    filters.updateButtonNumbers();
    var names = filters.items.all.concat(filters.items.experiment);
    menu.projects.children.forEach(function (m) {
      m.visible = names.indexOf(m.name) > -1;
      if (m.visible) { m.position.z = 1000; m.children.forEach(function (c) { if (c.material && c.material.uniforms && c.material.uniforms.u_opacity) c.material.uniforms.u_opacity.value = 1; }); }
    });
    menu.positionProjects(); // cards of this group may never have been laid out
  };
})();
