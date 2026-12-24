/* Beginner routes and reading aids for the bilingual guide. */
function raidPracticeLink(L) {
  return `<a class="raid-invite" href="${L('/','/es/')}raid-practice/"><span><strong>${L('Try a Boss Raid','Prueba una Boss Raid')}</strong>${L('Play as Jessie alongside Garrick and Zoe against Vareth, Eirwen or Mordane.','Juega con Jessie junto a Garrick y Zoe contra Vareth, Eirwen o Mordane.')}</span><b>${L('Practice without an account','Practicar sin cuenta')} →</b></a>`;
}
window.GuardiansReadingGuide = function ({L, PAGES, TR_HEAD, NAV, DTR}) {
  DTR['A scheduled last-one-standing event: up to 50 players split into zones, long synchronized rounds, a bracket that collapses each round, and kills that make you permanently stronger. Placement rewards, real builds. Full rules on the Battle Royale page.'] = 'Hasta 50 jugadores compiten por ser el último en pie. El mapa se reduce a cada ronda y eliminar rivales te fortalece durante la partida. Tu posición final determina los premios.';
  const url = (id, anchor = '') => L('/', '/es/') + id + '/' + anchor;
  const link = (id, en, es, hash = '') => `<a href="${url(id, hash)}">${L(en, es)}</a>`;
  const group = (en, es, ids) => [en, ids.map(id => items.get(id)).filter(Boolean), es];
  const items = new Map(NAV.flatMap(g => g[1]).map(item => [item[0], item]));
  const labels = {
    'combat-guide': ['Learn combat', 'Aprender a combatir'],
    combat: ['Combat stats & calculator', 'Atributos y calculadora de combate'],
    valestia: ['Map of Valestia', 'Mapa de Valestia'],
    mastery: ['Characters & mastery', 'Personajes y maestrías'],
    lore: ['World history', 'Historia de Valestia'],
    'tut-combat': ['Example battle', 'Ejemplo de combate'],
    portal: ['Unlock mechas', 'Desbloquear mechas'],
    expeditions: ['Expedition basics', 'Cómo hacer una expedición']
  };
  for (const [id, names] of Object.entries(labels)) items.set(id, [id, ...names]);
  const groups = [
    group('Start here','Empieza aquí',['home','start','combat-guide','player-portal']),
    group('Characters & equipment','Personajes y equipo',['mastery','weapons','gear','consumables','combat','tut-combat','jadewind']),
    group('World & story','Mundo e historia',['valestia','story','characters','sides','lore','factions','mysteries']),
    group('Activities & clans','Actividades y clanes',['modes','raids','abyss','battle-royale','war-campaign','clans','diplomacy','sabotage']),
    group('Progress & rewards','Progreso y premios',['economy','badges','ascension']),
    ...NAV.filter(g => ['pets','mechas','expeditions'].some(id => g[1].some(item => item[0] === id))).map(g => group(g[0],g[2],g[1].map(item => item[0]))),
    group('Site & updates','Sitio y novedades',['changelog','screens'])
  ];
  const placed = new Set(groups.flatMap(g => g[1]).map(item => item[0]));
  for (const [id,item] of items) if (!placed.has(id)) groups.at(-1)[1].push(item);
  NAV.splice(0, NAV.length, ...groups);

  const home = PAGES.home.h;
  PAGES.home.h = () => {
    const t = document.createElement('template');
    t.innerHTML = home();
    const find = s => t.content.querySelector(s);
    const hero = find('.ed-hero');
    hero.querySelector('.ed-label').textContent = L('A turn-based fantasy RPG','Un RPG de fantasía por turnos');
    hero.querySelector('.ed-hero-subtitle').remove();
    hero.querySelector('.ed-hero-copy > p:not(.ed-label)').textContent = L('Join Jessie, Zoe and Garrick to defend Valestia. Try your first battle here, without an account.', 'Defiende Valestia junto a Jessie, Zoe y Garrick. Prueba tu primera batalla aquí, sin crear una cuenta.');
    hero.querySelector('.ed-actions').innerHTML = `<a class="ed-button" href="${url('combat-guide','#combat-visual')}">${L('Learn to fight','Aprender a combatir')}</a><a class="ed-button ed-button-ghost" href="${url('start')}">${L('Start in Discord','Empezar en Discord')}</a>`;
    hero.querySelector('small').remove();
    hero.querySelector('h1').insertAdjacentHTML('afterend', `<a class="film-link" id="trailer" href="/assets/guardians-trailer.mp4?v=ia20261224" aria-haspopup="dialog">
      <span class="film-shot"><img src="/assets/trailer-bridge.webp" width="1000" height="562" alt=""><span aria-hidden="true"></span></span>
      <span class="film-title">${L('Watch the extended trailer','Ver tráiler extendido')}</span><time datetime="PT1M39S">1:39</time>
    </a>`);
    hero.querySelector('.ed-hero-bottom').remove();
    const quick = find('.qd-home');
    quick.querySelector('.ed-label').remove();
    quick.querySelector('h2').textContent = L('Choose your hero','Elige a tu héroe');
    quick.querySelector('.qd-heading div + div p').textContent = L('Try a quick battle against a random Hunt enemy. Each hero has a different special move.', 'Juega una partida rápida contra un enemigo aleatorio de Hunt. Cada héroe tiene un ataque especial distinto.');
    quick.querySelector('.qd-heading div + div span').remove();
    quick.querySelector('.qd-jessie p').textContent = L('Use Special to see “Two problems. Two bullets.”', 'Usa Especial para ver «Dos problemas. Dos balas».');
    quick.querySelector('.qd-foot').remove();
    quick.insertAdjacentHTML('beforeend',raidPracticeLink(L));
    const world = find('.ed-world');
    world.querySelector('figure').innerHTML = '<img loading="lazy" src="/assets/trailer-campfire.webp" alt="" width="920" height="518">';
    world.querySelector('.ed-world-copy').innerHTML = `<h2>${L('Explore Valestia','Explora Valestia')}</h2>
      <div class="world-routes">
        ${link('characters','Meet your companions','Conoce a tus compañeros')}
        ${link('valestia','Explore the world map','Recorre el mapa del mundo')}
        ${link('raids','Prepare for a raid','Prepara una raid')}
      </div>`;
    const footer = find('.ed-footer');
    footer.querySelector('small')?.remove();
    return [hero,quick,world,footer].map(node => node.outerHTML).join('');
  };

  function openTrailer(trigger, autoplay) {
    if (document.querySelector('.film-player[open]')) return;
    const dialog = document.createElement('dialog');
    dialog.className = 'film-player';
    dialog.setAttribute('aria-labelledby', 'film-heading');
    const source = matchMedia('(max-width: 940px), (max-height: 470px)').matches || navigator.connection?.saveData
      ? '/assets/guardians-trailer-720.mp4?v=ia20261224' : trigger.href;
    dialog.innerHTML = `<div class="film-bar">
      <h2 id="film-heading">The Guardians <span>· ${L('Extended trailer','Tráiler extendido')}</span></h2>
      <button type="button" autofocus aria-label="${L('Close trailer','Cerrar tráiler')}">×</button>
      </div>
      <video controls playsinline preload="none" poster="/assets/trailer-bridge.webp" aria-labelledby="film-heading">
        <track kind="captions" src="/assets/guardians-trailer-${L('en','es')}.vtt?v=extended99" srclang="${L('en','es')}" label="${L('English','Español')}">
        <track kind="captions" src="/assets/guardians-trailer-${L('es','en')}.vtt?v=extended99" srclang="${L('es','en')}" label="${L('Español','English')}">
      </video>
      <div class="film-bar film-actions">
        <a href="${source}" target="_blank" rel="noopener">${L('Open video','Abrir video')} ↗</a>
        <a href="#quick-battles">${L('Play a quick battle','Jugar una partida rápida')} →</a>
      </div>`;
    const video = dialog.querySelector('video');
    const close = () => {
      video.pause();
      dialog.close();
      dialog.remove();
      if (location.hash === '#trailer') history.replaceState(history.state, '', location.pathname + location.search);
      window.removeEventListener('popstate', close);
      window.removeEventListener('pagehide', close);
      if (document.querySelector('#pg-home.is-on')) {
        window.GuardiansHeroMotion?.route('home', L);
        trigger.focus({preventScroll:true});
      }
    };
    dialog.addEventListener('cancel', e => { e.preventDefault(); close(); });
    dialog.querySelector('button').onclick = close;
    dialog.querySelector('a[href="#quick-battles"]').onclick = close;
    dialog.onclick = event => { if (event.target === dialog) close(); };
    window.addEventListener('popstate', close);
    window.addEventListener('pagehide', close);
    video.addEventListener('error', () => {
      const message = document.createElement('p');
      message.setAttribute('role', 'alert');
      message.textContent = L('Playback failed. Try opening the video directly.', 'Falló la reproducción. Prueba a abrir el video directamente.');
      video.replaceWith(message);
    }, {once:true});
    document.body.append(dialog);
    dialog.showModal();
    window.GuardiansHeroMotion?.route('trailer', L);
    video.src = source;
    if (autoplay) video.play().catch(() => { /* Native controls allow a manual start. */ });
  }

  if (window.HTMLDialogElement?.prototype.showModal) {
    document.addEventListener('click', event => {
      const trigger = event.target.closest('.film-link');
      if (!trigger || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      openTrailer(trigger, true);
    });
    const openSharedTrailer = () => {
      const trigger = document.querySelector('#pg-home.is-on .film-link');
      if (trigger && location.hash === '#trailer') openTrailer(trigger, false);
    };
    window.addEventListener('DOMContentLoaded', openSharedTrailer);
    window.addEventListener('hashchange', openSharedTrailer);
  }

  PAGES.start.h = () => `<ol class="read-steps">
    <li><h2>${L('Create your profile in Discord','Crea tu perfil en Discord')}</h2><p>${L('Join the server and find the GameHub panel. Press <strong>Valestia RPG</strong>. On your first visit, the game creates your profile and asks you to choose a starting style.','Entra al servidor y busca el panel GameHub. Pulsa <strong>Valestia RPG</strong>. La primera vez, el juego crea tu perfil y te pide que elijas un estilo inicial.')}</p><a href="https://discord.gg/chainers">${L('Join the Discord server','Entrar al servidor de Discord')}</a></li>
    <li><h2>${L('Choose a style and play the tutorial','Elige un estilo y juega el tutorial')}</h2><p>${L('Choose <strong>Balanced</strong> if you are unsure. It gives you a ready-to-play set of attributes and starts the combat tutorial. You can change your attributes later.','Si tienes dudas, elige <strong>Equilibrado</strong>. El juego reparte los atributos por ti y abre el tutorial de combate. Podrás cambiar ese reparto más adelante.')}</p>${link('combat-guide','Try the training battle here','Probar aquí el entrenamiento','#combat-visual')}</li>
    <li><h2>${L('Play your first Hunt','Juega tu primera cacería')}</h2><p>${L('Open Hunt in Discord and enter an available hunt. Check your health when the fight starts. Choose an action and confirm your turn.','Busca Hunt en Discord y entra en una cacería disponible. Al comenzar la pelea, mira tu barra de vida. Elige una acción y confirma tu turno.')}</p>${link('mastery','Explore other playable characters','Conocer otros personajes jugables')}</li>
    </ol><section id="next-adventure" class="read-next"><h2>${L('What should I do after my first fight?','¿Qué hago después de mi primera pelea?')}</h2><p>${L('Return to <strong>Valestia RPG</strong> and press <strong>Next Objective</strong>. It looks at your progress and suggests a next step, such as a story scene or a daily objective.','Vuelve a <strong>Valestia RPG</strong> y pulsa <strong>Siguiente objetivo</strong>. Según tu progreso, te recomendará un siguiente paso, como una escena de la historia o un objetivo diario.')}</p><div class="read-links">${link('economy','Daily objectives and rewards','Objetivos diarios y recompensas','#economy-progress')}${link('player-portal','How to use the player portal','Cómo usar el portal del jugador')}</div></section>`;

  const combatGuide = PAGES['combat-guide'].h;
  PAGES['combat-guide'].h = () => {
    const t = document.createElement('template');
    t.innerHTML = combatGuide();
    const guide = t.content.querySelector('.cg-guide');
    const intro = guide.querySelector('.cg-intro');
    intro.innerHTML = `<h2>${L('What can I do on my turn?','¿Qué puedo hacer en mi turno?')}</h2><p>${L('Look at your health (HP), then choose one main action.','Mira tu barra de vida (HP) y elige una acción principal.')}</p><dl class="read-turn">
      <div><dt>Attack · ${L('Deal damage','Atacar')}</dt><dd>${L('Hit your opponent. A resting enemy is vulnerable.','Golpea al rival. Si está descansando, es vulnerable.')}</dd></div>
      <div><dt>Parry · ${L('Block','Bloquear')}</dt><dd>${L('Expecting a hit? Prepare to block it.','¿Crees que el rival va a golpearte? Prepárate para bloquear.')}</dd></div>
      <div><dt>Rest · ${L('Recover','Descansar')}</dt><dd>${L('Recover health and gain Focus if your rest succeeds. An attack can interrupt you.','Recupera vida y gana Focus si logras descansar. Un ataque puede interrumpirte.')}</dd></div></dl>
      <p>${L('You can also use an equipped consumable, such as a potion, on the same turn. Confirm your choice and watch what happens.','Si llevas un consumible equipado, como una poción, puedes usarlo en ese mismo turno. Confirma tu elección y mira qué pasó.')}</p>`;
    const jumps = t.content.querySelector('.update-jumps');
    if (jumps) guide.append(jumps);
    const extra = [...t.content.children].find(el => el.classList.contains('callout'));
    if (extra) guide.append(extra);
    t.content.querySelector('.it-intro h2').textContent = L('Play your first turn','Juega tu primer turno');
    return t.innerHTML;
  };

  const descriptions = {
    start:['From creating your character to fighting your first enemy, follow these three steps.','Sigue estos tres pasos para crear tu personaje y enfrentarte a tu primer enemigo.'],
    'combat-guide':['Start with a guided fight. Then open a lesson about the action, weapon or item you want to understand.','Empieza con una pelea guiada. Después, abre la lección de la acción, el arma o el objeto que quieras entender.'],
    'tut-combat':['Follow a sample fight one turn at a time.','Sigue una pelea de ejemplo y mira qué ocurre en cada turno.'],
    combat:['See how your attributes affect a fight. Try different values in the calculator.','Descubre cómo influyen tus atributos en una pelea. Prueba distintos valores en la calculadora.'],
    mastery:['Choose a character by fighting style. Open their mastery tree to see what you can unlock.','Busca un personaje por su forma de luchar. Abre su árbol de maestría para ver qué puedes desbloquear.'],
    consumables:['Equip an item before battle. During your turn, choose when to use it alongside your main action.','Equipa un consumible antes de la pelea. Durante tu turno puedes usarlo junto con tu acción principal.'],
    weapons:['Compare weapons by their skills and see which materials you need to craft one.','Compara las armas por su habilidad y consulta los materiales que necesitas para fabricarlas.'],
    gear:['Choose equipment for your character and check what each upgrade adds.','Elige equipo para tu personaje y consulta qué mejora al reforzar cada pieza.'],
    valestia:['Select a place on the map to see what you can find there.','Elige un lugar en el mapa para ver qué puedes encontrar allí.'],
    economy:['Find out how to earn OIL, gain experience and choose your next objective.','Consulta cómo ganar OIL, conseguir experiencia y elegir tu próximo objetivo.'],
    'player-portal':['Use your Discord account to open your character in the browser. Follow the steps below to get in.','Usa tu cuenta de Discord para abrir tu personaje en el navegador. Aquí encontrarás los pasos para entrar.'],
    raids:['Pick a boss. Its guide shows the warning to watch for and how your party can respond.','Elige un jefe. Su guía muestra qué aviso debes reconocer y cómo puede responder tu grupo.'],
    modes:['Choose an activity to play solo, with allies or against other players.','Elige una actividad para jugar en solitario, con aliados o contra otros jugadores.'],
    story:['Follow the campaign by chapter and find the scene you are playing.','Sigue la campaña por capítulos y busca la escena que estás jugando.'],
    sides:['Find a side story and check which mission comes next.','Elige una historia secundaria y consulta qué misión viene después.'],
    characters:['Meet the companions in the main story, including Jessie, Zoe and Garrick.','Conoce a los compañeros de la historia principal, entre ellos Jessie, Zoe y Garrick.'],
    pets:['Capture a Pokemax, train it and build a team for creature battles.','Captura un Pokemax, entrénalo y arma un equipo para los combates de criaturas.'],
    mechas:['Pilot a combat machine called a wanzer. Its body, arms and legs can take damage separately.','Pilota una máquina de combate llamada wanzer. El cuerpo, los brazos y las piernas pueden recibir daño por separado.'],
    expeditions:['Sail from Ravennor to visit islands. Check the destination before you leave.','Zarpa desde Ravennor para visitar las islas. Consulta tu destino antes de partir.'],
    clans:['Join other players to complete clan missions and earn shared bonuses.','Reúnete con otros jugadores para completar misiones de clan y conseguir mejoras para el grupo.'],
    badges:['Check what each competitive badge rewards and how to qualify.','Consulta qué premia cada insignia competitiva y qué necesitas para conseguirla.'],
    'battle-royale':['Join a survival event. Move between zones and fight to be the last player standing.','Entra en un evento de supervivencia. Muévete entre zonas y lucha por ser el último jugador en pie.'],
    'war-campaign':['Fight alongside other players to hold the front against enemy armies.','Lucha junto a otros jugadores para defender el frente de los ejércitos enemigos.'],
    abyss:['Explore a dungeon alone or with up to two allies. Make new choices on each run.','Explora una mazmorra en solitario o con hasta dos aliados. Cada incursión te ofrece decisiones distintas.'],
    diplomacy:['See how two clans can agree on access to hunting grounds.','Consulta cómo dos clanes pueden acordar el acceso a sus zonas de caza.'],
    sabotage:['Learn how to launch a clan raid and how to defend your region.','Aprende cómo iniciar una incursión de clan y cómo defender tu región.'],
    factions:['Meet the groups that shape Valestia and see how reputation works.','Conoce a los grupos de Valestia y descubre cómo funciona la reputación.'],
    lore:['Follow the story of Azroth’s seal and the people connected to it.','Descubre la historia del sello de Azroth y de las personas vinculadas a él.'],
    mysteries:['Use your journal to keep track of the secrets you discover in Valestia.','Consulta tu diario para seguir las pistas de los secretos que descubras en Valestia.'],
    'tut-pokemax':['Learn how to choose a move and capture a creature in a sample fight.','Aprende a elegir un movimiento y a capturar una criatura con un combate de ejemplo.'],
    lab:['Select a species and level to see its attributes and moves.','Elige una especie y un nivel para ver sus atributos y movimientos.'],
    species:['Look up a species to see its type and how it evolves.','Busca una especie para ver su tipo y cómo evoluciona.'],
    genes:['Check how genes affect a Pokemax and what you can change with Gene Essence.','Descubre cómo influyen los genes en un Pokemax y qué puedes cambiar con Gene Essence.'],
    petbattle:['Compare types and moves before choosing your team.','Compara los tipos y movimientos antes de elegir tu equipo.'],
    catching:['Enter the Safari and learn when to use an OILball to catch a wild Pokemax.','Entra al Safari y descubre cuándo usar una OILball para capturar un Pokemax salvaje.'],
    'team-comet':['See what happens in an ambush and how to recover your Pokemax.','Consulta qué ocurre en una emboscada y cómo recuperar a tu Pokemax.'],
    gyms:['Challenge gym leaders to collect badges with your Pokemax team.','Desafía a los líderes de gimnasio con tu equipo Pokemax para conseguir medallas.'],
    league:['After the ten gyms, take your team to face the Elite Four and the Champion.','Después de los diez gimnasios, lleva a tu equipo a enfrentar al Alto Mando y al Campeón.'],
    primordial:['Find out which companions can awaken and how to collect Resonance.','Consulta qué compañeros pueden despertar y cómo conseguir Resonancia.'],
    portal:['Travel to Cape Greyveil and check the requirements to unlock mechas.','Viaja al Cabo Greyveil y consulta los requisitos para desbloquear los mechas.'],
    hangar:['Choose a body, arms and legs that fit your machine’s weight limit.','Elige un cuerpo, brazos y piernas que respeten el límite de peso de tu máquina.'],
    mechawpn:['Choose a weapon for your machine and see which parts it can hit.','Elige un arma para tu máquina y consulta qué partes puede golpear.'],
    mechafight:['Spend action points to target individual parts of the enemy machine.','Gasta puntos de acción para atacar partes concretas de la máquina enemiga.'],
    pilot:['Check your pilot rank to see which parts you can build and equip.','Consulta tu rango de piloto para saber qué piezas puedes construir y equipar.'],
    'sunken-fang':['Check the tide before choosing where to hunt in the archipelago.','Consulta la marea antes de elegir dónde cazar en el archipiélago.'],
    'hollowstar-crater':['Discover what changes in the crater during a Starfall.','Descubre qué cambia en el cráter durante un evento de Starfall.'],
    nyxhaven:['Check the lunar phase and learn how to face Echoes of other players.','Consulta la fase lunar y aprende a enfrentar los ecos de otros jugadores.'],
    screens:['See how to read health bars, attributes and turn prompts in Discord.','Aprende a leer las barras de vida, los atributos y los avisos de turno en Discord.'],
    jadewind:['Follow examples to learn how Jadewind builds and spends Current.','Sigue los ejemplos para aprender cómo Jadewind acumula y gasta Corriente.'],
    changelog:['Browse recent additions and open the guide for a feature that interests you.','Consulta las novedades y abre la guía de la función que te interese.']
  };
  for (const [id, [en, es]] of Object.entries(descriptions)) {
    PAGES[id].d = en;
    TR_HEAD[id] = {...TR_HEAD[id], d:es};
  }
};

window.GuardiansReadingIndex = function (page, L) {
  if (!page || page.dataset.readingReady) return;
  page.dataset.readingReady = 'true';
  const header = page.querySelector('.ph');
  if (!header) return;
  const current = document.querySelector('#nav a[data-p="' + page.id.slice(3) + '"]');
  const foot = page.querySelector(':scope > .foot');
  if (current && foot) {
    const nav = document.createElement('nav');
    nav.className = 'read-neighbors';
    nav.setAttribute('aria-label', L('More in this section','Más de esta sección'));
    const top = document.createElement('a');
    top.href = '#main';
    top.textContent = L('Back to top ↑','Volver arriba ↑');
    nav.append(top);
    const next = current.nextElementSibling || current.parentElement.firstElementChild;
    if (next !== current && next.dataset.p !== 'home') {
      const more = document.createElement('a');
      more.href = L('/', '/es/') + next.dataset.p + '/';
      more.textContent = next.textContent.replace(/\d+$/, '').trim() + ' →';
      nav.append(more);
    }
    foot.prepend(nav);
  }
  const moveFirst = nodes => header.after(...nodes.filter(Boolean));
  if (page.id === 'pg-player-portal') {
    const steps = page.querySelector('.ed-checklist');
    if (steps) moveFirst([steps.previousElementSibling, steps]);
  }
  if (page.id === 'pg-mastery') {
    const roster = page.querySelector('.nv-roster');
    if (roster) moveFirst([page.querySelector('aside.callout'),roster]);
  }
  if (page.id === 'pg-raids') {
    moveFirst([page.querySelector('.raid-intro'),page.querySelector('.raid-directory'),page.querySelector('.raid-prep')]);
    header.insertAdjacentHTML('afterend',raidPracticeLink(L));
  }
  if (page.id === 'pg-gear') {
    const equipment = page.querySelector('.ju-equipment');
    if (equipment) page.querySelector('.foot').before(equipment);
  }
  if (page.id === 'pg-weapons') {
    const sets = page.querySelector('.equipment-set-table');
    if (sets) page.querySelector('.foot').before(sets.previousElementSibling.previousElementSibling, sets.previousElementSibling, sets);
  }
  const foldTopics = ['pg-gear','pg-weapons','pg-pets','pg-modes','pg-economy','pg-lore','pg-battle-royale','pg-war-campaign','pg-abyss','pg-clans','pg-hangar','pg-petbattle'];
  if (foldTopics.includes(page.id)) {
    const headings = [...page.querySelectorAll(':scope > h2.s')];
    headings.forEach((heading, i) => {
      const topic = document.createElement('details');
      topic.className = 'read-topic';
      topic.open = i === 0;
      const summary = document.createElement('summary');
      heading.before(topic);
      summary.append(heading);
      topic.append(summary);
      while (topic.nextElementSibling && !topic.nextElementSibling.matches('h2,section,nav,footer,.foot')) {
        topic.append(topic.nextElementSibling);
      }
    });
    return;
  }
  if (!page || !page.querySelector('.ph') || page.querySelector('.read-index,.cg-toc,.region-index,.rg-roster') || ['pg-start','pg-privacy','pg-raids','pg-changelog'].includes(page.id)) return;
  const headings = [...page.querySelectorAll('h2')].filter(h => !h.closest('details,dialog,[hidden],nav') && h.textContent.trim());
  if (headings.length < 3) return;
  const index = document.createElement('details');
  index.className = 'read-index';
  const summary = document.createElement('summary');
  summary.textContent = L('On this page','En esta página');
  const list = document.createElement('ul');
  headings.forEach((heading, i) => {
    if (!heading.id) heading.id = page.id + '-topic-' + (i + 1);
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = '#' + heading.id;
    a.textContent = heading.textContent.trim();
    li.append(a);
    list.append(li);
  });
  index.append(summary,list);
  page.querySelector('.ph').after(index);
};
