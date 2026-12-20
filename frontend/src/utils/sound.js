// Tiny WebAudio tones so no audio assets are needed.
let ctx;
const audio = () => (ctx ||= new (window.AudioContext || window.webkitAudioContext)());

function tone(freq, start, dur, gain = 0.08) {
  const c = audio();
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = 'sine';
  o.frequency.value = freq;
  g.gain.setValueAtTime(gain, c.currentTime + start);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + start + dur);
  o.connect(g).connect(c.destination);
  o.start(c.currentTime + start);
  o.stop(c.currentTime + start + dur);
}

export function playMessageSound() {
  try {
    tone(880, 0, 0.12);
    tone(1320, 0.08, 0.15);
  } catch { /* audio blocked until user gesture */ }
}

export function startRingtone(outgoing = false) {
  const play = () => {
    try {
      if (outgoing) tone(440, 0, 0.9, 0.05);
      else { tone(660, 0, 0.25); tone(880, 0.3, 0.25); tone(660, 0.6, 0.25); }
    } catch { /* ignore */ }
  };
  play();
  const id = setInterval(play, outgoing ? 3000 : 2000);
  return () => clearInterval(id);
}
