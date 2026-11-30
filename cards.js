// Game detail cards: click a game's icon (or its "Details" link) to see what I built on it.
(function () {
  var DATA = {
    'tollan survivors': {
      studio: 'Tollan Universe', year: '2025', role: 'Software Engineer',
      lead: 'A Unity Web3 action RPG with 20,000+ active players.',
      built: ['Player skills, enemy AI and state handling, stat modifiers, inventory and crafting, built together with designers',
              'The Next.js web platform that runs alongside the game',
              'Data-driven config so the team can tune the live game without a new build'],
      stack: ['Unity', 'C#', 'Next.js'], link: ['https://tollan.io', 'Visit Tollan']
    },
    'spades': {
      studio: 'Partner studio (NDA)', year: '2024', role: 'Software Engineer',
      lead: 'A real-time multiplayer card game made for a partner.',
      built: ['This one is under NDA, so I cannot share the details here. Happy to talk about it in an interview.'],
      stack: [], link: null
    },
    'narcos: idle empire of crime': {
      studio: 'Big Wolf Games', year: '2023', role: 'Software Engineer',
      lead: 'A live idle game that I helped keep fresh.',
      built: ['Mini-games inside the live game: a first-person wave-survival fighter, a 2D surfing platformer and a line-drawing puzzle-defense game (shared across this title and High Tide)'],
      stack: ['Unity', 'C#', 'Firebase', 'AWS'], link: ['https://www.bluestacks.com/apps/simulation/narcos-idle-empire-of-crime-on-pc.html', 'See the game']
    },
    'high tide: weed game': {
      studio: 'Big Wolf Games', year: '2022 to 2024', role: 'Software Engineer',
      lead: 'An idle/tycoon game with 10K+ downloads on Google Play.',
      built: ['Gameplay systems, limited-time events, new maps and special player abilities',
              'Mini-games inside the live game (shared across this title and Narcos)'],
      stack: ['Unity', 'C#', 'Firebase', 'AWS'], link: ['https://play.google.com/store/apps/details?id=com.hazyarts.weed.hightide&hl=en', 'Google Play']
    },
    'el patrón: idle cartel': {
      studio: 'Big Wolf Games', year: '2022 to 2024', role: 'Software Engineer',
      lead: 'An idle/tycoon hit with 1M+ downloads on Google Play.',
      built: ['Gameplay systems, limited-time events, new maps and special player abilities',
              'Live content managed through Firebase and AWS, so updates ship without a new build'],
      stack: ['Unity', 'C#', 'Firebase', 'AWS'], link: null
    }
  };

  var dlg;
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }

  function open(name, iconSrc) {
    var d = DATA[name.toLowerCase()]; if (!d) return;
    if (!dlg) {
      dlg = document.createElement('dialog');
      dlg.className = 'arcade gcard';
      dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
      document.body.appendChild(dlg);
    }
    dlg.setAttribute('aria-label', name + ' details');
    dlg.innerHTML =
      '<div class="arcade-bar"><b>' + esc(name) + '</b><span>' + esc(d.year) + '</span><button type="button" class="arcade-x">Close</button></div>' +
      '<div class="gc-body"><img class="gc-icon" src="' + esc(iconSrc) + '" alt="" width="96" height="96">' +
      '<div class="gc-text"><p class="gc-lead">' + esc(d.lead) + '</p>' +
      '<dl class="gc-meta"><dt>Studio</dt><dd>' + esc(d.studio) + '</dd><dt>My role</dt><dd>' + esc(d.role) + '</dd></dl></div></div>' +
      '<div class="gc-more"><h3>What I built</h3><ul>' + d.built.map(function (b) { return '<li>' + esc(b) + '</li>'; }).join('') + '</ul>' +
      (d.stack.length ? '<p class="gc-chips" aria-label="Tech">' + d.stack.map(function (s) { return '<span>' + esc(s) + '</span>'; }).join('') + '</p>' : '') +
      (d.link ? '<p><a class="btn" href="' + esc(d.link[0]) + '" target="_blank" rel="noopener">' + esc(d.link[1]) + '</a></p>' : '') + '</div>';
    dlg.querySelector('.arcade-x').addEventListener('click', function () { dlg.close(); });
    dlg.showModal();
    if (window.Ach) Ach.unlock('cards');
  }

  document.querySelectorAll('#games li, #genres .gn-games li').forEach(function (li) {
    var nameEl = li.querySelector('.game-name, .gn-name'), icon = li.querySelector('.game-icon');
    if (!nameEl || !icon) return;
    var name = nameEl.textContent.trim();
    if (!DATA[name.toLowerCase()]) return;
    var src = icon.querySelector('img') ? icon.querySelector('img').getAttribute('src') : '';
    icon.setAttribute('role', 'button'); icon.tabIndex = 0; icon.setAttribute('aria-label', 'Details: ' + name);
    icon.addEventListener('click', function () { open(name, src); });
    icon.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(name, src); } });
    var holder = li.querySelector('.game-text, .gn-text');
    if (holder && li.closest('#games')) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'game-more'; b.textContent = 'Details →';
      b.addEventListener('click', function () { open(name, src); });
      holder.appendChild(b);
    }
  });
})();
