const chords = [
  [45, 52, 60, 64, 69, 72, 71, 64],
  [41, 48, 57, 60, 65, 69, 67, 60],
  [48, 55, 60, 64, 67, 72, 71, 67],
  [43, 50, 55, 59, 62, 67, 69, 71],
];
const barLength = 3.4;

function playNote(context, output, note, time) {
  const envelope = context.createGain();
  envelope.gain.setValueAtTime(0.0001, time);
  envelope.gain.exponentialRampToValueAtTime(note < 55 ? 0.13 : 0.08, time + 0.018);
  envelope.gain.exponentialRampToValueAtTime(0.0001, time + 2.8);
  envelope.connect(output);

  const frequency = 440 * 2 ** ((note - 69) / 12);
  const tone = context.createOscillator();
  tone.type = note < 55 ? 'sine' : 'triangle';
  tone.frequency.value = frequency;
  tone.connect(envelope);
  tone.start(time);
  tone.stop(time + 2.8);
  tone.addEventListener('ended', () => envelope.disconnect(), { once: true });
}

export function createMusic() {
  let context;
  let output;
  let scheduler;
  let nextBar;
  let chordIndex = 0;

  function scheduleBar() {
    if (nextBar < context.currentTime) nextBar = context.currentTime + 0.04;
    if (nextBar > context.currentTime + 0.22) return;
    chords[chordIndex].forEach((note, index) => {
      playNote(context, output, note, nextBar + index * barLength / 8);
    });
    chordIndex = (chordIndex + 1) % chords.length;
    nextBar += barLength;
  }

  async function play() {
    if (!context) {
      context = new AudioContext();
      output = context.createGain();
      output.gain.value = 0.4;
      output.connect(context.destination);
      nextBar = 0.04;
    }
    await context.resume();
    scheduleBar();
    scheduler = setInterval(scheduleBar, 130);
  }

  async function pause() {
    await context.suspend();
    clearInterval(scheduler);
  }

  return { play, pause };
}
