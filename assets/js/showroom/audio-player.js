/* =========================================================================
   EAU DE PÉTROLE — Lecteur « Écouter Luca raconter cette voiture »
   Lecture, pause, volume, muet, position. Ne démarre jamais tout seul.
   Utilisé sur la fiche publique et dans l'éditeur du Garage.
   ========================================================================= */
window.EDP = window.EDP || {};

(function (EDP) {
  'use strict';
  const U = EDP.util; const t = (k, v) => EDP.i18n.t(k, v);
  const fmt = (s) => { if (!isFinite(s)) return '0:00'; const m = Math.floor(s / 60); return `${m}:${String(Math.floor(s % 60)).padStart(2, '0')}`; };
  const ICON = {
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>',
    pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor"/></svg>',
    vol: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" stroke-width="1.6" fill="none"/></svg>',
    mute: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 9l5 6M21 9l-5 6" stroke="currentColor" stroke-width="1.6"/></svg>',
  };

  class AudioPlayer {
    /* src : URL ou référence idb: ; seed : pour une forme d'onde stable */
    constructor(host, { src, title, transcript, note, seed = 'edp' }) {
      this.host = host;
      const r = U.rng([...String(seed)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 3));
      const bars = Array.from({ length: 72 }, (_, i) => 0.25 + 0.75 * Math.abs(Math.sin(i * 0.31 + r() * 2)) * (0.55 + r() * 0.45));
      const id = U.uid('pl');
      host.innerHTML = `
        <div class="player" role="group" aria-labelledby="${id}-t">
          <button type="button" class="player__play" aria-label="${U.esc(t('player.play'))}">${ICON.play}</button>
          <div class="player__body">
            <p class="player__title" id="${id}-t">${U.esc(title)}</p>
            <div class="player__wave" aria-hidden="true">
              <div class="player__bars">${bars.map((b) => `<i style="height:${Math.round(b * 100)}%"></i>`).join('')}</div>
              <div class="player__bars player__bars--done">${bars.map((b) => `<i style="height:${Math.round(b * 100)}%"></i>`).join('')}</div>
            </div>
            <input type="range" class="player__seek" min="0" max="1000" value="0" step="1" aria-label="${U.esc(t('player.seek'))}">
            <div class="player__row">
              <span class="player__time" aria-live="off">0:00 / 0:00</span>
              <span class="player__vol">
                <button type="button" class="player__mute" aria-pressed="false" aria-label="${U.esc(t('player.mute'))}">${ICON.vol}</button>
                <input type="range" class="player__volume" min="0" max="1" step="0.05" value="0.9" aria-label="${U.esc(t('player.volume'))}">
              </span>
            </div>
          </div>
          <audio preload="metadata"></audio>
        </div>
        ${note ? `<p class="player__note">${U.esc(note)}</p>` : ''}
        ${transcript ? `<details class="player__transcript"><summary>${U.esc(t('player.transcript'))}</summary><p>${U.esc(transcript)}</p></details>` : ''}`;
      this.audio = host.querySelector('audio');
      this.btn = host.querySelector('.player__play');
      this.seek = host.querySelector('.player__seek');
      this.done = host.querySelector('.player__bars--done');
      this.time = host.querySelector('.player__time');
      this.muteBtn = host.querySelector('.player__mute');
      this.vol = host.querySelector('.player__volume');
      this.bind();
      this.setSrc(src);
    }

    async setSrc(src) {
      const u = src === 'synthetic' ? EDP.media.demoAudioUrl() : await EDP.media.url(src);
      if (u) this.audio.src = u;
      this.btn.disabled = !u;
    }

    update() {
      const a = this.audio; const k = a.duration ? a.currentTime / a.duration : 0;
      this.done.style.clipPath = `inset(0 ${(100 - k * 100).toFixed(2)}% 0 0)`;
      if (!this.dragging) this.seek.value = String(Math.round(k * 1000));
      this.time.textContent = `${fmt(a.currentTime)} / ${fmt(a.duration)}`;
      this.seek.setAttribute('aria-valuetext', `${fmt(a.currentTime)} / ${fmt(a.duration)}`);
    }

    bind() {
      const a = this.audio;
      a.volume = 0.9;
      this.btn.addEventListener('click', () => { if (a.paused) a.play().catch(() => U.toast(t('player.error'), 'error')); else a.pause(); });
      a.addEventListener('play', () => { this.btn.innerHTML = ICON.pause; this.btn.setAttribute('aria-label', t('player.pause')); this.host.classList.add('is-playing'); });
      a.addEventListener('pause', () => { this.btn.innerHTML = ICON.play; this.btn.setAttribute('aria-label', t('player.play')); this.host.classList.remove('is-playing'); });
      a.addEventListener('timeupdate', () => this.update());
      a.addEventListener('loadedmetadata', () => this.update());
      a.addEventListener('ended', () => { a.currentTime = 0; this.update(); });
      this.seek.addEventListener('input', () => { this.dragging = true; if (a.duration) a.currentTime = (this.seek.value / 1000) * a.duration; this.update(); });
      this.seek.addEventListener('change', () => { this.dragging = false; });
      this.vol.addEventListener('input', () => { a.volume = +this.vol.value; a.muted = a.volume === 0; this.syncMute(); });
      this.muteBtn.addEventListener('click', () => { a.muted = !a.muted; this.syncMute(); });
    }

    syncMute() {
      const m = this.audio.muted;
      this.muteBtn.innerHTML = m ? ICON.mute : ICON.vol;
      this.muteBtn.setAttribute('aria-pressed', String(m));
      this.muteBtn.setAttribute('aria-label', t(m ? 'player.unmute' : 'player.mute'));
    }

    destroy() { this.audio.pause(); this.host.innerHTML = ''; }
  }

  EDP.AudioPlayer = AudioPlayer;
})(window.EDP);
