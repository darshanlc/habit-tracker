// The little man in the Steps panel. He stands where your steps are, faces the flag, and always finds something to do.
// Each move is a function of time that returns joint angles; the drawing eases from one pose to the next, so moves blend.
// Angles are in radians: a limb at 0 hangs straight down, more turns it forward. "2" marks the far arm and leg.

const REST = { lean: 0, leg: 0.06, knee: 0.05, leg2: -0.06, knee2: 0.05, arm: 0.05, elbow: 0.2, arm2: -0.05, elbow2: 0.2, nod: 0, lift: 0, spin: 0 };

const stride = (t, pace, size, bend) => {
  const a = t * pace, up = (x) => bend * Math.max(0, Math.cos(x));
  return { leg: size * Math.sin(a), leg2: -size * Math.sin(a), knee: 0.1 + up(a), knee2: 0.1 + up(a + Math.PI), arm: -size * Math.sin(a), arm2: size * Math.sin(a) };
};
const WALK = (t) => ({ ...stride(t, 8, 0.5, 0.8), lean: 0.05, elbow: 0.35, elbow2: 0.35 });
const RUN = (t) => ({ ...stride(t, 13, 0.85, 1.4), lean: 0.22, elbow: 1.5, elbow2: 1.5, lift: 2 * Math.abs(Math.sin(t * 13)) });
const CROUCH = { leg: 0.9, leg2: 0.8, knee: 1.6, knee2: 1.5, lean: 0.45, arm: -0.7, arm2: -0.8 };
// A hop that lasts `beat` seconds: bend the knees, leave the ground, land.
const hop = (t, beat, high, air) => {
  const u = (t % beat) / beat, s = (u - 0.35) / 0.5;
  return s > 0 && s < 1 ? { ...air, lift: 4 * high * s * (1 - s), s } : { ...CROUCH, s: 0 };
};

// name: [seconds, pose at time t]
const MOVES = {
  stand: [4, (t) => ({ lean: 0.02 * Math.sin(t * 2), arm: 0.05 + 0.05 * Math.sin(t * 2), nod: t > 2 ? 0.15 : 0 })],
  stroll: [5, WALK],
  jog: [3.5, RUN],
  jump: [3.6, (t) => hop(t, 0.9, 13, { leg: 0.15, leg2: -0.2, knee: 0.3, knee2: 0.5, arm: 2.8, arm2: 2.5 })],
  flip: [1.8, (t) => { const h = hop(t, 1.8, 20, { leg: 1.7, leg2: 1.6, knee: 2, knee2: 2, arm: 1.2, arm2: 1.1, lean: 0.3 }); return { ...h, spin: -2 * Math.PI * h.s }; }],
  sit: [6, (t) => ({ lean: 0.12 + 0.03 * Math.sin(t * 2), leg: 2.25, knee: 1.75, leg2: 2.15, knee2: 1.7, arm: 0.95, elbow: 0.35, arm2: 0.9, elbow2: 0.35 })],
  rest: [6, (t) => ({ lean: -0.35, leg: 1.52, knee: 0, leg2: 2.1, knee2: 1.65 + 0.12 * Math.sin(t * 7), arm: -0.55, elbow: 0.05, arm2: -0.45, elbow2: 0.05, nod: 0.12 * Math.sin(t * 3.5) })],
  wave: [3.5, (t) => ({ arm: 2, elbow: 0.65 + 0.4 * Math.sin(t * 11), nod: -0.1 })],
  look: [4, (t) => ({ lean: 0.1 + 0.05 * Math.sin(t * 1.5), arm: 1.75, elbow: 1.75, arm2: -0.3, elbow2: 0.9 })],
  stretch: [5.5, (t) => (t < 2.6 ? { lean: -0.18, arm: 3.05, arm2: 2.9, elbow: 0.05, elbow2: 0.05, nod: -0.25 } : { lean: 1.75 + 0.1 * Math.sin(t * 5), arm: 0.1, arm2: 0, elbow: 0, elbow2: 0, leg: -0.12, leg2: -0.16, nod: 0.3 })],
  squat: [5, (t) => { const d = (1 - Math.cos(t * 3.77)) / 2; return { leg: 1.35 * d, leg2: 1.25 * d, knee: 2.2 * d, knee2: 2.1 * d, lean: 0.5 * d, arm: 1.5 * d, arm2: 1.45 * d }; }],
  dance: [5, (t) => { const b = Math.sin(t * 7), k = 0.35 + 0.3 * Math.abs(b); return { lean: 0.14 * b, leg: 0.35 * b + 0.25, leg2: 0.35 * b - 0.2, knee: k, knee2: k, arm: 1.7 + 1.1 * b, arm2: 1.7 - 1.1 * b, elbow: 0.9, elbow2: 0.9, nod: 0.2 * b }; }],
};
const CALM = ["stand", "sit", "rest", "wave", "look", "stretch"]; // poses that make sense without movement

// svg: the drawing. still(): true when the device asks for less motion; he then only changes pose now and then.
// Returns a function that takes how far along the trail he should be, 0 to 1.
function walker(svg, still) {
  const GROUND = 62, ROOM = 74, part = (c) => svg.querySelector("." + c), body = part("w-body");
  let goal = 0, spot = null, move = "stand", since = 0, ends = 0, last = 0, face = 1, on = false, frame = 0, timer = 0, pose = { ...REST };

  function next(now) {
    const names = (still() ? CALM : Object.keys(MOVES)).filter((m) => m !== move);
    move = names[Math.floor(Math.random() * names.length)];
    since = now;
    ends = now + MOVES[move][0] * 1000;
  }

  function draw(p, x) {
    // Joints measured from the hip, then the whole body is dropped until its lowest point touches the ground.
    const end = ([x, y], a, l) => [x + l * Math.sin(a), y + l * Math.cos(a)];
    const limb = (from, a, b, l) => { const mid = end(from, a, l); return [from, mid, end(mid, b, l)]; };
    const leg = limb([0, 0], p.leg, p.leg - p.knee, 10), leg2 = limb([0, 0], p.leg2, p.leg2 - p.knee2, 10);
    const toe = (l, a) => end(l[2], a + 1.45, 4), shoe = [leg[2], toe(leg, p.leg - p.knee)], shoe2 = [leg2[2], toe(leg2, p.leg2 - p.knee2)];
    const neck = end([0, 0], Math.PI - p.lean, 15), sh = end([0, 0], Math.PI - p.lean, 13), head = end(neck, Math.PI - p.lean - p.nod, 6);
    const arm = limb(sh, p.arm, p.arm + p.elbow, 7), arm2 = limb(sh, p.arm2, p.arm2 + p.elbow2, 7);
    const low = Math.max(1.5, ...[...leg, ...leg2, ...shoe, ...shoe2].map((q) => q[1])) + 1.5, y = GROUND - low - p.lift;
    const put = (c, pts) => part(c).setAttribute("d", "M" + pts.map((q) => (q[0] + 22).toFixed(1) + " " + (q[1] + y).toFixed(1)).join("L"));
    put("w-leg", leg); put("w-leg2", leg2); put("w-shoe", shoe); put("w-shoe2", shoe2); put("w-top", [[0, -1], sh]);
    put("w-arm", arm.slice(0, 2)); put("w-arm2", arm2.slice(0, 2)); put("w-hand", arm.slice(1)); put("w-hand2", arm2.slice(1));
    part("w-head").setAttribute("transform", `translate(${head[0] + 22} ${head[1] + y}) rotate(${((p.lean + p.nod) * 180) / Math.PI})`);
    body.setAttribute("transform", `rotate(${(p.spin * 180) / Math.PI} 22 ${y - 8})`);
    part("w-shade").setAttribute("rx", 11 - Math.min(6, p.lift / 3));
    svg.style.transform = `translateX(${x}px) scaleX(${face})`;
    svg.dataset.move = move;
  }

  function tick(now) {
    if (!on) return;
    const quiet = still(), dt = Math.min(0.05, (now - last) / 1000), width = Math.max(1, svg.parentElement.clientWidth - ROOM);
    last = now;
    const far = (goal - spot) * width;
    let want, way = 1, x = 0;
    if (quiet) { spot = goal; next(now); want = MOVES[move][1](1); }
    else if (Math.abs(far) > 0.5 && (!pose.lift || move === "running")) {
      // Your steps changed: go there, running if it is a long way. A jump lands first.
      const fast = Math.abs(far) > 60 || move === "running";
      move = fast ? "running" : "walking";
      way = Math.sign(far);
      spot += (way * Math.min(Math.abs(far), (fast ? 95 : 34) * dt)) / width;
      want = (fast ? RUN : WALK)(now / 1000);
      ends = 0;
    } else {
      if (now >= ends) next(now);
      const t = (now - since) / 1000;
      want = MOVES[move][1](t);
      // A stroll goes a little way and back, so he ends where your steps are: ahead of him, or behind when the flag is near.
      if (move === "stroll") { const u = t / MOVES.stroll[0], side = spot > 0.5 ? -1 : 1; x = side * 60 * Math.min(u, 1 - u); way = u < 0.5 ? side : -side; }
    }
    want = { ...REST, ...want };
    const ease = quiet ? 1 : 1 - Math.exp(-dt * Math.min(16, 7 + 18 * ((now - since) / 1000)));
    for (const k in REST) pose[k] = k === "lift" || k === "spin" ? want[k] : pose[k] + (want[k] - pose[k]) * ease;
    face = quiet ? 1 : face + (way - face) * (1 - Math.exp(-dt * 14));
    draw(pose, spot * width + x);
    if (quiet) timer = setTimeout(() => tick(performance.now()), 5000);
    else frame = requestAnimationFrame(tick);
  }

  // He only moves while he is on screen, so other pages cost nothing.
  new IntersectionObserver((seen) => {
    const was = on;
    on = seen.at(-1).isIntersecting;
    if (on === was) return;
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    if (on) frame = requestAnimationFrame((now) => { last = now; tick(now); });
  }).observe(svg.parentElement);
  return (p) => { goal = p; spot ??= p; };
}
