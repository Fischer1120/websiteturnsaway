const darkZone = document.querySelector('[data-dark-zone]');
const controls = document.querySelector('.scene-controls');
const soundButton = document.querySelector('[data-sound-toggle]');
const soundLabel = document.querySelector('[data-sound-label]');
const guestCount = document.querySelector('[data-guest-count]');
const deskTime = document.querySelector('[data-desk-time]');
const deskCheckout = document.querySelector('[data-desk-checkout]');
const availability = document.querySelector('#availability');
const corridor = document.querySelector('[data-scene="corridor"]');
const finale = document.querySelector('[data-scene="finale"]');
const cameraClock = corridor.querySelector('[data-camera-clock]');
const frame = finale.querySelector('.scene-frame');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

let scheduled = false;
let soundEnabled = false;
let soundtrack;

function progress(offset, distance) {
  if (distance <= 0) return Number(offset > 0);
  return Math.max(0, Math.min(1, offset / distance));
}

function ease(value) {
  return value * value * (3 - 2 * value);
}

function setProgress(element, property, value) {
  const amount = value.toFixed(3);
  if (element.style.getPropertyValue(property) !== amount) element.style.setProperty(property, amount);
}

function draw() {
  scheduled = false;
  const viewport = window.innerHeight;
  const dark = darkZone.getBoundingClientRect().top < viewport * 0.68;
  const corridorRect = corridor.getBoundingClientRect();
  const finaleRect = finale.getBoundingClientRect();
  const frameHeight = frame.offsetHeight;
  // Both frames stay pinned during their shared stretch of scroll.
  const overlap = Math.max(0, corridorRect.bottom - finaleRect.top - frameHeight);
  const corridorProgress = progress(-corridorRect.top, corridorRect.height - frameHeight - overlap);
  const finaleProgress = progress(-finaleRect.top - overlap, finaleRect.height - frameHeight - overlap);
  const deskState = availability.getBoundingClientRect().top < viewport * 0.22 ? 'after-hours' : 'daytime';

  if (controls.hidden !== !dark) controls.hidden = !dark;
  if (availability.dataset.deskState !== deskState) {
    const afterHours = deskState === 'after-hours';
    availability.dataset.deskState = deskState;
    guestCount.textContent = afterHours ? '1' : '0';
    deskTime.textContent = afterHours ? '03:17' : '15:00';
    deskCheckout.textContent = afterHours ? '待确认' : '明天 11:00';
  }

  if (!reducedMotion.matches) {
    const arrival = ease(progress(viewport * 0.9 - corridorRect.top, viewport * 0.9));
    const dissolve = ease(progress(-finaleRect.top, overlap));
    setProgress(corridor, '--arrival', arrival);
    setProgress(corridor, '--progress', corridorProgress);
    setProgress(corridor, '--dissolve', dissolve);
    setProgress(corridor, '--caption', arrival * (1 - ease(progress(dissolve, 0.46))));
    setProgress(finale, '--dissolve', dissolve);
    setProgress(finale, '--caption', ease(progress(dissolve - 0.54, 0.46)));
    setProgress(finale, '--progress', finaleProgress);
    setProgress(finale, '--first-line', ease(progress(finaleProgress - 0.16, 0.16)));
    setProgress(finale, '--last-line', ease(progress(finaleProgress - 0.62, 0.16)));

    const second = 57 + Math.floor(corridorProgress * 3);
    const clock = second < 60 ? `03:16:${second}` : '03:17:00';
    if (cameraClock.textContent !== clock) cameraClock.textContent = clock;

    const signal = finaleProgress < 0.16 ? 'picture' : finaleProgress < 0.62 ? 'audio' : 'end';
    if (finale.dataset.signal !== signal) finale.dataset.signal = signal;
  } else {
    if (cameraClock.textContent !== '03:17:00') cameraClock.textContent = '03:17:00';
    delete finale.dataset.signal;
  }

  if (soundtrack) {
    const audible = dark && soundEnabled && !document.hidden;
    const level = audible ? 0.043 + corridorProgress * 0.017 + finaleProgress * 0.029 : 0;
    updateSoundLevel(level);
  }
}

function requestDraw() {
  if (scheduled) return;
  scheduled = true;
  requestAnimationFrame(draw);
}

function applyMotionPreference() {
  document.documentElement.classList.toggle('has-scene-motion', !reducedMotion.matches);
  requestDraw();
}

function makeSoundtrack() {
  const context = new AudioContext();
  const master = context.createGain();
  master.gain.value = 0;
  master.connect(context.destination);

  const noise = context.createBuffer(1, context.sampleRate * 3, context.sampleRate);
  const channel = noise.getChannelData(0);
  for (let index = 0; index < channel.length; index++) {
    channel[index] = Math.random() * 2 - 1;
  }

  const wind = context.createBufferSource();
  wind.buffer = noise;
  wind.loop = true;
  const muffler = context.createBiquadFilter();
  muffler.type = 'lowpass';
  muffler.frequency.value = 420;
  wind.connect(muffler).connect(master);
  wind.start();

  for (const frequency of [52, 55.5, 107]) {
    const tone = context.createOscillator();
    const balance = context.createGain();
    tone.frequency.value = frequency;
    balance.gain.value = frequency > 100 ? 0.13 : 0.36;
    tone.connect(balance).connect(master);
    tone.start();
  }

  return { context, master, target: 0 };
}

function updateSoundLevel(level) {
  if (Math.abs(level - soundtrack.target) < 0.001 && level !== 0) return;
  if (level === soundtrack.target) return;

  const { context, master } = soundtrack;
  master.gain.setTargetAtTime(level, context.currentTime, 0.14);
  soundtrack.target = level;
}

if (typeof AudioContext === 'function') {
  soundButton.hidden = false;
  soundButton.addEventListener('click', async () => {
    if (soundEnabled) {
      soundEnabled = false;
    } else {
      soundButton.disabled = true;
      try {
        soundtrack ??= makeSoundtrack();
        await soundtrack.context.resume();
        soundEnabled = true;
      } catch {
        soundLabel.textContent = '环境声不可用';
        return;
      } finally {
        soundButton.disabled = false;
      }
    }

    soundButton.setAttribute('aria-pressed', String(soundEnabled));
    soundLabel.textContent = soundEnabled ? '关闭环境声' : '开启环境声';
    requestDraw();
  });
}

window.addEventListener('scroll', requestDraw, { passive: true });
window.addEventListener('resize', requestDraw);
window.addEventListener('pageshow', requestDraw);
reducedMotion.addEventListener('change', applyMotionPreference);
document.addEventListener('visibilitychange', () => {
  if (soundtrack && document.hidden) updateSoundLevel(0);
  requestDraw();
});

const viewportObserver = new IntersectionObserver(entries => {
  for (const entry of entries) entry.target.toggleAttribute('data-in-view', entry.isIntersecting);
});

document.querySelectorAll('[data-ambient-motion]').forEach(element => viewportObserver.observe(element));
applyMotionPreference();
