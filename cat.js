// Adrakk, a ginger cat who "assists" with the site. Scripted, not an AI: she reacts to what you do, tells bad
// jokes, gives a tour, opens the games and falls asleep if you ignore her.
var Cat = (function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var SS = window.sessionStorage;
  function ss(k, v) { try { if (v === undefined) return SS.getItem(k); SS.setItem(k, v); } catch (e) { return null; } }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }

  var JOKES = [
    'Why do cats make bad game devs? They keep pushing everything off the table, including the release date.',
    'A QA tester walks into a bar. Orders 1 beer, 0 beers, 99999 beers, -1 beers, and a lizard.',
    'My code has no bugs. It just develops surprise features.',
    'I tried to fix a bug by sleeping on the keyboard. Now there are 300 new ones: gggggggggg',
    'There are 10 kinds of people: those who get binary, and those who knock your coffee off the desk.',
    'NullReferenceException: my favourite. Nothing there, and I still got blamed.',
    'Saad tunes live games without a rebuild. I tune your sleep without a warning.',
    'Unity tip: if it works, do not touch it. If it does not, blame Update().',
    'How many game devs does it take to change a light bulb? None, it is a feature of the lighting system.'
  ];
  var SECTION = {
    right:      'Real numbers! 1M+ downloads. I have 9 lives and zero downloads. Humbling.',
    games:      'Five games shipped. I played none of them. Thumbs are a design flaw.',
    genres:     'Idle games: you click, numbers go up. Basically my whole personality.',
    tools:      'Config without rebuilds? Finally, a tweak that does not need me to knock something over.',
    websites:   'He builds websites too. I built a hairball once. Different skillset.',
    arcade:     'The arcade! Press a button. Go on. I dare you. I will watch.',
    connect:    'A map of how it all fits together. Like my territory map, but with fewer scratch marks.',
    tuning:     'Sliders! Nerf the enemies. Buff Adrakk. For balance.',
    workflow:   'Saad works with AI agents. I work with naps. We both plan before we pounce.',
    experience: 'Five years of shipping live games. I have shipped a hairball. Less impressive.',
    contact:    'Hire him! If you do, I get treats. Allegedly.'
  };
  var ACH = ['Achievement unlocked! I would high-five you, but paws.', 'Ooh, shiny! Do another one.', 'Look at you go. I am only slightly jealous.', 'Nice. I would clap but, again, paws.'];
  var IDLE = ['...', 'Zzz.', 'Five more minutes.'];

  var root, bubble, menu, call, eyes, timers = {}, pets = 0, asleep = false, gone = ss('cat.gone') === '1', pending = null, touring = false;

  var SVG =
    '<svg viewBox="0 0 120 124" class="cat-svg" aria-hidden="true">' +
    '<g class="cat-tail"><path d="M88 106 C114 106 120 84 108 66" fill="none" stroke="#e88a2d" stroke-width="12" stroke-linecap="round"/><path d="M108 70 L108 66" stroke="#fff3e2" stroke-width="12" stroke-linecap="round"/></g>' +
    '<ellipse cx="60" cy="98" rx="31" ry="23" fill="#f2a24d"/>' +
    '<path d="M42 86 q4 8 0 16 M78 86 q-4 8 0 16" stroke="#d9782a" stroke-width="3.5" fill="none" stroke-linecap="round"/>' +
    '<ellipse cx="60" cy="102" rx="13" ry="16" fill="#fff3e2"/>' +
    '<ellipse cx="47" cy="118" rx="11" ry="6" fill="#fff3e2"/><ellipse cx="73" cy="118" rx="11" ry="6" fill="#fff3e2"/>' +
    '<g class="cat-head">' +
    '<path d="M33 44 L29 13 L55 30Z" fill="#f2a24d"/><path d="M87 44 L91 13 L65 30Z" fill="#f2a24d"/>' +
    '<path d="M36 37 L34 22 L48 31Z" fill="#f4a9a0"/><path d="M84 37 L86 22 L72 31Z" fill="#f4a9a0"/>' +
    '<ellipse cx="60" cy="54" rx="31" ry="27" fill="#f2a24d"/>' +
    '<path d="M60 28 v9 M52 29 l2 8 M68 29 l-2 8 M30 52 h7 M31 60 l7 -2 M90 52 h-7 M89 60 l-7 -2" stroke="#d9782a" stroke-width="3" stroke-linecap="round" fill="none"/>' +
    '<ellipse cx="60" cy="65" rx="15" ry="11" fill="#fff3e2"/>' +
    '<g class="cat-eyes"><ellipse class="eye" cx="48" cy="52" rx="5.5" ry="6.5" fill="#2a1a10"/><ellipse class="eye" cx="72" cy="52" rx="5.5" ry="6.5" fill="#2a1a10"/>' +
    '<circle cx="50" cy="49.5" r="1.8" fill="#fff"/><circle cx="74" cy="49.5" r="1.8" fill="#fff"/></g>' +
    '<path class="eye-closed" d="M42 53 q6 5 12 0 M66 53 q6 5 12 0" stroke="#2a1a10" stroke-width="2.4" fill="none" stroke-linecap="round"/>' +
    '<path class="eye-happy" d="M42 55 q6 -6 12 0 M66 55 q6 -6 12 0" stroke="#2a1a10" stroke-width="2.6" fill="none" stroke-linecap="round"/>' +
    '<path d="M56 60 h8 l-4 5z" fill="#e5707a"/>' +
    '<path d="M60 65 v3 M60 68 q-4 4 -8 1 M60 68 q4 4 8 1" stroke="#2a1a10" stroke-width="1.7" fill="none" stroke-linecap="round"/>' +
    '<path d="M36 64 h-12 M37 68 l-11 4 M84 64 h12 M83 68 l11 4" stroke="#fff3e2" stroke-width="1.4" stroke-linecap="round" opacity=".9"/>' +
    '<circle cx="40" cy="62" r="4" fill="#f4a9a0" opacity=".55"/><circle cx="80" cy="62" r="4" fill="#f4a9a0" opacity=".55"/>' +
    '</g></svg>';

  function build() {
    root = document.createElement('div'); root.className = 'cat'; root.hidden = gone;
    root.innerHTML =
      '<button type="button" class="cat-body" aria-haspopup="true" aria-expanded="false" aria-label="Adrakk, site assistant. Open her menu">' + SVG + '<span class="cat-zzz" aria-hidden="true">z z z</span></button>' +
      '<div class="cat-bubble" role="status" aria-live="polite" hidden></div>' +
      '<div class="cat-menu" hidden>' +
        '<button type="button" data-a="tour">Give me the tour</button>' +
        '<button type="button" data-a="hurry">I am in a hurry</button>' +
        '<button type="button" data-a="surf">Play Wave Rider</button>' +
        '<button type="button" data-a="puzzle">Patch the pipeline</button>' +
        '<button type="button" data-a="joke">Tell me a joke</button>' +
        '<button type="button" data-a="pet">Pet Adrakk</button>' +
        '<button type="button" data-a="hire">Hire Saad</button>' +
        '<button type="button" data-a="shoo" class="cat-shoo">Shoo, Adrakk</button>' +
      '</div>';
    document.body.appendChild(root);
    call = document.createElement('button');
    call.type = 'button'; call.className = 'cat-call'; call.hidden = !gone; call.setAttribute('aria-label', 'Call Adrakk back');
    call.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="12" cy="16" rx="5" ry="4.2"/><circle cx="5.5" cy="10.5" r="2.2"/><circle cx="9.5" cy="6.5" r="2.2"/><circle cx="14.5" cy="6.5" r="2.2"/><circle cx="18.5" cy="10.5" r="2.2"/></svg>';
    document.body.appendChild(call);
    bubble = root.querySelector('.cat-bubble'); menu = root.querySelector('.cat-menu'); eyes = root.querySelector('.cat-eyes');

    root.querySelector('.cat-body').addEventListener('click', function () { wake(); toggleMenu(); });
    menu.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) act(b.dataset.a); });
    call.addEventListener('click', function () { gone = false; ss('cat.gone', '0'); root.hidden = false; call.hidden = true; say('Miss me? I was in a sunbeam. Do not tell anyone.'); });
    document.addEventListener('pointerdown', function (e) { if (!root.contains(e.target)) { closeMenu(); stopTour(); } });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(); });

    // eyes follow the pointer
    var raf = 0, px = 0, py = 0;
    window.addEventListener('pointermove', function (e) {
      px = e.clientX; py = e.clientY; wakeSoft();
      if (raf || gone || reduce) return;
      raf = requestAnimationFrame(function () {
        raf = 0; var r = root.getBoundingClientRect();
        var dx = (px - (r.left + r.width / 2)), dy = (py - (r.top + r.height * .45)), d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 220);
        eyes.style.transform = 'translate(' + (dx / d * 2.6 * k).toFixed(2) + 'px,' + (dy / d * 2.2 * k).toFixed(2) + 'px)';
      });
    }, { passive: true });

    resetIdle();
    ['scroll', 'keydown', 'pointerdown'].forEach(function (ev) { window.addEventListener(ev, wakeSoft, { passive: true }); });

    // dialogs sit above the cat: hold her message until they close
    document.addEventListener('close', function (e) {
      if (e.target.tagName === 'DIALOG' && pending) { var p = pending; pending = null; setTimeout(function () { say(p); }, 400); }
    }, true);

    // section reactions, once each
    if ('IntersectionObserver' in window) {
      Object.keys(SECTION).forEach(function (id) {
        var el = document.getElementById(id); if (!el) return;
        var io = new IntersectionObserver(function (es) {
          es.forEach(function (e) { if (e.isIntersecting) { io.disconnect(); if (!touring && !gone) say(SECTION[id]); } });
        }, { threshold: id === 'contact' ? 0.4 : 0.25 });
        io.observe(el);
      });
    }
    Ach.on(function (a, n, total) {
      if (a.id === 'cat') return;
      jump(); say(n === total ? 'You got EVERYTHING. I am proud. And hungry.' : pick(ACH));
    });

    if (!gone && !ss('cat.hi')) setTimeout(function () {
      ss('cat.hi', '1'); say("Mrrp! I'm Adrakk, Saad's assistant. My name means ginger. Yes, I am named after a vegetable. I mostly nap, but I can help. Click me!", 7000);
    }, 3500);
  }

  function say(text, ms) {
    if (gone || !root) return;
    if (document.querySelector('dialog[open]')) { pending = text; return; }
    wake(true);
    bubble.textContent = text; bubble.hidden = false; bubble.classList.remove('is-in'); void bubble.offsetWidth; bubble.classList.add('is-in');
    clearTimeout(timers.bubble);
    timers.bubble = setTimeout(function () { bubble.hidden = true; }, ms || Math.max(4200, text.length * 55));
  }
  function hush() { bubble.hidden = true; clearTimeout(timers.bubble); }
  function toggleMenu() {
    var open = menu.hidden; menu.hidden = !open;
    root.querySelector('.cat-body').setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) { hush(); stopTour(); }
  }
  function closeMenu() { if (menu && !menu.hidden) { menu.hidden = true; root.querySelector('.cat-body').setAttribute('aria-expanded', 'false'); } }

  function jump() { if (reduce) return; root.classList.remove('is-jump'); void root.offsetWidth; root.classList.add('is-jump'); }
  function hearts() {
    for (var i = 0; i < 3; i++) (function (i) {
      var h = document.createElement('span'); h.className = 'cat-heart'; h.textContent = '♥';
      h.style.left = (22 + Math.random() * 40) + 'px'; h.style.animationDelay = (i * 0.15) + 's';
      root.appendChild(h); setTimeout(function () { h.remove(); }, 1700);
    })(i);
  }
  function happy(ms) { root.classList.add('is-happy'); clearTimeout(timers.happy); timers.happy = setTimeout(function () { root.classList.remove('is-happy'); }, ms || 1800); }

  // sleep after a while with no activity
  function resetIdle() { clearTimeout(timers.idle); timers.idle = setTimeout(sleep, 50000); }
  function sleep() { if (gone || !menu.hidden || touring) return resetIdle(); asleep = true; root.classList.add('is-sleep'); say(pick(IDLE), 2600); }
  function wake(silent) { if (asleep) { asleep = false; root.classList.remove('is-sleep'); if (!silent) say("I was NOT sleeping. I was reviewing code.", 3600); } resetIdle(); }
  function wakeSoft() { if (asleep) wake(); else resetIdle(); }

  var TOUR = [
    ['.stat-strip', 'Stop one: the numbers. 1M+ downloads on El Patron, 20,000+ players on Tollan.'],
    ['#games .era', 'Stop two: the games he shipped. Click an icon for the full story.'],
    ['#tools .tool', 'Stop three: the systems behind live games. Combat, config, backends.'],
    ['#connect .map', 'Stop four: how the pieces connect. Click a block, I will wait.'],
    ['#tuning .tune', 'Stop five: a live tuning demo. Move a slider. Break the game. It is fine.'],
    ['#websites .tools', 'Stop six: sites he built for real clients. They are live, go click.'],
    ['#arcade .tools', 'Stop seven: the arcade. Mini-games, because he is a gameplay engineer, obviously.'],
    ['#experience .role', 'Stop eight: the work history. Long. Impressive. No Adrakk-related incidents.'],
    ['.close-cta', 'Final stop: say hi. Tell him Adrakk sent you.']
  ];
  var tourI = 0, spot = null, spotEl = null, spotRaf = 0;
  function trackSpot() {
    spotRaf = 0;
    if (!touring || !spotEl) return;
    var r = spotEl.getBoundingClientRect(), pad = 10;
    spot.style.left = (r.left - pad) + 'px'; spot.style.top = (r.top - pad) + 'px';
    spot.style.width = (r.width + pad * 2) + 'px'; spot.style.height = (r.height + pad * 2) + 'px';
    spotRaf = requestAnimationFrame(trackSpot);
  }
  function showSpot(el) {
    if (!spot) { spot = document.createElement('div'); spot.className = 'spot'; spot.setAttribute('aria-hidden', 'true'); document.body.appendChild(spot); }
    spotEl = el;
    // a target taller than most of the screen would dim everything: spotlight its section heading instead
    if (el.getBoundingClientRect().height > innerHeight * 0.78) { var sec = el.closest('section'), h = sec && sec.querySelector('.band-title'); if (h) spotEl = h; }
    spot.style.transition = reduce ? 'none' : '';
    spot.classList.add('is-on'); if (!spotRaf) spotRaf = requestAnimationFrame(trackSpot);
  }
  function hideSpot() { spotEl = null; if (spot) spot.classList.remove('is-on'); }
  function tourStep() {
    if (!touring) return;
    if (tourI >= TOUR.length) { endTour(true); return; }
    var s = TOUR[tourI++], el = document.querySelector(s[0]);
    if (!el) { tourStep(); return; }
    el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    setTimeout(function () { if (touring) { showSpot(el); say(s[1], 5200); } }, reduce ? 50 : 650);
    timers.tour = setTimeout(tourStep, 6800);
  }
  function startTour() { touring = true; tourI = 0; say("Hold my fish. Tour time! I'll scroll, you stare. Click anywhere to stop.", 3600); timers.tour = setTimeout(tourStep, 2600); }
  function endTour(done) {
    touring = false; clearTimeout(timers.tour); hideSpot();
    if (done) { say('That is the tour! Tip me in treats. Or just hire him.', 5000); Ach.unlock('tour'); }
  }
  function stopTour() { if (touring) endTour(false); }

  function act(a) {
    closeMenu();
    if (a === 'tour') startTour();
    else if (a === 'hurry') { var on = Recruiter.toggle(); say(on ? 'Say no more. Essentials only. I will be quiet. (I will not.)' : 'Back to the full experience. Welcome back!', 3600); }
    else if (a === 'surf') { say('Rocks are scary. Jump over them. I believe in you.', 2500); setTimeout(function () { Game.open(); }, 500); }
    else if (a === 'puzzle') { say('Pipes! Like plumbing, but with fewer wet cats.', 2500); setTimeout(function () { Puzzle.open(); }, 500); }
    else if (a === 'joke') say(pick(JOKES), 7500);
    else if (a === 'pet') {
      pets++; hearts(); happy(); jump();
      say(pets === 1 ? 'Purrrr. ...This does not mean we are friends.' : pets < 5 ? pick(['Purrrrr.', 'A bit to the left. No, my left.', 'Acceptable.']) : 'Okay, okay, you win. I love you. Do not make it weird.', 3200);
      if (pets >= 5) Ach.unlock('cat');
    }
    else if (a === 'hire') {
      say('Excellent decision. Scrolling to the email!', 2400);
      var c = document.getElementById('contact'); if (c) c.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    }
    else if (a === 'shoo') {
      say('Fine. I have places to be. Mainly a sunbeam.', 2600);
      setTimeout(function () { gone = true; ss('cat.gone', '1'); root.hidden = true; call.hidden = false; stopTour(); }, 2700);
    }
  }

  build();
  return { say: say, jump: jump };
})();
