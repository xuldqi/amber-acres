// Small synthesised sounds for Amber Acres: no audio files, just a few oscillator blips
// through the Web Audio API, started on the first click or key press (browsers block sound
// before any gesture). M toggles mute.

const NOTES = {
  till: [110, 90],
  plant: [330, 420],
  water: [520, 640, 760],
  harvest: [523, 659, 784],
  coin: [880, 1174],
  error: [160],
  sleep: [392, 330, 262],
  win: [523, 659, 784, 1046],
};

export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context) return context;
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    } catch {
      context = null;
    }
    return context;
  }

  /** Call from any gesture so later sounds are allowed to play. */
  function unlock() {
    const audio = ensure();
    if (audio && audio.state === 'suspended') audio.resume().catch(() => {});
  }

  function play(name) {
    if (muted) return;
    const audio = ensure();
    if (!audio) return;
    const notes = NOTES[name] ?? NOTES.error;
    notes.forEach((frequency, index) => {
      const start = audio.currentTime + index * 0.07;
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      oscillator.type = name === 'water' ? 'sine' : 'triangle';
      oscillator.frequency.setValueAtTime(frequency, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.12, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.16);
      oscillator.connect(gain).connect(audio.destination);
      oscillator.start(start);
      oscillator.stop(start + 0.2);
    });
  }

  function toggleMute() {
    muted = !muted;
    return muted;
  }

  return { play, unlock, toggleMute, isMuted: () => muted };
}
