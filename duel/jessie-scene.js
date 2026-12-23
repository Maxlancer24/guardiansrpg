/* Jessie v2, 30 fps. The battle has already resolved before this scene starts. */
window.createJessieScene = function ({tr, nameOf, showState, commit}) {
  const impactFrames = [154, 165];
  const focusFrame = 201;
  const effects = document.getElementById('effects');
  const sound = document.getElementById('sound');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let scene = null;

  function stop() {
    if (!scene) return;
    const {video, dialog} = scene;
    scene = null;
    video.pause();
    video.removeAttribute('src');
    video.load();
    dialog.close();
    dialog.remove();
  }

  function play(event) {
    if (!effects.checked || motion.matches || !window.HTMLDialogElement?.prototype.showModal) return;
    const dialog = document.createElement('dialog');
    dialog.className = 'jessie-scene';
    dialog.setAttribute('aria-labelledby', 'jessie-title');
    dialog.innerHTML = `
      <div class="jessie-screen">
        <video playsinline disablepictureinpicture poster="/assets/jessie-two-bullets.jpg"
          aria-labelledby="jessie-title"></video>
        <div class="jessie-results" role="status"></div>
      </div>
      <div class="jessie-controls">
        <span id="jessie-title">Jessie · ${tr('Dos problemas. Dos balas.', 'Two problems. Two bullets.')}</span>
        <button type="button" data-hold>${tr('Pausar','Pause')}</button>
        <button type="button" data-skip>${tr('Saltar','Skip')} ↠</button>
      </div>`;
    const video = dialog.querySelector('video');
    const hold = dialog.querySelector('[data-hold]');
    const results = dialog.querySelector('.jessie-results');
    const shot = {dialog, video, event, results, nextHit:0, focus:false, held:false, suspended:false,
                  lastTime:0, progressAt:performance.now()};
    scene = shot;
    function finish(failed = false) {
      if (scene !== shot) return;
      stop();
      // Fall back to the original canvas sequence only before the first hit.
      if (!failed || shot.nextHit) commit();
    }
    function resume() {
      shot.progressAt = performance.now();
      video.play().catch(error => {
        if (scene !== shot || shot.suspended || error.name === 'AbortError') return;
        if (!video.muted && error.name === 'NotAllowedError') {
          video.muted = true;
          resume();
        } else finish(true);
      });
    }
    shot.sync = () => {
      const suspended = shot.held || document.hidden || shot.gamePaused;
      if (suspended === shot.suspended) return;
      shot.suspended = suspended;
      if (suspended) video.pause();
      else resume();
    };
    shot.fail = () => finish(true);
    hold.onclick = () => {
      shot.held = !shot.held;
      hold.textContent = shot.held ? tr('Continuar','Resume') : tr('Pausar','Pause');
      shot.sync();
    };
    dialog.querySelector('[data-skip]').onclick = () => finish();
    dialog.oncancel = e => {e.preventDefault(); finish();};
    video.onended = () => finish();
    video.onerror = shot.fail;
    video.muted = !sound.checked;
    video.volume = .55;
    document.body.append(dialog);
    dialog.showModal();
    video.src = '/assets/jessie-two-bullets.mp4';
    if (document.hidden) shot.sync();
    else resume();
  }

  function update(paused) {
    const shot = scene;
    if (!shot) return false;
    shot.gamePaused = paused;
    shot.sync();
    if (shot.suspended) return true;
    if (!effects.checked || motion.matches) { shot.fail(); return true; }
    const time = shot.video.currentTime;
    if (time !== shot.lastTime) {
      shot.lastTime = time;
      shot.progressAt = performance.now();
    } else if (performance.now() - shot.progressAt > 3500) {
      shot.fail();
      return true;
    }
    const frame = time * 30;
    const {event, results} = shot;
    while (shot.nextHit < event.hits.length && frame >= impactFrames[shot.nextHit]) {
      const hit = event.hits[shot.nextHit++];
      showState(hit.state);
      const label = document.createElement('span');
      const outcome = hit.outcome === 'dodge' ? tr('Esquiva','Dodge') : '−' + hit.amount + ' HP';
      label.textContent = nameOf(hit.target) + ' · ' + outcome;
      results.append(label);
    }
    if (!shot.focus && frame >= focusFrame && event.state.actors[event.actor].focus) {
      showState(event.state);
      shot.focus = true;
      const focus = document.createElement('strong');
      focus.textContent = 'Jessie · Focus';
      results.append(focus);
    }
    return true;
  }
  document.addEventListener('visibilitychange', () => scene?.sync());
  sound.addEventListener('change', () => { if (scene) scene.video.muted = !sound.checked; });
  return {play, update, stop};
};
