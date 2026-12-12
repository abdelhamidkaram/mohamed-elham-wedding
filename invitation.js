import { createMusic } from './music.js';
import { bindGallery } from './gallery.js?v=2';

const cover = document.querySelector('#cover');
const openingVideo = document.querySelector('#opening-video');
const opener = document.querySelector('#open-button');
const pearl = document.querySelector('#pearl');
const pearlContinue = document.querySelector('#pearl-continue');
const invitation = document.querySelector('#invitation');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const weddingStart = new Date(document.querySelector('#wedding-date').dateTime);
let openingTimeout;
let pearlTimeout;
const dissolveStart = 8.65;
const openingMedia = preloadOpening();

async function preloadOpening() {
  try {
    // The private Site returns the entire file for range requests. Safari can
    // seek inside this local copy without asking the server for byte ranges.
    const response = await fetch(openingVideo.dataset.src);
    if (!response.ok) throw new Error(`Opening video returned HTTP ${response.status}`);
    const clip = await response.blob();
    if (!cover.hidden) openingVideo.src = URL.createObjectURL(clip);
  } catch (videoError) {
    console.warn('Could not load the invitation opening video.', videoError);
  }
}

function showBlessing() {
  if (cover.hidden) return;
  clearTimeout(openingTimeout);
  openingVideo.pause();
  cover.hidden = true;
  if (openingVideo.hasAttribute('src')) {
    URL.revokeObjectURL(openingVideo.src);
    openingVideo.removeAttribute('src');
    openingVideo.load();
  }
  pearl.inert = false;
  pearl.classList.add('has-arrived');
  document.querySelector('#blessing-title').focus({ preventScroll: true });
}

function enterInvitation() {
  if (pearl.hidden) return;
  clearTimeout(pearlTimeout);
  pearl.hidden = true;
  invitation.inert = false;
  invitation.classList.add('is-open');
  document.querySelector('#couple').focus({ preventScroll: true });
  watchInvitationSections();
}

function dissolveBlessing() {
  if (reduceMotion.matches) {
    enterInvitation();
    return;
  }
  pearlContinue.disabled = true;
  invitation.classList.add('stage-entering');
  pearl.classList.add('is-dissolving');
  pearlTimeout = setTimeout(enterInvitation, 1000);
}

pearl.addEventListener('transitionend', (event) => {
  if (event.target === pearl && event.propertyName === 'opacity') enterInvitation();
});
pearlContinue.addEventListener('click', dissolveBlessing);

function dissolveCover() {
  if (cover.hidden || cover.classList.contains('is-dissolving')) return;
  clearTimeout(openingTimeout);
  cover.classList.add('is-dissolving');
  // Finish if the browser skips the transition event while the tab is hidden.
  openingTimeout = setTimeout(showBlessing, 1500);
}

function waitForVideoProgress() {
  clearTimeout(openingTimeout);
  openingTimeout = setTimeout(dissolveCover, 6000);
}

async function openEnvelope() {
  if (reduceMotion.matches) {
    showBlessing();
    return;
  }
  cover.classList.add('is-opening');
  opener.hidden = true;
  waitForVideoProgress();
  if (!openingVideo.hasAttribute('src')) await openingMedia;
  if (cover.hidden || cover.classList.contains('is-dissolving')) return;
  if (!openingVideo.hasAttribute('src')) {
    dissolveCover();
    return;
  }
  openingVideo.play().catch(dissolveCover);
}

openingVideo.addEventListener('timeupdate', () => {
  if (cover.hidden || cover.classList.contains('is-dissolving')) return;
  if (openingVideo.currentTime >= dissolveStart) dissolveCover();
  else if (cover.classList.contains('is-opening')) waitForVideoProgress();
});
openingVideo.addEventListener('ended', dissolveCover);
openingVideo.addEventListener('error', () => {
  if (cover.classList.contains('is-opening')) dissolveCover();
});
cover.addEventListener('transitionend', (event) => {
  if (event.target === cover && event.propertyName === 'opacity') showBlessing();
});
opener.addEventListener('click', openEnvelope);

function watchInvitationSections() {
  const sections = new IntersectionObserver((entries, observer) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      target.classList.add('in-view');
      observer.unobserve(target);
    }
  }, { threshold: 0.14 });
  document.querySelectorAll('.reveal').forEach((section) => sections.observe(section));
  const map = document.querySelector('[data-map]');
  map.src = map.dataset.map;
}

document.querySelector('.scroll-cue').addEventListener('click', (event) => {
  event.preventDefault();
  const memories = document.querySelector(event.currentTarget.hash);
  memories.focus({ preventScroll: true });
  memories.scrollIntoView({ behavior: reduceMotion.matches ? 'instant' : 'smooth' });
});

const countdownUnits = {
  days: { seconds: 86400 },
  hours: { seconds: 3600, modulus: 24 },
  minutes: { seconds: 60, modulus: 60 },
  seconds: { seconds: 1, modulus: 60 },
};
const countdownFields = [...document.querySelectorAll('[data-count]')];
const countdownNumber = new Intl.NumberFormat('ar-EG', { minimumIntegerDigits: 2, useGrouping: false });

function updateCountdown() {
  const secondsRemaining = Math.max(0, Math.ceil((weddingStart.getTime() - Date.now()) / 1000));
  for (const field of countdownFields) {
    const { seconds, modulus } = countdownUnits[field.dataset.count];
    const total = Math.floor(secondsRemaining / seconds);
    const display = countdownNumber.format(modulus ? total % modulus : total);
    if (field.textContent !== display) field.textContent = display;
  }
}

updateCountdown();
setInterval(updateCountdown, 1000);

function calendarTimestamp(date) {
  return date.toISOString().replace(/[-:]|\.\d{3}/g, '');
}

function downloadCalendarEvent() {
  const calendar = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Wedding Invitation//AR',
    'BEGIN:VEVENT', 'UID:20270121-mohamed-elham-wedding@invitation',
    `DTSTAMP:${calendarTimestamp(new Date())}`, `DTSTART:${calendarTimestamp(weddingStart)}`,
    'SUMMARY:زفاف محمد والهام',
    'LOCATION:فندق طيبة روز، مدينة نصر، القاهرة',
    `URL:${document.querySelector('#venue-map-link').href}`,
    'END:VEVENT', 'END:VCALENDAR', '',
  ].join('\r\n');
  const downloadUrl = URL.createObjectURL(new Blob([calendar], { type: 'text/calendar;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = downloadUrl;
  link.download = 'زفاف محمد والهام.ics';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
}

document.querySelector('#calendar-button').addEventListener('click', downloadCalendarEvent);

const music = createMusic();
const musicButton = document.querySelector('#music-button');
const musicStatus = document.querySelector('#music-status');
const memoryVideo = document.querySelector('#memory-video');
bindGallery(document.querySelector('#memories'), memoryVideo);

memoryVideo.addEventListener('play', () => {
  if (musicButton.getAttribute('aria-pressed') === 'true') musicButton.click();
});

function setMusicState(playing) {
  musicButton.setAttribute('aria-pressed', String(playing));
  musicButton.setAttribute('aria-label', playing ? 'إيقاف الموسيقى' : 'تشغيل الموسيقى');
}

musicButton.addEventListener('click', async () => {
  musicButton.disabled = true;
  musicStatus.textContent = '';
  try {
    const playing = musicButton.getAttribute('aria-pressed') === 'true';
    if (playing) {
      await music.pause();
    } else {
      memoryVideo.pause();
      await music.play();
    }
    setMusicState(!playing);
  } catch (audioError) {
    musicStatus.textContent = 'تعذّر تشغيل الموسيقى. يمكنك المحاولة مرة أخرى.';
    console.warn('Could not change invitation music state.', audioError);
  } finally {
    musicButton.disabled = false;
  }
});
