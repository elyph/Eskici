// Oyunun ses efektlerini ve müziğini sentezler (dış dosya/lisans yok). Çıktı: assets/sounds/*.wav
// Piksel sanata uysun diye 8-bit (kare/üçgen dalga) tını. Değiştirip `npm run make-sounds` çalıştır.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RATE = 22050;
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'sounds');

const hz = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

// tohumlu gürültü: betik her çalıştığında aynı dosyalar çıksın
let seed = 20261204;
const noise = () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 2 ** 31) - 1;

/** Dalga biçimleri. Kare dalga keskin olmasın diye biraz yumuşatılmış (ilk 3 tek harmonik). */
const WAVES = {
  square: (p) => Math.sin(p) + Math.sin(3 * p) / 3 + Math.sin(5 * p) / 5,
  triangle: (p) => (2 / Math.PI) * Math.asin(Math.sin(p)),
  pulse: (p) => Math.sin(p) + 0.5 * Math.sin(2 * p) + 0.33 * Math.sin(3 * p),
};

/** Notaları sırayla çalar. f: Hz (ya da to ile kayan), d: saniye, v: ses. */
function synth(notes, { volume = 0.3, tail = 0.04, wave = 'square', decay = 0.6 } = {}) {
  const total = notes.reduce((n, x) => n + x.d, 0) + tail;
  const buf = new Float32Array(Math.ceil(total * RATE));
  let t0 = 0;
  for (const { f, to = f, d, v = 1, w = wave } of notes) {
    const n = Math.floor((d + tail) * RATE);
    const start = Math.floor(t0 * RATE);
    let phase = 0;
    for (let i = 0; i < n && start + i < buf.length; i++) {
      const t = i / RATE;
      const freq = f + (to - f) * Math.min(1, t / d);
      phase += (2 * Math.PI * freq) / RATE;
      const env = Math.min(1, t / 0.004) * Math.exp(-t / (d * decay));
      buf[start + i] += WAVES[w](phase) * env * v * volume;
    }
    t0 += d;
  }
  return buf;
}

/** Gürültü patlaması (toz, tokmak vuruşu). lowpass: 0–1 arası yumuşatma */
function burst(d, { volume = 0.3, lowpass = 0.2, decay = 0.3 } = {}) {
  const buf = new Float32Array(Math.ceil(d * RATE));
  let y = 0;
  for (let i = 0; i < buf.length; i++) {
    const t = i / RATE;
    y += lowpass * (noise() - y);
    buf[i] = y * Math.exp(-t / (d * decay)) * volume * 3;
  }
  return buf;
}

function mix(...parts) {
  const len = Math.max(...parts.map((p) => p.length));
  const out = new Float32Array(len);
  for (const p of parts) for (let i = 0; i < p.length; i++) out[i] += p[i];
  return out;
}

function wav(samples) {
  const data = Buffer.alloc(samples.length * 2);
  samples.forEach((x, i) => data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, x)) * 32767), i * 2));
  const h = Buffer.alloc(44);
  h.write('RIFF', 0);
  h.writeUInt32LE(36 + data.length, 4);
  h.write('WAVE', 8);
  h.write('fmt ', 12);
  h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20); // PCM
  h.writeUInt16LE(1, 22); // mono
  h.writeUInt32LE(RATE, 24);
  h.writeUInt32LE(RATE * 2, 28);
  h.writeUInt16LE(2, 32);
  h.writeUInt16LE(16, 34);
  h.write('data', 36);
  h.writeUInt32LE(data.length, 40);
  return Buffer.concat([h, data]);
}

const SOUNDS = {
  // kısa tık: butonlar
  tap: synth([{ f: 1200, d: 0.025 }], { volume: 0.12, tail: 0.01, wave: 'pulse' }),
  // alım: para çıkışı (aşağı inen iki nota)
  buy: synth([{ f: hz(79), d: 0.05 }, { f: hz(72), d: 0.1 }], { volume: 0.2 }),
  // satış: yazar kasa "çın çın"
  coin: synth([{ f: hz(83), d: 0.06 }, { f: hz(88), d: 0.22 }], { volume: 0.25 }),
  // lupa: toz üfleme
  dust: mix(burst(0.28, { volume: 0.12, lowpass: 0.08, decay: 0.5 }), synth([{ f: 500, to: 1400, d: 0.2 }], { volume: 0.05, wave: 'triangle' })),
  // hazine: yükselen pırıltı arpeji
  gem: synth(
    [72, 76, 79, 84, 88, 91, 96].map((m, i) => ({ f: hz(m), d: i === 6 ? 0.35 : 0.05 })),
    { volume: 0.2, wave: 'triangle' },
  ),
  // replika ya da kızgın müşteri: inen vızıltı
  bad: synth([{ f: 220, to: 140, d: 0.3 }], { volume: 0.2, wave: 'square', decay: 1 }),
  // müzayede tokmağı: tok vuruş
  gavel: mix(burst(0.12, { volume: 0.35, lowpass: 0.35, decay: 0.15 }), synth([{ f: 150, to: 90, d: 0.12 }], { volume: 0.35, wave: 'triangle' })),
  // hedef, taşınma, müzayede kazanma: kısa fanfar (hicaz kokulu)
  goal: synth(
    [
      { f: hz(62), d: 0.09 },
      { f: hz(66), d: 0.09 },
      { f: hz(69), d: 0.09 },
      { f: hz(74), d: 0.4 },
    ],
    { volume: 0.22 },
  ),
};

// ---------- müzik: Hicaz makamında 8-bit pazar döngüsü ----------
// Re hicaz: Re Mi♭ Fa# Sol La Si♭ Do Re. 96 BPM, 8 ölçü (20 sn), dikişsiz döngü.
function musicLoop() {
  const bpm = 96;
  const beat = 60 / bpm;
  const bars = 8;
  const len = Math.round(bars * 4 * beat * RATE);
  const buf = new Float32Array(len);
  const add = (start, dur, f, vol, wave = 'square') => {
    const n = Math.floor((dur + 0.05) * RATE);
    const s0 = Math.floor(start * RATE);
    let phase = 0;
    for (let i = 0; i < n; i++) {
      const t = i / RATE;
      phase += (2 * Math.PI * f) / RATE;
      const env = Math.min(1, t / 0.006) * (t < dur ? 1 - 0.35 * (t / dur) : Math.max(0, 1 - (t - dur) / 0.05));
      buf[(s0 + i) % len] += WAVES[wave](phase) * env * vol;
    }
  };
  const S = [62, 63, 66, 67, 69, 70, 72, 74, 75, 78, 79, 81]; // hicaz dizisi (iki oktav)
  // davul ritmi (darbuka hissi): düm .. tek tek düm tek
  const drum = (at, kind) => {
    const s0 = Math.floor(at * RATE);
    const d = kind === 'dum' ? 0.12 : 0.05;
    let y = 0;
    for (let i = 0; i < d * RATE; i++) {
      const t = i / RATE;
      y += (kind === 'dum' ? 0.08 : 0.5) * (noise() - y);
      const body = kind === 'dum' ? Math.sin(2 * Math.PI * (110 - 300 * t) * t) * 0.5 : 0;
      buf[(s0 + i) % len] += (y * 2 + body) * Math.exp(-t / (d * 0.4)) * 0.09;
    }
  };
  for (let b = 0; b < bars; b++) {
    const t0 = b * 4 * beat;
    [[0, 'dum'], [1.5, 'tek'], [2, 'tek'], [2.5, 'dum'], [3, 'tek']].forEach(([at, k]) => drum(t0 + at * beat, k));
    // bas: Re ve La arasında gidip gelir, 5–6. ölçüde Sol'e çıkar
    const root = b === 4 || b === 5 ? 55 : 50;
    add(t0, beat * 0.9, hz(root), 0.07, 'triangle');
    add(t0 + 2 * beat, beat * 0.9, hz(root + 7), 0.06, 'triangle');
  }
  // melodi: [vuruş, dizideki derece, süre]; ikinci yarı bir oktav kayar
  const phrase = [
    [0, 4, 1], [1, 5, 0.5], [1.5, 4, 0.5], [2, 3, 0.5], [2.5, 2, 0.5], [3, 1, 1],
    [4, 2, 0.5], [4.5, 3, 0.5], [5, 4, 1], [6, 2, 0.5], [6.5, 1, 0.5], [7, 0, 1],
    [8, 4, 0.5], [8.5, 6, 0.5], [9, 7, 1], [10, 6, 0.5], [10.5, 5, 0.5], [11, 4, 1],
    [12, 3, 0.5], [12.5, 2, 0.5], [13, 1, 0.5], [13.5, 2, 0.5], [14, 0, 2],
  ];
  for (let turn = 0; turn < 2; turn++)
    for (const [at, deg, d] of phrase) add((turn * 16 + at) * beat, d * beat * 0.85, hz(S[deg + turn * 2]), 0.045, 'pulse');
  const peak = buf.reduce((m, x) => Math.max(m, Math.abs(x)), 0);
  for (let i = 0; i < len; i++) buf[i] = (buf[i] / peak) * 0.55;
  return buf;
}

mkdirSync(OUT, { recursive: true });
const music = musicLoop();
writeFileSync(join(OUT, 'music.wav'), wav(music));
console.log('music', `${(music.length / RATE).toFixed(1)} sn (döngü)`);
for (const [name, s] of Object.entries(SOUNDS)) {
  writeFileSync(join(OUT, `${name}.wav`), wav(s));
  console.log(name, `${(s.length / RATE).toFixed(2)} sn`);
}
