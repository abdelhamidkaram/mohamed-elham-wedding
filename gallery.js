const arabicNumber = new Intl.NumberFormat('ar-EG');

function createPicker(slide, position, onSelect) {
  const media = slide.querySelector('.gallery-media');
  const isVideo = media instanceof HTMLVideoElement;
  const thumbnail = isVideo ? media.poster : media.src;
  const picker = document.createElement('button');
  const preview = document.createElement('img');
  const itemNumber = arabicNumber.format(position + 1);

  picker.className = isVideo ? 'gallery-pick gallery-video-pick' : 'gallery-pick';
  picker.type = 'button';
  picker.setAttribute('aria-label', `${itemNumber}، ${slide.dataset.caption}`);
  preview.src = thumbnail;
  preview.loading = 'lazy';
  preview.alt = '';
  picker.append(preview);
  picker.addEventListener('click', onSelect);
  slide.style.setProperty('--gallery-still', `url("${thumbnail}")`);
  return picker;
}

function bindSwipe(viewport, move) {
  let swipe;
  viewport.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0 || event.target.closest('button, video[controls]')) return;
    swipe = { id: event.pointerId, x: event.clientX, y: event.clientY };
    viewport.setPointerCapture(event.pointerId);
  });
  viewport.addEventListener('pointerup', (event) => {
    if (swipe?.id !== event.pointerId) return;
    const deltaX = event.clientX - swipe.x;
    const deltaY = event.clientY - swipe.y;
    swipe = undefined;
    if (Math.abs(deltaX) < 38 || Math.abs(deltaX) < Math.abs(deltaY) * 1.2) return;
    move(deltaX > 0 ? 1 : -1);
  });
  viewport.addEventListener('lostpointercapture', () => { swipe = undefined; });
}

async function loadVideo(video) {
  if (video.hasAttribute('src')) return;
  // The local and private servers may return a full file for range requests.
  const response = await fetch(video.dataset.src);
  if (!response.ok) throw new Error(`Gallery video returned HTTP ${response.status}`);
  video.src = URL.createObjectURL(await response.blob());
}

async function playVideo(video, playButton, status) {
  playButton.disabled = true;
  playButton.textContent = 'جارٍ تجهيز الفيديو…';
  status.textContent = '';
  try {
    await loadVideo(video);
    if (video.closest('.gallery-slide').inert) return;
    video.controls = true;
    video.removeAttribute('aria-hidden');
    playButton.hidden = true;
    video.focus({ preventScroll: true });
    await video.play();
  } catch (videoError) {
    if (videoError.name !== 'AbortError') {
      status.textContent = video.controls ? 'اضغط تشغيل في مشغّل الفيديو للمشاهدة.' : 'تعذّر تحميل الفيديو. حاول مرة أخرى.';
      console.warn('Could not start the invitation gallery video.', videoError);
    }
  } finally {
    playButton.textContent = 'تشغيل الفيديو';
    playButton.disabled = false;
  }
}

export function bindGallery(gallery, video) {
  const viewport = gallery.querySelector('.gallery-viewport');
  const slides = [...viewport.querySelectorAll('.gallery-slide')];
  const pickerTray = gallery.querySelector('.gallery-picks');
  const count = gallery.querySelector('.gallery-count');
  const status = gallery.querySelector('.gallery-status');
  const total = arabicNumber.format(slides.length);
  let current = 0;

  const picks = slides.map((slide, index) => createPicker(slide, index, () => {
    select(index, index > current ? 1 : -1);
  }));
  pickerTray.append(...picks);
  picks[0].setAttribute('aria-current', 'true');

  function select(next, direction) {
    if (next === current) return;
    video.pause();
    gallery.dataset.direction = direction > 0 ? 'next' : 'previous';
    slides[current].classList.remove('is-current');
    slides[current].inert = true;
    picks[current].removeAttribute('aria-current');
    current = next;
    slides[current].classList.add('is-current');
    slides[current].inert = false;
    picks[current].setAttribute('aria-current', 'true');
    const position = arabicNumber.format(current + 1);
    count.textContent = `${position} من ${total}`;
    status.textContent = `${slides[current].dataset.caption}، ${position} من ${total}`;
  }

  function move(direction) {
    select((current + direction + slides.length) % slides.length, direction);
  }

  bindSwipe(viewport, move);
  gallery.querySelector('.gallery-prev').addEventListener('click', () => move(-1));
  gallery.querySelector('.gallery-next').addEventListener('click', () => move(1));
  gallery.addEventListener('keydown', (event) => {
    if (event.target === video || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    move(event.key === 'ArrowLeft' ? 1 : -1);
  });

  const playButton = gallery.querySelector('.gallery-play');
  const videoStatus = gallery.querySelector('.gallery-video-status');
  playButton.addEventListener('click', () => playVideo(video, playButton, videoStatus));
}
