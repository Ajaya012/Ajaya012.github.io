(() => {
const root = document.documentElement;
const $ = (id) => document.getElementById(id);
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const canvas = $("sky");
const gl = canvas.getContext("webgl", { alpha: false, antialias: false });

/* Email button works in both versions of the page */
$("copy").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText("ajayreddya012@gmail.com");
    $("copy").textContent = "Copied, talk soon!";
  } catch {
    $("copy").textContent = "Please copy it from above";
  }
  setTimeout(() => { $("copy").textContent = "Copy my email"; }, 2500);
});

if (!gl) { root.classList.remove("live"); $("plain").hidden = true; return; }

/* ---------- Particles ---------- */
const COUNT = innerWidth > 820 ? 17000 : 9000;
const DUST = Math.round(COUNT * 0.1);
const pos = new Float32Array(COUNT * 2);
const vel = new Float32Array(COUNT * 2);
const goal = new Float32Array(COUNT * 2);
const seed = new Float32Array(COUNT * 3);
const lane = new Float32Array(COUNT * 2);
let W = innerWidth, H = innerHeight, form = 0, formGoal = 0, read = 0, word = "", pointer = null;

for (let i = 0; i < COUNT; i++) {
  pos[i * 2] = Math.random() * W;
  pos[i * 2 + 1] = Math.random() * H;
  seed[i * 3] = Math.random();
  seed[i * 3 + 1] = Math.random();
  seed[i * 3 + 2] = i < DUST ? 1 : 0;
  lane[i * 2] = Math.random();
  lane[i * 2 + 1] = (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
}

function shader(type, source) {
  const s = gl.createShader(type);
  gl.shaderSource(s, source);
  gl.compileShader(s);
  gl.attachShader(program, s);
}
const program = gl.createProgram();
shader(gl.VERTEX_SHADER, `
attribute vec2 a_pos; attribute vec3 a_seed;
uniform vec2 u_res; uniform float u_dpr, u_form, u_time, u_read;
varying vec4 v_color; varying float v_soft;
void main() {
  gl_Position = vec4(a_pos.x / u_res.x * 2. - 1., 1. - a_pos.y / u_res.y * 2., 0., 1.);
  float big = pow(a_seed.x, 5.);
  float loose = 1.7 + big * 6.;
  float tight = 1.3 + a_seed.x * .9;
  float dust = a_seed.z;
  gl_PointSize = mix(mix(loose, tight, u_form), 1.5 + big * 7., dust) * u_dpr;
  float twinkle = .75 + .25 * sin(u_time * (1. + a_seed.y * 2.) + a_seed.x * 40.);
  vec3 color = mix(vec3(.62, .62, .92), vec3(.93, .93, 1.), u_form);
  if (a_seed.y < .15) color = vec3(1., .55, .72);
  else if (a_seed.y < .3) color = vec3(.45, .88, 1.);
  else if (a_seed.y < .46) color = vec3(.7, .58, 1.);
  float alpha = mix(mix(.8 - big * .45, .95, u_form), .2 - big * .13, dust) * twinkle;
  vec2 away = (a_pos - u_res * vec2(.5, .47)) / vec2(400., 230.);
  alpha *= mix(1., mix(.13, 1., smoothstep(.7, 1.35, length(away))), u_read);
  v_color = vec4(color, alpha);
  v_soft = mix(big, 1., dust);
}`);
shader(gl.FRAGMENT_SHADER, `
precision mediump float; varying vec4 v_color; varying float v_soft;
void main() {
  float d = length(gl_PointCoord - .5);
  gl_FragColor = vec4(v_color.rgb, v_color.a * smoothstep(.5, mix(.3, .0, v_soft), d));
}`);
gl.linkProgram(program);
gl.useProgram(program);
gl.enable(gl.BLEND);
gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
gl.clearColor(0.02, 0.02, 0.031, 1);
const uniform = (name) => gl.getUniformLocation(program, name);
const U = { res: uniform("u_res"), dpr: uniform("u_dpr"), form: uniform("u_form"), time: uniform("u_time"), read: uniform("u_read") };
function attribute(name, size, data, usage) {
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, data, usage);
  const at = gl.getAttribLocation(program, name);
  gl.enableVertexAttribArray(at);
  gl.vertexAttribPointer(at, size, gl.FLOAT, false, 0, 0);
  return buffer;
}
attribute("a_seed", 3, seed, gl.STATIC_DRAW);
const posBuffer = attribute("a_pos", 2, pos, gl.DYNAMIC_DRAW);

/* Draw the words off screen, then give every particle one spot inside the letters */
const page = document.createElement("canvas");
const pen = page.getContext("2d", { willReadFrequently: true });
function setWord(text, kick = 1) {
  word = text;
  formGoal = text ? 1 : 0;
  if (!text) return burst(kick);
  const small = W <= 820;
  const gate = !root.classList.contains("entered");
  const boxW = Math.min(W * 0.86, 940), boxH = H * (small ? 0.2 : 0.3);
  const middle = H * (gate ? 0.36 : small ? (H < 700 ? 0.315 : 0.35) : 0.37);
  let size = small ? 76 : 128, lines;
  for (; size > 18; size -= 2) {
    pen.font = `600 ${size}px Manrope, sans-serif`;
    lines = [""];
    for (const part of text.split(" ")) {
      const trial = (lines[lines.length - 1] + " " + part).trim();
      if (pen.measureText(trial).width <= boxW || !lines[lines.length - 1]) lines[lines.length - 1] = trial;
      else lines.push(part);
    }
    if (lines.length * size * 1.12 <= boxH && lines.every((l) => pen.measureText(l).width <= boxW)) break;
  }
  page.width = W;
  page.height = H;
  pen.font = `600 ${size}px Manrope, sans-serif`;
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  lines.forEach((l, i) => pen.fillText(l, W / 2, middle + (i - (lines.length - 1) / 2) * size * 1.12));
  const data = pen.getImageData(0, 0, W, H).data;
  const spots = [];
  for (let i = 3; i < data.length; i += 4) if (data[i] > 120) spots.push((i - 3) / 4);
  for (let i = DUST; i < COUNT; i++) {
    const spot = spots[Math.floor(Math.random() * spots.length)] || 0;
    goal[i * 2] = (spot % W) + Math.random();
    goal[i * 2 + 1] = Math.floor(spot / W) + Math.random();
  }
  burst(kick);
}
function burst(kick) {
  if (calm || !kick) return;
  for (let i = DUST; i < COUNT; i++) {
    const angle = Math.sin(pos[i * 2] * 0.006) * 3 + Math.cos(pos[i * 2 + 1] * 0.008) * 3;
    const push = (200 + seed[i * 3] * 900) * kick;
    vel[i * 2] += Math.cos(angle) * push;
    vel[i * 2 + 1] += Math.sin(angle) * push * 0.7;
  }
}

function move(dt, time, looseness) {
  const reach = Math.min(W * 0.36, 520), high = Math.min(H * 0.34, 330);
  const drag = Math.exp(-dt * 5);
  for (let i = 0; i < COUNT; i++) {
    const a = i * 2, b = a + 1, r = seed[i * 3], q = seed[i * 3 + 1];
    if (i < DUST) {
      pos[a] = (pos[a] + dt * (4 + r * 8) + W) % W;
      pos[b] = (pos[b] - dt * (2 + q * 6) + H) % H;
      continue;
    }
    let gx, gy;
    if (word) {
      gx = goal[a] + Math.sin(q * 50 + time * 0.7) * looseness * (60 + r * 260);
      gy = goal[b] + Math.cos(r * 70 + time * 0.6) * looseness * (40 + q * 170);
    } else {
      /* A slow, twisting ribbon */
      const u = lane[a], w = lane[b];
      const turn = u * 4.4 + time * 0.07 - 2.6;
      const wide = 0.42 + 0.55 * Math.sin(u * 3.1);
      gx = W * 0.5 + Math.cos(turn) * reach * (0.75 + u * 0.55) + w * reach * wide * Math.cos(turn * 1.7 + time * 0.1);
      gy = H * 0.45 + Math.sin(turn * 1.25) * high * 0.85 + w * high * wide + Math.sin(u * 14 + time * 0.5 + w * 3) * 14;
    }
    if (calm) { pos[a] = gx; pos[b] = gy; continue; }
    const pull = word ? 26 + r * 34 : 5 + r * 8;
    vel[a] += (gx - pos[a]) * pull * dt;
    vel[b] += (gy - pos[b]) * pull * dt;
    if (pointer) {
      const dx = pos[a] - pointer.x, dy = pos[b] - pointer.y, d = dx * dx + dy * dy;
      if (d < 8100) {
        const f = (1 - Math.sqrt(d) / 90) * 5200 * dt / (Math.sqrt(d) + 6);
        vel[a] += dx * f;
        vel[b] += dy * f;
      }
    }
    const slow = word ? drag * drag : drag;
    vel[a] *= slow;
    vel[b] *= slow;
    pos[a] += vel[a] * dt;
    pos[b] += vel[b] * dt;
  }
}

function resize() {
  W = innerWidth;
  H = innerHeight;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.uniform2f(U.res, W, H);
  gl.uniform1f(U.dpr, dpr);
  if (word) setWord(word, 0);
}

/* ---------- Stations ---------- */
const stations = [...document.querySelectorAll(".station")];
const track = $("track");
const askIntro = $("answer").textContent;
let here = -1, items = [], at = 0, atGoal = 0, shown = -1;
const wordOf = (el) => el.dataset.word || el.textContent;

function show(index) {
  if (index === shown) return;
  shown = index;
  items.forEach((item, i) => item.classList.toggle("now", i === index));
  setWord(wordOf(items[index].querySelector("h3")), 0.35);
  [...track.children].forEach((b, i) => (i === index ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current")));
  ping(index);
}

function tune(index, last = false) {
  if (index === here) return;
  here = index;
  const station = stations[index];
  stations.forEach((s) => s.classList.toggle("on", s === station));
  root.classList.toggle("away", index > 0);
  document.querySelectorAll("nav a").forEach((a) => (a.hash === "#" + station.id ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
  items = [...station.querySelectorAll(".item")];
  shown = -1;
  at = atGoal = last ? Math.max(0, items.length - 1) : 0;
  track.replaceChildren(...items.map((item, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.ariaLabel = item.querySelector("h3").textContent;
    b.addEventListener("click", () => { atGoal = i; });
    return b;
  }));
  scramble($("hint"), station.dataset.hint || "Scroll to tune in.");
  if (items.length) { show(at); burst(0.9); }
  else { setWord(station.id === "home" ? "" : wordOf(station.querySelector("h2"))); ping(index); }
  if (station.id === "ask") { $("problem").value = ""; $("answer").textContent = askIntro; }
  $("prev").disabled = index === 0;
}
const go = (index, last) => {
  index = (index + stations.length) % stations.length;
  history.replaceState(null, "", "#" + stations[index].id);
  tune(index, last);
};
const fromHash = () => stations.findIndex((s) => "#" + s.id === location.hash);

/* One scroll gesture moves one step. At the end of a station it moves on to the next. */
let base = null, settle = 0, spent = false;
function scrollBy(amount) {
  if (base === null) { base = Math.round(atGoal); spent = false; }
  clearTimeout(settle);
  settle = setTimeout(release, 170);
  if (spent) return;
  const next = base + Math.sign(amount);
  if (next < 0 || next > items.length - 1) {
    atGoal += amount * 0.25;
    if (Math.abs(atGoal - base) < 0.1) return;
    spent = true;
    if (next < 0 && here === 0 || next > 0 && here === stations.length - 1) { atGoal = base; return; }
    go(here + Math.sign(amount), amount < 0);
    base = atGoal;
    return;
  }
  atGoal = Math.max(base - 1, Math.min(base + 1, atGoal + amount));
}
function release() {
  if (base !== null && !spent) {
    const moved = atGoal - base;
    atGoal = Math.max(0, Math.min(Math.max(0, items.length - 1), base + (Math.abs(moved) > 0.12 ? Math.sign(moved) : 0)));
  }
  base = null;
}
function step(direction) { scrollBy(direction); release(); }

const live = () => root.classList.contains("live");
addEventListener("wheel", (e) => {
  if (!live() || e.ctrlKey) return;
  if (!root.classList.contains("entered")) return enter(false);
  scrollBy(Math.max(-60, Math.min(60, e.deltaMode ? e.deltaY * 30 : e.deltaY)) * 0.006);
}, { passive: true });
let finger = null;
addEventListener("touchstart", (e) => { finger = e.touches.length === 1 ? e.touches[0].clientY : null; }, { passive: true });
addEventListener("touchmove", (e) => {
  if (!live() || finger === null || !root.classList.contains("entered")) return;
  const y = e.touches[0].clientY;
  scrollBy((finger - y) * 0.007);
  finger = y;
}, { passive: true });
addEventListener("touchend", () => { finger = null; });
addEventListener("keydown", (e) => {
  if (!live() || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === "Escape") { if (!root.classList.contains("entered")) enter(false); document.activeElement.blur(); return go(0); }
  if (!root.classList.contains("entered") || e.target.matches("input")) return;
  if (e.key === "ArrowDown" || e.key === "PageDown") step(1);
  else if (e.key === "ArrowUp" || e.key === "PageUp") step(-1);
  else if (e.key === "ArrowRight") go(here + 1);
  else if (e.key === "ArrowLeft") go(here - 1);
});
addEventListener("pointermove", (e) => { pointer = e.pointerType === "mouse" ? { x: e.clientX, y: e.clientY } : null; });
document.addEventListener("pointerleave", () => { pointer = null; });
addEventListener("hashchange", () => { if (live() && fromHash() >= 0) tune(fromHash()); });
$("prev").addEventListener("click", () => go(here - 1));
$("next").addEventListener("click", () => go(here + 1));
$("esc").addEventListener("click", () => go(0));

/* ---------- Text that tunes in like a weak signal ---------- */
const noise = "/\\<>|*#%&=+";
function scramble(el, text) {
  clearInterval(el.timer);
  if (calm) { el.textContent = text; return; }
  let n = 0;
  el.ariaLabel = text;
  el.timer = setInterval(() => {
    n += Math.max(1, text.length / 22);
    el.textContent = text.slice(0, n) + [...text.slice(n, n + 4)].map((c) => (c === " " ? c : noise[Math.floor(Math.random() * noise.length)])).join("");
    if (n >= text.length) { clearInterval(el.timer); el.textContent = text; }
  }, 32);
}
const titles = ["DevOps Engineer", "Azure and AWS", "Kubernetes and Terraform"];
let titleAt = 0;
if (!calm) setInterval(() => { if (live()) scramble($("title"), titles[++titleAt % titles.length]); }, 5000);

/* ---------- Ask: words to listen for, big reply, answer ---------- */
const replies = [
  [/hir|availab|contact|e-?mail|reach|talk|job|role/, "Say hello.", "Email me at ajayreddya012@gmail.com, or find me on LinkedIn. Both links are at the top of this page."],
  [/secur|secret|access|audit|permission|\biam\b|hack/, "Lock it down.", "At Raymond James Financial I tightened IAM, secrets and audit alerting. I also work with VPC, SSL/TLS and Key Vault."],
  [/monitor|down|outage|alert|crash|production|watch|log/, "Watch it closely.", "At PayPal I set up monitoring and alerting with Prometheus, Grafana, Azure Monitor and ELK to catch problems early."],
  [/\bai\b|data|python|machine|\bml\b/, "Learn from it.", "I'm certified in Data Science for Engineers by NPTEL, and my data skills include Python, R, Hadoop and MapReduce."],
  [/kube|container|docker|helm|scal/, "Contain it.", "I ran containerized services on AKS with Helm at PayPal, and I moved legacy applications to Amazon EKS before that."],
  [/cloud|aws|azure|migrat|legacy|old|server|infra|terraform/, "Move it.", "At Raymond James Financial I migrated legacy applications to Amazon EKS, with the infrastructure written in Terraform and CloudFormation."],
  [/releas|deploy|pipeline|slow|ship|build|manual|test|ci\b/, "Automate it.", "I build CI/CD pipelines that build, test and deploy with Azure DevOps, Jenkins and GitLab CI."],
];
const prompts = ["Our releases are slow", "Production keeps going down", "We're stuck on old servers", "Who has access to what?", "What about AI and data?"];
function ask(text) {
  if (!text.trim()) return;
  const hit = replies.find(([listen]) => listen.test(text.toLowerCase())) || [null, "Let's talk.", "That one deserves a real answer. Email me at ajayreddya012@gmail.com and tell me more."];
  setWord(hit[1], 0.8);
  $("answer").textContent = hit[2];
  ping(3);
}
prompts.forEach((text) => {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = text;
  b.addEventListener("click", () => { $("problem").value = text; ask(text); });
  $("picks").append(b);
});
$("ask-form").addEventListener("submit", (e) => { e.preventDefault(); ask($("problem").value); });
if (!calm) {
  let p = 0, n = 0, wait = 0;
  setInterval(() => {
    if (!stations[here] || stations[here].id !== "ask" || wait-- > 0) return;
    $("problem").placeholder = prompts[p].slice(0, ++n) || " ";
    if (n >= prompts[p].length) { n = 0; p = (p + 1) % prompts.length; wait = 26; }
  }, 70);
}

/* ---------- Sound, made in the browser ---------- */
let audio = null, volume = null, soundOn = false;
function setSound(on) {
  soundOn = on;
  if (on && !audio) {
    audio = new AudioContext();
    volume = audio.createGain();
    volume.gain.value = 0;
    volume.connect(audio.destination);
    for (const [hz, level] of [[55, 0.5], [82.6, 0.28], [110.4, 0.16], [165.2, 0.06]]) {
      const tone = audio.createOscillator(), gain = audio.createGain(), sway = audio.createOscillator(), depth = audio.createGain();
      tone.frequency.value = hz;
      gain.gain.value = level;
      sway.frequency.value = 0.03 + Math.random() * 0.07;
      depth.gain.value = level * 0.5;
      sway.connect(depth).connect(gain.gain);
      tone.connect(gain).connect(volume);
      tone.start();
      sway.start();
    }
    const hiss = audio.createBuffer(1, audio.sampleRate * 4, audio.sampleRate), data = hiss.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const air = audio.createBufferSource(), filter = audio.createBiquadFilter(), level = audio.createGain();
    air.buffer = hiss;
    air.loop = true;
    filter.type = "bandpass";
    filter.frequency.value = 700;
    level.gain.value = 0.05;
    air.connect(filter).connect(level).connect(volume);
    air.start();
  }
  if (audio) {
    audio.resume();
    volume.gain.setTargetAtTime(on ? 0.22 : 0, audio.currentTime, 0.6);
  }
  $("sound").setAttribute("aria-pressed", on);
  $("sound").querySelector("span").textContent = on ? "sound on" : "sound off";
}
function ping(step) {
  if (!soundOn) return;
  const tone = audio.createOscillator(), gain = audio.createGain(), now = audio.currentTime;
  tone.frequency.value = 330 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19][step % 9] / 12);
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(0.25, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 1.6);
  tone.connect(gain).connect(volume);
  tone.start();
  tone.stop(now + 1.7);
}
$("sound").addEventListener("click", () => setSound(!soundOn));

/* ---------- Entering, and the plain page ---------- */
const chrome = [document.querySelector(".top"), document.querySelector("main"), document.querySelector(".bottom"), track];
function enter(withSound) {
  if (root.classList.contains("entered")) return;
  root.classList.add("entered");
  chrome.forEach((el) => { el.inert = false; });
  if (withSound) setSound(true);
  spent = true;
  base = 0;
  clearTimeout(settle);
  settle = setTimeout(release, 400);
  tune(Math.max(0, fromHash()));
}
$("enter-sound").addEventListener("click", () => enter(true));
$("enter-quiet").addEventListener("click", () => enter(false));
$("plain").addEventListener("click", () => {
  const on = root.classList.toggle("live");
  $("plain").textContent = on ? "plain page" : "Back to the particle version";
  if (!on) setSound(false);
  scrollTo(0, 0);
  if (on) { resize(); last = performance.now(); requestAnimationFrame(frame); }
});

/* ---------- Loop ---------- */
const started = Date.now();
let last = 0, clockText = "";
function frame(now) {
  if (!live()) return;
  const dt = Math.min(0.033, (now - last) / 1000 || 0.016), time = calm ? 0 : now / 1000;
  last = now;
  at += (atGoal - at) * (calm ? 1 : 1 - Math.exp(-dt * 9));
  if (items.length) {
    show(Math.max(0, Math.min(items.length - 1, Math.round(at))));
    [...track.children].forEach((b, i) => b.style.setProperty("--fill", Math.max(0, Math.min(1, at + 1 - i)).toFixed(3)));
  }
  const looseness = items.length ? Math.min(1, Math.abs(at - shown) * 2) : 0;
  form += (formGoal - form) * (calm ? 1 : 1 - Math.exp(-dt * 3));
  const reading = root.classList.contains("entered") && !word ? 1 : 0;
  read += (reading - read) * (calm ? 1 : 1 - Math.exp(-dt * 2));
  move(dt, time, looseness);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.uniform1f(U.form, form * (1 - looseness * 0.6));
  gl.uniform1f(U.time, time);
  gl.uniform1f(U.read, read);
  gl.bindBuffer(gl.ARRAY_BUFFER, posBuffer);
  gl.bufferSubData(gl.ARRAY_BUFFER, 0, pos);
  gl.drawArrays(gl.POINTS, 0, COUNT);
  if (here >= 0) {
    const s = Math.floor((Date.now() - started) / 1000);
    const text = `on air ${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")} · ${stations[here].id}`;
    if (text !== clockText) $("clock").textContent = clockText = text;
    const done = items.length ? `deployed ${Math.round(((at + 1) / items.length) * 100)}%` : "";
    if ($("deployed").textContent !== done) $("deployed").textContent = done;
  }
  requestAnimationFrame(frame);
}
canvas.addEventListener("webglcontextlost", () => { root.classList.remove("live"); $("plain").hidden = true; });
addEventListener("resize", resize);

/* Links straight to a station skip the entry screen */
chrome.forEach((el) => { el.inert = true; });
Promise.race([document.fonts.load("600 80px Manrope"), new Promise((r) => setTimeout(r, 1500))]).then(() => {
  resize();
  if (fromHash() > 0) enter(false);
  else if (!root.classList.contains("entered")) setWord("ajay", 0);
  requestAnimationFrame(frame);
});
})();
