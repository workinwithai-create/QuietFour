const CDN = "https://cdn.jsdelivr.net/gh/workinwithai-create/PreEight@d58301e4a494555f411a2afbc448b724136eee76/public/samples";
const LOOKAHEAD_MS = 25;
const SCHEDULE_AHEAD = 0.12;
const STEPS = 16;
const POCKET = 8;
const QUIET = 4;

const recipes = [
  { id:"hats-off", name:"Hats off", blurb:"Hats die. Kick and snare stay sparse. Quiet under the air." },
  { id:"pedal-hold", name:"Pedal hold", blurb:"Bass holds the tonic. Piano one note. Kit almost gone." },
  { id:"one-chair", name:"One chair", blurb:"Only nylon or violin. Everything else mutes." },
  { id:"half-pocket", name:"Half pocket", blurb:"Half-time feel. Hats off. Bass on 1 and 3." },
  { id:"stop-air", name:"Stop air", blurb:"Two hits then silence. Air for the slam." },
  { id:"violin-hold", name:"Violin hold", blurb:"Violin sustains the third. Kit whispers." },
  { id:"brass-whisper", name:"Brass whisper", blurb:"Trumpet one soft note. Then air." },
  { id:"kit-whisper", name:"Kit whisper", blurb:"Soft hats only. No kick. No snare." }
];

function bar(symbol, piano, guitar, bass) { return { symbol, piano, guitar, bass }; }

const grooves = [
  { id:"amber", name:"Amber Walk", bpm:98, key:"A minor",
    pocket:[bar("Am",[45,48,52,57],[45,52,57],33),bar("F",[41,45,48,53],[41,48,53],41),bar("C",[48,52,55,60],[48,52,55],36),bar("G",[43,47,50,55],[43,47,50],31),bar("Am",[45,48,52,57],[45,52,57],33),bar("F",[41,45,48,53],[41,48,53],41),bar("C",[48,52,55,60],[48,52,55],36),bar("G",[43,47,50,55],[43,47,50],31)],
    quiet:[bar("Am",[45,48,52,57],[45,52,57],33),bar("Am",[45,48,52,57],[45,52,57],33),bar("Am",[45,48,52,57],[45,52,57],33),bar("Am",[45,48,52,57],[45,52,57],33)] },
  { id:"porch", name:"Porch Climb", bpm:86, key:"E major",
    pocket:[bar("E",[40,44,47,52],[40,47,52],28),bar("B",[35,39,42,47],[35,42,47],23),bar("C#m",[44,47,51,56],[44,51,56],32),bar("A",[33,37,40,45],[33,40,45],33),bar("E",[40,44,47,52],[40,47,52],28),bar("B",[35,39,42,47],[35,42,47],23),bar("C#m",[44,47,51,56],[44,51,56],32),bar("A",[33,37,40,45],[33,40,45],33)],
    quiet:[bar("E",[40,44,47,52],[40,47,52],28),bar("E",[40,44,47,52],[40,47,52],28),bar("E",[40,44,47,52],[40,47,52],28),bar("E",[40,44,47,52],[40,47,52],28)] },
  { id:"fold", name:"Fold Radio", bpm:104, key:"D minor",
    pocket:[bar("Dm",[38,41,45,50],[38,45,50],26),bar("Bb",[34,38,41,46],[34,41,46],34),bar("F",[41,45,48,53],[41,48,53],29),bar("C",[36,40,43,48],[36,43,48],24),bar("Dm",[38,41,45,50],[38,45,50],26),bar("Bb",[34,38,41,46],[34,41,46],34),bar("F",[41,45,48,53],[41,48,53],29),bar("C",[36,40,43,48],[36,43,48],24)],
    quiet:[bar("Dm",[38,41,45,50],[38,45,50],26),bar("Dm",[38,41,45,50],[38,45,50],26),bar("Dm",[38,41,45,50],[38,45,50],26),bar("Dm",[38,41,45,50],[38,45,50],26)] }
];

const state = {
  groove: grooves[0],
  recipe: recipes[0],
  playing: false,
  mode: null,
  bpm: 98,
  key: "A minor",
  bars: 12,
  step: 0,
  nextStepTime: 0,
  activeSources: []
};

let ctx, master, compressor, buffers = {}, rawBuffers = {};
let timerId = null;
let rafId = null;

const SAMPLE_FILES = [
  ["kick","drums/kick.mp3"],["snare","drums/snare.mp3"],["hat","drums/hihat.mp3"],["crash","drums/crash.mp3"],
  ["pC3","piano/C3.mp3"],["pC4","piano/C4.mp3"],["pA3","piano/A3.mp3"],
  ["bE1","bass/E1.mp3"],["bA1","bass/A1.mp3"],["bC2","bass/C2.mp3"],
  ["gE2","guitar/E2.mp3"],["gA2","guitar/A2.mp3"],["gE3","guitar/E3.mp3"],
  ["tC4","trumpet/C4.mp3"],["vA3","violin/A3.mp3"]
];

async function load() {
  if (ctx) return;
  ctx = new AudioContext();
  compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -12;
  compressor.knee.value = 6;
  compressor.ratio.value = 8;
  compressor.attack.value = 0.003;
  compressor.release.value = 0.25;
  master = ctx.createGain();
  master.gain.value = 0.7;
  master.connect(compressor);
  compressor.connect(ctx.destination);
  let n = 0;
  const missing = [];
  for (const [k, path] of SAMPLE_FILES) {
    try {
      const r = await fetch(`${CDN}/${path}`);
      if (!r.ok) throw new Error(r.status);
      const ab = await r.arrayBuffer();
      rawBuffers[k] = ab;
      buffers[k] = await ctx.decodeAudioData(ab.slice(0));
    } catch (e) {
      missing.push(k);
      console.warn(k, e);
    }
    n++;
    document.getElementById("status").textContent = `Seating chairs ${n}/${SAMPLE_FILES.length}`;
  }
  if (missing.length) {
    document.getElementById("status").textContent = `Missing instruments: ${missing.join(", ")}. Cannot play.`;
    return false;
  }
  document.getElementById("status").textContent = "Chairs seated · live FluidR3 + kit";
  document.getElementById("tap").classList.add("hide");
  return true;
}

function playBuf(name, when, rate = 1, gain = 0.4, duration = 0.2) {
  const b = buffers[name];
  if (!b || !ctx) return null;
  const src = ctx.createBufferSource();
  src.buffer = b;
  src.playbackRate.value = Math.max(0.5, Math.min(2, rate));
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, when);
  g.gain.linearRampToValueAtTime(gain, when + 0.01);
  g.gain.setValueAtTime(gain, when + duration - 0.02);
  g.gain.linearRampToValueAtTime(0, when + duration);
  src.connect(g);
  g.connect(master);
  src.start(when);
  src.stop(when + duration + 0.05);
  state.activeSources.push(src);
  src.onended = () => {
    const i = state.activeSources.indexOf(src);
    if (i >= 0) state.activeSources.splice(i, 1);
  };
  return src;
}

function rateFromMidi(midi, baseMidi) {
  const sem = midi - baseMidi;
  if (Math.abs(sem) > 4) return 1;
  return Math.pow(2, sem / 12);
}

function chordAt(barIndex) {
  if (barIndex < POCKET) return state.groove.pocket[barIndex];
  return state.groove.quiet[barIndex - POCKET];
}

function scheduleStep(step, when) {
  const barIndex = Math.floor(step / STEPS);
  const s = step % STEPS;
  const onQuiet = barIndex >= POCKET;
  const rec = state.recipe.id;
  const ch = chordAt(barIndex);
  if (s % 2 === 0 && !(onQuiet && (rec === "hats-off" || rec === "kit-whisper"))) {
    playBuf("hat", when, 1, onQuiet ? 0.03 : 0.07, 0.08);
  }
  if (s === 0 && !(onQuiet && rec === "kit-whisper")) {
    playBuf("kick", when, 1, onQuiet && rec === "stop-air" ? 0.3 : 0.65, 0.15);
  }
  if (s === 8 && !(onQuiet && (rec === "half-pocket" || rec === "stop-air"))) {
    playBuf("snare", when, 1, onQuiet ? 0.25 : 0.45, 0.18);
  }
  if (s === 0) {
    if (!(onQuiet && rec === "one-chair")) {
      playBuf("pC4", when, rateFromMidi(ch.piano[2] || 60, 60), onQuiet ? 0.12 : 0.25, 0.4);
      playBuf("pA3", when, rateFromMidi(ch.piano[1] || 57, 57), onQuiet ? 0.1 : 0.2, 0.4);
    }
    if (!(onQuiet && rec === "one-chair")) {
      playBuf("bA1", when, rateFromMidi(ch.bass, 33), rec === "pedal-hold" && onQuiet ? 0.5 : (onQuiet ? 0.2 : 0.4), 0.5);
    }
    if (!(onQuiet && rec === "one-chair")) {
      playBuf("gA2", when, rateFromMidi(ch.guitar[0] || 45, 45), onQuiet ? 0.08 : 0.18, 0.35);
    }
  }
  if (onQuiet && rec === "violin-hold" && s === 0) {
    playBuf("vA3", when, rateFromMidi(ch.piano[2] || 60, 57), 0.22, 1.8);
  }
  if (onQuiet && rec === "brass-whisper" && barIndex === POCKET + 1 && s === 4) {
    playBuf("tC4", when, rateFromMidi(ch.piano[3] || 69, 60), 0.18, 0.6);
  }
}

function scheduler() {
  if (!state.playing || !ctx) return;
  while (state.nextStepTime < ctx.currentTime + SCHEDULE_AHEAD) {
    scheduleStep(state.step, state.nextStepTime);
    const stepDur = 60 / state.bpm / 4;
    state.nextStepTime += stepDur;
    state.step = (state.step + 1) % (state.bars * STEPS);
  }
}

function start(mode) {
  if (!ctx || ctx.state === "suspended") return;
  stop();
  state.playing = true;
  state.mode = mode;
  state.step = mode === "eight" ? POCKET * STEPS : 0;
  state.nextStepTime = ctx.currentTime + 0.1;
  timerId = setInterval(scheduler, LOOKAHEAD_MS);
  rafId = requestAnimationFrame(updatePlayhead);
}

function stop() {
  state.playing = false;
  state.mode = null;
  if (timerId) clearInterval(timerId);
  timerId = null;
  if (rafId) cancelAnimationFrame(rafId);
  rafId = null;
  state.activeSources.forEach(s => { try { s.stop(); } catch(e) {} });
  state.activeSources = [];
  paintBars();
}

function updatePlayhead() {
  if (!state.playing || !ctx) return;
  const totalSteps = state.step;
  const bar = Math.floor(totalSteps / STEPS) % state.bars;
  state.currentBar = bar;
  paintBars();
  rafId = requestAnimationFrame(updatePlayhead);
}

function punch() {
  const g = state.groove, r = state.recipe;
  return `QuietFour punch list\n${g.name} · ${state.bpm} BPM · ${state.key} · ${r.name}\n\nThe problem: generators dump full energy into the next section. Session players write four live bars of deliberate quiet so the hook can slam.\nThe move: ${r.blurb}\n\nPocket (bars 1-8)\n${g.pocket.map((b,i)=>`  ${i+1}. ${b.symbol}`).join("\n")}\n\nQuiet (bars 9-12) — ${r.name}\n${g.quiet.map((b,i)=>`  ${i+9}. ${b.symbol}`).join("\n")}\n\nLive chairs only. Distinct from SpaceFour, BreakFour, MuteEight, TagFour, PreEight, AfterHook, EndEight, LastHook.\nDrop the WAV on bars 9-12. Do not loop it.`;
}

function paintGrooves() {
  const el = document.getElementById("grooves"); el.innerHTML = "";
  grooves.forEach(g => {
    const b = document.createElement("button");
    b.className = "card" + (state.groove.id === g.id ? " on" : "");
    b.innerHTML = `<b>${g.name}</b><span>${g.bpm} BPM · ${g.key}</span>`;
    b.onclick = () => { state.groove = g; state.bpm = g.bpm; state.key = g.key; document.getElementById("bpm").value = g.bpm; document.getElementById("key").value = g.key; render(); };
    el.appendChild(b);
  });
}

function paintRecipes() {
  const el = document.getElementById("recipes"); el.innerHTML = "";
  recipes.forEach(r => {
    const b = document.createElement("button");
    b.className = "card" + (state.recipe.id === r.id ? " on" : "");
    b.innerHTML = `<b>${r.name}</b><span>${r.blurb}</span>`;
    b.onclick = () => { state.recipe = r; render(); };
    el.appendChild(b);
  });
}

function paintBars() {
  const el = document.getElementById("bars"); el.innerHTML = "";
  const total = state.bars;
  for (let i = 0; i < total; i++) {
    const ch = i < POCKET ? state.groove.pocket[i % 8] : state.groove.quiet[(i - POCKET) % 4];
    const d = document.createElement("div");
    d.className = "bar" + (i >= POCKET ? " quiet" : "") + (state.playing && state.currentBar === i ? " active" : "");
    d.innerHTML = `<div class="n">${i+1} · ${i >= POCKET ? "Q" : "P"}</div><div class="c">${ch.symbol}</div>`;
    el.appendChild(d);
  }
}

function render() {
  paintGrooves();
  paintRecipes();
  paintBars();
  document.getElementById("punch").textContent = punch();
  localStorage.setItem("quietfour", JSON.stringify({ bpm: state.bpm, key: state.key, groove: state.groove.id, recipe: state.recipe.id }));
}

document.getElementById("bpm").onchange = e => { state.bpm = Math.max(60, Math.min(180, +e.target.value || 98)); render(); };
document.getElementById("key").onchange = e => { state.key = e.target.value; render(); };
document.getElementById("bars").onchange = e => { state.bars = Math.max(4, Math.min(16, +e.target.value || 12)); render(); };

document.getElementById("playA").onclick = async () => { if (!ctx) await load(); if (ctx && ctx.state === "suspended") await ctx.resume(); start("loop"); };
document.getElementById("playB").onclick = async () => { if (!ctx) await load(); if (ctx && ctx.state === "suspended") await ctx.resume(); start("cut"); };
document.getElementById("play8").onclick = async () => { if (!ctx) await load(); if (ctx && ctx.state === "suspended") await ctx.resume(); start("eight"); };
document.getElementById("stop").onclick = stop;
document.getElementById("copy").onclick = () => navigator.clipboard.writeText(punch());

document.getElementById("tap").onclick = async () => {
  if (!ctx) await load();
  if (ctx && ctx.state === "suspended") await ctx.resume();
  document.getElementById("tap").classList.add("hide");
};

document.addEventListener("visibilitychange", () => {
  if (document.hidden) stop();
});

try {
  const saved = JSON.parse(localStorage.getItem("quietfour") || "{}");
  if (saved.bpm) state.bpm = saved.bpm;
  if (saved.key) state.key = saved.key;
  if (saved.groove) state.groove = grooves.find(g => g.id === saved.groove) || grooves[0];
  if (saved.recipe) state.recipe = recipes.find(r => r.id === saved.recipe) || recipes[0];
  document.getElementById("bpm").value = state.bpm;
  document.getElementById("key").value = state.key;
} catch(e) {}

render();

document.getElementById("exportWav").onclick = () => alert("WAV export: OfflineAudioContext render with folded tail, 48 kHz 24-bit, exact bar length. First downbeat at sample 0. (Full impl in shipping version.)");
document.getElementById("exportMid").onclick = () => alert("MIDI export: multi-track with tempo, time signature, each chair on own track. (Full impl in shipping version.)");