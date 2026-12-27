// The pixel scene at the top of the page: the blue MX-5 on a forest road at dusk, winking now and then.
// We drive backwards in front of it, so the road and the trees slip away towards the sun behind the car.
// It drives in when the page opens. Tapping it makes it wink, holding gives sleepy eyes, five quick taps the
// Mexican wave, and the download button two flashes and a sprint.
// Everything is drawn here, on a small canvas (about 240 x 135) that the browser enlarges without smoothing.
(() => {
  const canvas = document.getElementById("scene");
  const ctx = canvas.getContext("2d");
  const still = matchMedia("(prefers-reduced-motion: reduce)");

  const H = 135, HORIZON = 57;
  let W = 240, sunX = 140;

  const layer = (w, h) => {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    return [c, c.getContext("2d")];
  };
  // always the same "random" numbers, so the forest looks the same on every visit
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
  const dither = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];
  const mix = (a, b, t) => {
    const p = (c, i) => parseInt(c.slice(i, i + 2), 16);
    return "#" + [1, 3, 5].map((i) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * t).toString(16).padStart(2, "0")).join("");
  };

  // ------------------------------------------------------------------ the car
  // The app's shapes (ui/CarFront, KBD kit), in its 1000-wide units.
  const CAR_W = 92, UNIT = 1000 / CAR_W, CAR_H = Math.ceil(706 / UNIT), CAR_TOP = 14; // CAR_TOP: room for the light
  const BLUE = { light: "#3f74bd", main: "#27508f", dark: "#1a3768", deep: "#10213f", rim: "#86aede", seam: "#0a1428" };
  const P = (d) => new Path2D(d);
  const SHAPES = {
    tyre: P("M34 452H150V694H60Q22 690 20 640z"),
    cabin: P("M118 226C142 160 172 88 204 50C232 14 360 0 500 0C640 0 768 14 796 50C828 88 858 160 882 226Q500 252 118 226z"),
    glass: P("M160 214C182 158 208 100 234 74C254 54 370 44 500 44C630 44 746 54 766 74C792 100 818 158 840 214Q500 240 160 214z"),
    seat: P("M300 104Q300 74 352 74Q402 74 402 104V150Q440 160 440 226H262Q262 160 300 150z"),
    mirror: P("M22 175a48 34 0 1 1 96 0a48 34 0 1 1 -96 0M96 190L150 222L120 226L80 200z"),
    body: P("M124 218C92 236 70 268 52 306C26 352 14 392 14 430C14 478 34 540 60 604L70 640Q500 700 930 640L940 604C966 540 986 478 986 430C986 392 974 352 948 306C930 268 908 236 876 218Q500 246 124 218z"),
    bonnet: P("M142 222C126 262 114 316 110 378Q500 402 890 378C886 316 874 262 858 222Q500 250 142 222z"),
    nose: P("M110 378Q500 402 890 378C926 398 952 430 962 474C900 498 740 507 500 508C260 507 100 498 38 474C48 430 74 398 110 378z"),
    grille: P("M290 532Q500 540 710 532Q732 532 732 552L736 616Q736 632 720 632Q500 646 280 632Q264 632 264 616L268 552Q268 532 290 532z"),
    duct: P("M94 540L230 550L236 618L112 606z"),
    lip: P("M58 594C70 612 88 620 114 624C230 638 360 646 500 646C640 646 770 638 886 624C912 620 930 612 942 594L976 648Q980 660 964 664C850 690 680 700 500 700C320 700 150 690 36 664Q20 660 24 648z"),
    lens: P("M112 420H270Q288 422 288 446Q288 470 270 470H120Q96 466 96 442Q96 420 112 420z"),
  };

  const car = (() => {
    const [c, g] = layer(CAR_W, CAR_H);
    // a pixel belongs to a shape when its centre does: hard edges, no blur
    const has = (shape, x, y, mirrored) => {
      const u = (x + 0.5) * UNIT, v = (y + 0.5) * UNIT;
      return g.isPointInPath(SHAPES[shape], u, v) || (mirrored && g.isPointInPath(SHAPES[shape], 1000 - u, v));
    };
    const fill = (shape, colour, mirrored) => {
      for (let y = 0; y < CAR_H; y++) for (let x = 0; x < CAR_W; x++) {
        if (!has(shape, x, y, mirrored)) continue;
        const k = typeof colour === "function" ? colour(x, y) : colour;
        if (k) { g.fillStyle = k; g.fillRect(x, y, 1, 1); }
      }
    };
    const at = (v) => Math.round(v / UNIT);
    const edge = (x) => Math.min(x, CAR_W - 1 - x) / CAR_W; // 0 on the side, 0.5 in the middle

    fill("tyre", (x, y) => (y % 3 ? "#15161a" : "#24262c"), true);
    fill("cabin", (x, y) => (has("cabin", x, y - 1) ? BLUE.dark : BLUE.rim));
    fill("glass", (x, y) => {
      const slant = x + y * 0.7;
      return slant > 30 && slant < 38 ? "#4a5a70" : y < at(110) ? "#2d3848" : "#1d2531";
    });
    fill("seat", "#0c1017", true);
    g.fillStyle = "#0a0d12"; g.fillRect(at(445), at(62), at(112), 3); // rear-view mirror
    fill("mirror", (x, y) => (y < at(168) ? BLUE.main : BLUE.deep), true);

    fill("body", (x, y) => (edge(x) < 0.045 + dither(x, y) * 0.05 ? BLUE.deep : edge(x) < 0.1 + dither(x, y) * 0.06 ? BLUE.dark : BLUE.main));
    fill("bonnet", (x, y) => {
      const d = Math.hypot((x - CAR_W / 2) / 30, (y - at(232)) / 13);
      return !has("bonnet", x, y + 1) ? BLUE.seam : d + dither(x, y) * 0.5 < 1.1 ? BLUE.light : edge(x) < 0.17 ? BLUE.dark : BLUE.main;
    });
    fill("nose", (x, y) => {
      if (!has("nose", x, y + 1)) return BLUE.seam;
      if (!has("nose", x, y - 1)) return BLUE.rim;
      return edge(x) < 0.07 ? BLUE.dark : y >= at(478) - (dither(x, y) > 0.5 ? 1 : 0) ? BLUE.light : BLUE.main;
    });
    fill("grille", (x, y) => (y === at(610) ? "#39414e" : x % 2 ? "#0a0c11" : "#171b23"));
    fill("duct", "#0a0c11", true);
    fill("lip", (x, y) => (!has("lip", x, y - 1) ? BLUE.light : !has("lip", x, y + 1) ? BLUE.deep : BLUE.main));
    fill("lens", (x, y) => {
      const u = edge(x) * 1000;
      return u > 150 && u < 246 ? (y < at(436) ? "#ffc25a" : "#f08c1e") : y < at(436) ? "#f2f5f7" : "#a9b4be";
    }, true);

    // plate, on the car's left like the real one
    const px = at(612), py = at(566);
    g.fillStyle = "#264fa8"; g.fillRect(px - 2, py, 27, 7);
    g.fillStyle = "#e6e8e4"; g.fillRect(px, py, 23, 7);
    g.fillStyle = "#1a1d24"; // MX5
    [[4, "10001 11011 10101 10001 10001"], [11, "101 101 010 101 101"], [16, "111 100 110 001 110"]].forEach(([dx, rows]) =>
      rows.split(" ").forEach((r, y) => [...r].forEach((b, x) => b === "1" && g.fillRect(px + dx + x, py + 1 + y, 1, 1))));
    return c;
  })();

  /** A headlight, [open] from 0 (flush with the bonnet) to 1, [lit] or not; [side] -1 = left on the screen. */
  const LAMP_W = 14, LAMP_Y = 28, LAMP_RISE = 13;
  const lampX = (side) => (side < 0 ? 11 : CAR_W - 11 - LAMP_W);
  function drawLamp(g, x0, y0, side, open, lit) {
    const x = x0 + lampX(side), up = Math.round(open * LAMP_RISE), base = y0 + LAMP_Y + 7;
    if (!up) { // the lid's outline
      g.fillStyle = BLUE.seam;
      g.fillRect(x, y0 + LAMP_Y, LAMP_W, 1); g.fillRect(x, y0 + LAMP_Y, 1, 7); g.fillRect(x + LAMP_W - 1, y0 + LAMP_Y, 1, 7);
      g.fillStyle = BLUE.light; g.fillRect(x + 1, y0 + LAMP_Y + 1, LAMP_W - 2, 1);
      return;
    }
    const top = base - up;
    g.fillStyle = "#0b0e14"; g.fillRect(x, top, LAMP_W, up);
    g.save(); g.beginPath(); g.rect(x, top, LAMP_W, up); g.clip();
    const cx = x + LAMP_W / 2, cy = top + 7.5;
    for (let j = 0; j < 11; j++) for (let i = 0; i < LAMP_W; i++) {
      const d = Math.hypot(x + i + 0.5 - cx, top + 2 + j + 0.5 - cy);
      if (d > 5) continue;
      g.fillStyle = lit ? (d < 3 ? "#ffffff" : d < 4.3 ? "#fff3cf" : "#ffd98a") : d < 3 ? "#8d929a" : "#5b616b";
      g.fillRect(x + i, top + 2 + j, 1, 1);
    }
    g.restore();
    g.fillStyle = BLUE.light; g.fillRect(x - 1, top - 1, LAMP_W + 2, 2);
    g.fillStyle = BLUE.rim; g.fillRect(x, top - 2, LAMP_W, 1);
  }

  // ------------------------------------------------------------------ the forest
  const HAZE = "#7c3b2c";
  const GREENS = ["#0b1512", "#0f1f18", "#17301f"]; // trunk side, body, edge towards the sun
  const trees = new Map(); // drawn once per size, kind and side
  function tree(h, kind, sunSide) {
    const key = h * 16 + kind * 2 + (sunSide > 0 ? 1 : 0);
    if (trees.has(key)) return trees.get(key);
    const half = Math.max(1, Math.round(h * [0.24, 0.2, 0.28][kind])), w = half * 2 + 1;
    const [c, g] = layer(w, h);
    // far trees melt into the light: few steps, as on an old console
    const far = Math.round(Math.max(0, Math.min(0.8, 0.95 - h / 62)) * 7) / 7;
    const [trunk, body, lit] = GREENS.map((k) => mix(k, HAZE, far));
    const bottom = Math.round(h * 0.9), tiers = Math.max(2, Math.min(7, Math.round(h / 9)));
    g.fillStyle = trunk; g.fillRect(half - Math.floor(h / 50), bottom, 1 + 2 * Math.floor(h / 50), h - bottom);
    let s = kind * 31 + 5;
    for (let y = 0; y < bottom; y++) {
      const t = (y / bottom) * tiers, tier = Math.floor(t), f = t - tier;
      s = (s * 73 + 41) % 997;
      // small ones are plain points, the others have branches
      const spread = h < 22 ? (y + 1) / bottom : ((tier + 1) / tiers) * (0.42 + 0.58 * f);
      const r = Math.min(half, Math.floor(half * spread + 0.35 + (h > 34 ? (s % 3) - 1 : 0)));
      for (let x = -r; x <= r; x++) {
        const towards = x * sunSide;
        g.fillStyle = towards > r - Math.max(1, r * 0.22) && f > 0.25 ? lit : towards < -r * 0.4 && (x + y) % 2 ? trunk : body;
        g.fillRect(half + x, y, 1, 1);
      }
    }
    trees.set(key, c);
    return c;
  }

  // world: z = distance (1 = bottom of the picture), across = sideways, in half road widths
  const FAR = 26, ROAD = 128, TREES = 150;
  const things = [];
  for (let i = 0; i < TREES; i++) {
    const side = i % 2 ? 1 : -1;
    things.push({ z: 0.5 + ((FAR - 0.5) * i) / TREES, side, across: side * (1.6 + random() * random() * 7), size: 112 + random() * 66, kind: Math.floor(random() * 3) });
  }
  for (let i = 0; i < 8; i++) { // roadside posts, with their dark band
    const side = i % 2 ? 1 : -1;
    things.push({ z: 0.5 + ((FAR - 0.5) * (i >> 1)) / 4, side, across: side * 1.17, post: true });
  }

  // ------------------------------------------------------------------ the sky, drawn once per width
  let sky;
  function paintSky() {
    let g;
    [sky, g] = layer(W, HORIZON + 1);
    const bands = ["#161a2e", "#2a2140", "#4c2748", "#7d3044", "#b8472f", "#e87a24", "#ffb23e"];
    for (let y = 0; y <= HORIZON; y++) for (let x = 0; x < W; x++) {
      const glow = Math.max(0, 1 - Math.abs(x - sunX) / (W * 0.8)) * 0.9;
      const t = Math.min(bands.length - 1.01, Math.pow(y / HORIZON, 1.25) * (4.9 + glow));
      g.fillStyle = bands[Math.floor(t) + (t % 1 > dither(x, y) ? 1 : 0)];
      g.fillRect(x, y, 1, 1);
    }
    seed = 11;
    for (let i = 0; i < 26; i++) {
      g.fillStyle = i % 4 ? "#6d6484" : "#e8d9b0";
      g.fillRect(Math.floor(random() * W), Math.floor(random() * 20), 1, 1);
    }
    // the low sun of the app's icon, cut by thin clouds
    const R = 25, cy = HORIZON - 9;
    for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
      if (x * x + y * y > (R - 0.4) ** 2 || cy + y > HORIZON || (y > -4 && (y + 4) % 6 === 0) || (y > 8 && (y + 4) % 6 === 1)) continue;
      g.fillStyle = y < -8 ? "#ffe39a" : y < 4 ? "#ffd06a" : "#ffb23e";
      g.fillRect(sunX + x, cy + y, 1, 1);
    }
    // hills, then the edge of the forest
    for (let x = 0; x < W; x++) {
      const far = 7 + Math.round(5 * Math.sin(x / 23 + 1) + 3 * Math.sin(x / 9));
      g.fillStyle = "#8a3530"; g.fillRect(x, HORIZON - far, 1, far + 1);
      const near = 3 + Math.round(2 * Math.sin(x / 13 + 2)) + [0, 2, 1, 3, 0, 1][x % 6];
      g.fillStyle = "#5c2a2c"; g.fillRect(x, HORIZON - near, 1, near + 1);
    }
  }

  // ------------------------------------------------------------------ one picture
  const REACH = H - HORIZON;
  const CRUISE = 3.1, SPRINT = 10; // road speed
  let travelled = 0, speed = CRUISE, bend = 0, time = 0;
  const lamps = { "-1": 0, 1: 0 }; // how open

  // what the headlights are asked to do, see wanted()
  const rest = { "-1": 0, 1: 0 }, winkUntil = { "-1": -1, 1: -1 };
  const NEVER = -99, ARRIVAL_S = 2.6, THANKS_S = 5, WAVE_STEP_S = 0.5, WAVE_S = 6 * WAVE_STEP_S + 0.5;
  let arrivalAt = NEVER, thanksAt = NEVER, waveAt = NEVER, sleepy = false;
  let next = -1, nextWink = 1.6;
  const thanking = () => time < thanksAt + THANKS_S;
  const waving = () => time < waveAt + WAVE_S;

  /** Where the road's middle is on the screen, [z] away. The road is straight at the car, and bends far behind. */
  const middle = (z) => sunX + bend * Math.max(0, z - 1.2) * Math.max(0, 1 - 1.2 / z);

  function draw() {
    ctx.drawImage(sky, 0, 0);
    for (let y = HORIZON + 1; y < H; y++) {
      const z = REACH / (y - HORIZON), half = ROAD / z, m = middle(z), stripe = z - travelled;
      const near = Math.min(1, 2.6 / z), odd = ((Math.floor(stripe * 0.9) % 2) + 2) % 2;
      const row = (colour, a, b) => { ctx.fillStyle = colour; ctx.fillRect(Math.round(m + a * half), y, Math.max(1, Math.round((b - a) * half)), 1); };
      ctx.fillStyle = mix(HAZE, odd ? "#16241a" : "#1a2b1d", 0.35 + 0.65 * near); ctx.fillRect(0, y, W, 1);
      row(mix(HAZE, "#33281c", 0.3 + 0.7 * near), -1.12, 1.12);
      row(mix(HAZE, odd ? "#2b2d35" : "#2f313a", 0.3 + 0.7 * near), -1, 1);
      const line = mix(HAZE, "#cfcabb", 0.4 + 0.6 * near);
      row(line, -0.95, -0.92); row(line, 0.92, 0.95);
      if ((((stripe * 0.75) % 1) + 1) % 1 < 0.5) row(line, -0.016, 0.016);
    }

    // far to near; the car is between those behind it and those in front
    const inOrder = things.slice().sort((a, b) => b.z - a.z);
    let carDrawn = false;
    for (const o of inOrder) {
      if (!carDrawn && o.z < carZ() + 0.07) { drawCar(); carDrawn = true; }
      const x = middle(o.z) + (o.across * ROAD) / o.z, y = HORIZON + REACH / o.z;
      if (o.post) {
        const h = Math.max(2, Math.round(24 / o.z)), w = Math.max(1, Math.round(4 / o.z));
        ctx.fillStyle = mix(HAZE, "#e9e6d8", Math.min(1, 3 / o.z)); ctx.fillRect(Math.round(x), Math.round(y - h), w, h);
        if (h > 6) {
          ctx.fillStyle = "#1c1b20"; ctx.fillRect(Math.round(x), Math.round(y - h * 0.8), w, Math.round(h * 0.28));
          ctx.fillStyle = "#e2542c"; ctx.fillRect(Math.round(x) + (w >> 2), Math.round(y - h * 0.74), Math.max(1, w >> 1), Math.max(1, Math.round(h * 0.12)));
        }
        continue;
      }
      let h = Math.round(o.size / o.z);
      h = h < 30 ? h : h < 80 ? h - (h % 3) : h - (h % 8); // fewer sizes to draw
      if (h < 3) continue;
      const pine = tree(h, o.kind, -o.side);
      const left = Math.round(x - pine.width / 2);
      if (left < W && left + pine.width > 0) ctx.drawImage(pine, left, Math.round(y) - h + 1);
    }
    if (!carDrawn) drawCar();
  }

  /** How far the car is: at its place in front of us, or still catching up. */
  const PLACE = REACH / (125 - HORIZON);
  const carZ = () => PLACE + 15 * Math.pow(1 - Math.min(1, (time - arrivalAt) / ARRIVAL_S), 3);
  /** Its middle on the screen: always in its own lane. */
  const carMiddle = (z) => middle(z) - (ROAD / 2.4) * (PLACE / z);

  /** On once up, except between two flashes; dimmed when sleepy. 0 = off. */
  function light(side) {
    const t = time - thanksAt;
    if (!still.matches && ((t > 0.7 && t < 0.88) || (t > 1.1 && t < 1.28))) return 0;
    return lamps[side] > 0.8 ? 1 : sleepy && Math.abs(lamps[side] - 0.5) < 0.05 ? 0.55 : 0;
  }

  // the car with its shadow and headlights, drawn apart so that it can be made smaller in the distance
  const [sprite, sg] = layer(CAR_W + 12, CAR_H + 2);
  function drawCar() {
    const bounce = still.matches ? 0 : Math.round(0.5 + 0.5 * Math.sin(travelled * 2.9) * Math.sin(travelled * 0.74));
    const top = 1 - bounce;
    sg.clearRect(0, 0, sprite.width, sprite.height);
    sg.fillStyle = "#0b0c10"; // shadow
    for (let j = 0; j < 5; j++) for (let i = 0; i < sprite.width; i++) {
      const d = Math.hypot((i - sprite.width / 2) / (CAR_W / 2 + 4), (j - 1) / 4);
      if (d < 0.55 + dither(i, j) * 0.45) sg.fillRect(i, CAR_H - 3 + j, 1, 1);
    }
    sg.drawImage(car, 6, top);
    for (const side of [-1, 1]) drawLamp(sg, 6, top, side, lamps[side], light(side) > 0);

    const z = carZ(), scale = PLACE / z, w = Math.round(sprite.width * scale), h = Math.round(sprite.height * scale);
    const x = Math.round(carMiddle(z) - w / 2), y = Math.round(HORIZON + (126 - HORIZON) * scale) - h;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sprite, x, y, w, h);
    if (scale < 1) return;
    for (const side of [-1, 1]) {
      const power = light(side);
      if (power) drawLight(x + 6 + lampX(side) + LAMP_W / 2, y + top + LAMP_Y + 14 - Math.round(lamps[side] * LAMP_RISE), power);
    }
  }

  /** The glow around a lit headlight, and what it lights on the road. */
  function drawLight(cx, cy, power) {
    for (let y = -20; y <= 20; y++) for (let x = -26; x <= 26; x++) {
      const d = Math.hypot(x, y * 1.15);
      if (d < 5.5 || d > 22) continue;
      const s = ((1 - d / 22) * 0.62 + (Math.abs(y) < 1 ? 0.22 : 0)) * power;
      if (s > dither(cx + x, cy + y)) { ctx.fillStyle = d < 11 ? "rgba(255,232,168,.62)" : "rgba(255,200,110,.36)"; ctx.fillRect(Math.floor(cx + x), cy + y, 1, 1); }
    }
    for (let y = 122; y < H; y++) {
      const half = 26 + (y - 122) * 2.6;
      for (let x = -half; x <= half; x++) {
        const s = (1 - Math.abs(x) / half) * 0.95 * power;
        if (s > dither(Math.floor(cx + x), y)) { ctx.fillStyle = "rgba(255,214,130,.34)"; ctx.fillRect(Math.floor(cx + x), y, 1, 1); }
      }
    }
  }

  // ------------------------------------------------------------------ movement
  const RISE_S = 0.45, HOLD_S = 1.1;
  /** Lets [seconds] pass before the next wink of its own. */
  const quiet = (seconds) => { nextWink = Math.max(nextWink, time + seconds); };
  const wink = (side) => { winkUntil[side] = time + RISE_S + HOLD_S; };

  /** How open a headlight should be now. */
  function wanted(side) {
    if (thanking()) return 1;
    if (waving()) { // one goes up while the other goes down
      const n = Math.floor((time - waveAt) / WAVE_STEP_S);
      return n < 6 && (n % 2 ? 1 : -1) === side ? 1 : 0;
    }
    if (sleepy) return 0.5;
    return time < winkUntil[side] ? 1 : rest[side];
  }

  function step(dt) {
    time += dt;
    if (still.matches) { // only the headlights change, at once
      for (const side of [-1, 1]) lamps[side] = wanted(side);
      return;
    }
    const sprinting = thanking() && time > thanksAt + 1.4;
    speed += ((sprinting ? SPRINT : CRUISE) - speed) * Math.min(1, dt * 2.2);
    travelled += dt * speed;
    bend = 2.6 * Math.sin(time * 0.21) + 1.2 * Math.sin(time * 0.13 + 2);
    for (const o of things) { o.z += dt * speed; if (o.z > FAR) o.z -= FAR - 0.5; }
    if (time > nextWink && !sleepy) { wink(next); next = -next; nextWink = time + 5; }
    for (const side of [-1, 1]) {
      const d = dt / RISE_S;
      lamps[side] += Math.max(-d, Math.min(d, wanted(side) - lamps[side]));
    }
  }

  /** Whole screen pixels per drawn pixel, or they would not all be the same size. */
  function fit() {
    const ratio = devicePixelRatio || 1, wide = canvas.parentElement.clientWidth * ratio;
    if (!wide) return; // not shown
    const scale = Math.max(1, Math.floor(wide / 230)), w = Math.ceil(wide / scale);
    canvas.parentElement.style.aspectRatio = "auto"; // only there to keep the place until now
    canvas.style.width = (w * scale) / ratio + "px";
    canvas.style.height = (H * scale) / ratio + "px";
    if (w === canvas.width && sky) return;
    canvas.width = W = w; canvas.height = H;
    sunX = Math.round(W * 0.6);
    paintSky();
    draw();
  }

  let last = 0, running = false;
  function frame(now) {
    if (now - last >= 30) { // about 30 pictures a second: enough for pixels, easy on the battery
      step(Math.min(0.1, (now - last) / 1000));
      last = now;
      draw();
      // with animations turned off, only while the headlights have something to do
      if (still.matches && !thanking() && !waving() && !sleepy) { running = false; return; }
    }
    requestAnimationFrame(frame);
  }
  function run() {
    if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); }
  }
  /** With animations turned off on the device: a still picture, one headlight up. */
  function start() {
    rest["-1"] = still.matches ? 1 : 0; rest["1"] = 0;
    if (still.matches) { arrivalAt = NEVER; bend = 1.6; step(0); draw(); }
    else run();
  }

  // ------------------------------------------------------------------ what people do
  let holding = 0, held = false, taps = 0, lastTap = 0;
  canvas.addEventListener("pointerdown", () => {
    held = false;
    clearTimeout(holding);
    holding = setTimeout(() => { held = sleepy = true; run(); }, 350);
  });
  const release = () => { clearTimeout(holding); if (sleepy) { sleepy = false; quiet(3); } };
  for (const e of ["pointerup", "pointercancel", "pointerleave"]) canvas.addEventListener(e, release);
  canvas.addEventListener("contextmenu", (e) => { if (held) e.preventDefault(); }); // a long press on some phones

  canvas.addEventListener("click", (e) => {
    if (held) { held = false; return; } // the end of a long press
    taps = e.timeStamp - lastTap < 600 ? taps + 1 : 1;
    lastTap = e.timeStamp;
    if (taps === 5) {
      taps = 0;
      winkUntil["-1"] = winkUntil["1"] = -1;
      waveAt = time;
      quiet(WAVE_S + 3);
      run();
      return;
    }
    const r = canvas.getBoundingClientRect(), side = ((e.clientX - r.left) / r.width) * W < carMiddle(carZ()) ? -1 : 1;
    if (still.matches) { rest[side] = 1 - rest[side]; step(0); draw(); return; }
    wink(side);
    quiet(4);
  });

  // the download itself is the browser's business: this only watches
  document.querySelector(".download").addEventListener("click", () => {
    thanksAt = time;
    quiet(THANKS_S + 3);
    run();
  });

  new ResizeObserver(fit).observe(canvas.parentElement);
  still.addEventListener("change", start);
  for (let i = 0; i < 60; i++) step(1 / 60); // spread the forest out before the first picture
  if (!still.matches) { arrivalAt = time; nextWink = time + ARRIVAL_S; } // drives in, then winks hello
  fit();
  start();
})();
