// --- DAHİLİ SES SENTEZLEYİCİ VE ORTAM SESİ (Web Audio API) ---
const AudioCtx = window.AudioContext || window.webkitAudioContext;
let audioCtx = null;
let ambientStarted = false;
let isMuted = false;
let ambientGain = null;
function toggleSound() {
  isMuted = !isMuted;
  if (ambientGain) ambientGain.gain.value = isMuted ? 0 : 0.018;
  const btn = document.getElementById("sound-btn");
  if (btn) btn.textContent = isMuted ? "🔇 Sessiz" : "🔊 Ses";
}

function playTone(freq, type = 'sine', dur = 0.15, vol = 0.12) {
  if (isMuted) return;
  try {
    if (!audioCtx) audioCtx = new AudioCtx();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(vol, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.start(); osc.stop(audioCtx.currentTime + dur + 0.02);
    osc.onended = () => { try { osc.disconnect(); gain.disconnect(); } catch {} };
  } catch {}
}

function startAmbientAudio() {
  if (ambientStarted) return;
  ambientStarted = true;
  try {
    if (!audioCtx) audioCtx = new AudioCtx();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    // Çok kısık rüzgar hışırtısı
    const bufSize = audioCtx.sampleRate * 2;
    const buf = audioCtx.createBuffer(1, bufSize, audioCtx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1) * 0.5;
    const noise = audioCtx.createBufferSource();
    noise.buffer = buf; noise.loop = true;
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 320;
    const gain = audioCtx.createGain(); gain.gain.value = isMuted ? 0 : 0.018; ambientGain = gain;
    noise.connect(filter); filter.connect(gain); gain.connect(audioCtx.destination);
    noise.start();

    // Gündüz kuş, gece cırcır böceği
    setInterval(() => {
      if (!myId || document.hidden || Math.random() > 0.45) return;
      if (!isNight) {
        const f = 2200 + Math.random() * 900;
        playTone(f, 'sine', 0.08, 0.02);
        setTimeout(() => playTone(f + 350, 'sine', 0.1, 0.018), 90);
      } else {
        playTone(4200, 'sine', 0.05, 0.012);
        setTimeout(() => playTone(4200, 'sine', 0.05, 0.012), 70);
      }
    }, 3200);
  } catch {}
}

function playFxSound(fx) {
  if (fx === 'shoot') { playTone(760, 'sawtooth', 0.14, 0.1); setTimeout(() => playTone(320, 'sawtooth', 0.12, 0.08), 50); }
  if (fx === 'slow_hit') playTone(220, 'triangle', 0.25, 0.15);
  if (fx === 'spot') { playTone(880, 'square', 0.12, 0.12); setTimeout(() => playTone(1100, 'square', 0.18, 0.12), 110); }
  if (fx === 'decoy_bust') { playTone(520, 'triangle', 0.1, 0.15); setTimeout(() => playTone(380, 'triangle', 0.1, 0.15), 90); setTimeout(() => playTone(620, 'triangle', 0.15, 0.15), 180); }
  if (fx === 'lightning') playTone(110, 'sawtooth', 0.45, 0.2);
  if (fx === 'confetti' || fx === 'coin') { playTone(660, 'sine', 0.1, 0.12); setTimeout(() => playTone(990, 'sine', 0.16, 0.12), 80); }
  if (fx === 'smoke' || fx === 'invis') playTone(260, 'sine', 0.25, 0.1);
  if (fx === 'ufo') { playTone(280, 'sine', 0.2, 0.14); setTimeout(() => playTone(440, 'sine', 0.25, 0.14), 120); setTimeout(() => playTone(660, 'sine', 0.3, 0.12), 260); }
  if (fx === 'start_seek') { playTone(523, 'triangle', 0.14, 0.16); setTimeout(() => playTone(659, 'triangle', 0.14, 0.16), 130); setTimeout(() => playTone(784, 'triangle', 0.28, 0.18), 260); }
  if (fx === 'canak_comlek') { playTone(95, 'sawtooth', 0.55, 0.24); setTimeout(() => playTone(160, 'square', 0.3, 0.18), 90); setTimeout(() => playTone(75, 'sawtooth', 0.45, 0.22), 200); }
  if (fx === 'throw_stone') { playTone(460, 'triangle', 0.09, 0.12); setTimeout(() => playTone(260, 'sine', 0.11, 0.09), 45); }
  if (fx === 'knockdown') { playTone(120, 'sawtooth', 0.26, 0.2); setTimeout(() => playTone(85, 'triangle', 0.3, 0.18), 70); setTimeout(() => playTone(520, 'sine', 0.15, 0.09), 140); }
  if (fx === 'trap_place') { playTone(320, 'square', 0.08, 0.1); setTimeout(() => playTone(480, 'square', 0.09, 0.09), 65); }
  if (fx === 'trap_snap') { playTone(180, 'sawtooth', 0.22, 0.22); setTimeout(() => playTone(680, 'square', 0.14, 0.14), 60); setTimeout(() => playTone(520, 'square', 0.16, 0.14), 140); }
}

