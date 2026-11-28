// All sound is synthesized with WebAudio: no audio files, nothing fetched. A gobble is
// a burst of fast descending square-wave blips; the music is a quiet plucked melody
// over a soft bass, scheduled a little ahead of time so it never stutters.

const MELODY = [
  // [midi note, beats] — a cheerful farmyard lope in C major.
  [72, 1], [76, 1], [79, 1], [76, 1], [81, 2], [79, 1], [76, 1], [74, 1],
  [72, 1], [74, 1], [76, 1], [79, 1], [77, 2], [76, 1], [74, 1], [72, 2],
  [67, 1], [72, 1], [74, 1], [76, 1], [79, 1], [76, 1], [74, 1], [72, 2],
];
const BASS = [48, 48, 55, 48, 53, 55, 48, 48, 45, 48, 55, 53, 48, 55, 48, 48];
const BEAT_SECONDS = 0.21;

function midiToFrequency(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function createAudio() {
  let context = null;
  let master = null;
  let musicGain = null;
  let muted = false;
  let musicTimer = null;
  let nextNoteTime = 0;
  let noteIndex = 0;

  function ensure() {
    if (context) {
      if (context.state === 'suspended') void context.resume();
      return context;
    }
    const AudioContext = window.AudioContext ?? window.webkitAudioContext;
    if (!AudioContext) return null;
    context = new AudioContext();
    master = context.createGain();
    master.gain.value = muted ? 0 : 0.9;
    master.connect(context.destination);
    musicGain = context.createGain();
    musicGain.gain.value = 0.16;
    musicGain.connect(master);
    return context;
  }

  /** Call from any user gesture: browsers only let sound start after one. */
  function unlock() {
    ensure();
  }

  function tone({ frequency, endFrequency, type = 'sine', at = 0, duration = 0.15, volume = 0.3, into = null }) {
    const ctx = ensure();
    if (!ctx) return;
    const start = ctx.currentTime + at;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    if (endFrequency !== undefined) oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, endFrequency), start + duration);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    oscillator.connect(gain);
    gain.connect(into ?? master);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.05);
  }

  function gobble() {
    // Six quick "gob-bob-bob" blips, each sliding down.
    for (let index = 0; index < 6; index += 1) {
      tone({ frequency: 340 - index * 28, endFrequency: 170 - index * 12, type: 'square', at: index * 0.07, duration: 0.09, volume: 0.16 });
    }
  }

  function jump() {
    tone({ frequency: 280, endFrequency: 620, type: 'sine', duration: 0.16, volume: 0.22 });
  }

  function slide() {
    tone({ frequency: 900, endFrequency: 320, type: 'triangle', duration: 0.12, volume: 0.14 });
  }

  function pickup(golden) {
    tone({ frequency: golden ? 880 : 660, type: 'sine', duration: 0.1, volume: 0.22 });
    tone({ frequency: golden ? 1320 : 990, type: 'sine', at: 0.07, duration: 0.14, volume: 0.22 });
    if (golden) tone({ frequency: 1760, type: 'sine', at: 0.14, duration: 0.18, volume: 0.18 });
  }

  function hit() {
    tone({ frequency: 180, endFrequency: 60, type: 'sawtooth', duration: 0.25, volume: 0.3 });
    tone({ frequency: 90, endFrequency: 40, type: 'square', duration: 0.3, volume: 0.2 });
  }

  function win() {
    // A little fanfare: C E G C, each note ringing.
    [72, 76, 79, 84].forEach((note, index) => {
      tone({ frequency: midiToFrequency(note), type: 'triangle', at: index * 0.13, duration: 0.5, volume: 0.26 });
    });
    tone({ frequency: midiToFrequency(88), type: 'triangle', at: 0.55, duration: 0.8, volume: 0.22 });
  }

  function lose() {
    // Three sad descending notes.
    [62, 58, 55].forEach((note, index) => {
      tone({ frequency: midiToFrequency(note), type: 'triangle', at: index * 0.22, duration: 0.4, volume: 0.24 });
    });
  }

  function scheduleMusic() {
    const ctx = ensure();
    if (!ctx) return;
    while (nextNoteTime < ctx.currentTime + 0.35) {
      const [note, beats] = MELODY[noteIndex % MELODY.length];
      const bass = BASS[noteIndex % BASS.length];
      const when = Math.max(nextNoteTime, ctx.currentTime);
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      oscillator.type = 'triangle';
      oscillator.frequency.value = midiToFrequency(note);
      gain.gain.setValueAtTime(0, when);
      gain.gain.linearRampToValueAtTime(1, when + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, when + BEAT_SECONDS * beats * 0.95);
      oscillator.connect(gain);
      gain.connect(musicGain);
      oscillator.start(when);
      oscillator.stop(when + BEAT_SECONDS * beats);
      const bassOscillator = ctx.createOscillator();
      const bassGain = ctx.createGain();
      bassOscillator.type = 'sine';
      bassOscillator.frequency.value = midiToFrequency(bass);
      bassGain.gain.setValueAtTime(0, when);
      bassGain.gain.linearRampToValueAtTime(0.7, when + 0.02);
      bassGain.gain.exponentialRampToValueAtTime(0.001, when + BEAT_SECONDS * beats * 0.9);
      bassOscillator.connect(bassGain);
      bassGain.connect(musicGain);
      bassOscillator.start(when);
      bassOscillator.stop(when + BEAT_SECONDS * beats);
      nextNoteTime = when + BEAT_SECONDS * beats;
      noteIndex += 1;
    }
  }

  function startMusic() {
    const ctx = ensure();
    if (!ctx || musicTimer !== null) return;
    nextNoteTime = ctx.currentTime + 0.1;
    noteIndex = 0;
    musicTimer = window.setInterval(scheduleMusic, 120);
  }

  function stopMusic() {
    if (musicTimer !== null) {
      window.clearInterval(musicTimer);
      musicTimer = null;
    }
  }

  function setMuted(value) {
    muted = value;
    if (master) master.gain.value = muted ? 0 : 0.9;
  }

  function isMuted() {
    return muted;
  }

  return { unlock, gobble, jump, slide, pickup, hit, win, lose, startMusic, stopMusic, setMuted, isMuted };
}
