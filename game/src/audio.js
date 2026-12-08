// WebAudio synth — no audio files. Lazily created on first user gesture.
export function createAudio() {
  let ac = null;
  let muted = false;
  function ctx() {
    if (!ac) {
      try {
        ac = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        return null;
      }
    }
    if (ac && ac.state === 'suspended') ac.resume();
    return ac;
  }
  function tone(freq, dur, type, vol, when = 0) {
    const c = ctx();
    if (!c || muted) return;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type || 'sine';
    o.frequency.value = freq;
    g.gain.setValueAtTime(vol || 0.12, c.currentTime + when);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + when + dur);
    o.connect(g);
    g.connect(c.destination);
    o.start(c.currentTime + when);
    o.stop(c.currentTime + when + dur + 0.02);
  }
  function noise(dur, vol, when = 0) {
    const c = ctx();
    if (!c || muted) return;
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const g = c.createGain();
    g.gain.value = vol || 0.2;
    const f = c.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 900;
    src.connect(f);
    f.connect(g);
    g.connect(c.destination);
    src.start(c.currentTime + when);
  }
  return {
    play(name) {
      if (muted) return;
      if (name === 'pass' || name === 'shoot') tone(name === 'shoot' ? 180 : 240, 0.08, 'triangle', 0.14);
      else if (name === 'tackle') noise(0.08, 0.16);
      else if (name === 'catch' || name === 'parry') tone(320, 0.1, 'sine', 0.12);
      else if (name === 'goal') {
        noise(0.7, 0.22);
        tone(523, 0.25, 'triangle', 0.12, 0);
        tone(659, 0.25, 'triangle', 0.12, 0.08);
        tone(784, 0.4, 'triangle', 0.14, 0.16);
      } else if (name === 'whistle') {
        tone(2200, 0.18, 'square', 0.05);
        tone(2200, 0.18, 'square', 0.05, 0.22);
      } else if (name === 'whistleLong') {
        tone(2200, 0.7, 'square', 0.05);
      }
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
  };
}
