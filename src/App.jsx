import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Mail, FileText, Linkedin } from "lucide-react";
import ThemePicker, { useTheme } from "./ThemePicker";
import MessageBox from "./MessageBox";
import { sceneLayers, smallOf, startFull, fullLoads } from "./sceneImages";
import "./hex.css";

const user = "jasper.j.blank";
const domain = "gmail.com";
const linkedinUrl = "https://www.linkedin.com/in/jasper-blank";
const xUrl = "https://x.com/JasperBlank2001";

function XIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"
      />
    </svg>
  );
}

const isExternal = (href) => /^https?:\/\//.test(href);

// The categories, top to bottom. Each is a band of rows under a widened line with its name on it.
const FLY_MS = 520; // one tile flying out of its pile
const LOCK_AT = 0.6; // the pile locks open once this share of the unstacking has played
const STAGGER_MS = 110; // wait between one tile leaving and the next

const categories = ["Posts", "Research", "Games & tools"];

// One hexagon each: the title sits in the top half, the picture in the bottom half.
// `pos` is the picture's object-position; `description` is read by screen readers and search engines.
const items = [
  {
    kind: "Master's thesis",
    title: "Stereo-endoscopic vessel targeting",
    cat: "Research",
    href: "/vessel-targeting/",
    img: "/vessel-targeting/digital-twin.webp",
    description:
      "An 8 mm probe with two micro-endoscopes that finds a blood vessel and steers a needle to it, built from scratch at the Surgical Robotics Lab, University of Twente.",
  },
  {
    kind: "LessWrong",
    title: "Is GPT 2XL already clean?",
    cat: "Posts",
    href: "https://www.lesswrong.com/posts/drMv4SM2gaxk3oz3m/is-gpt-2xl-already-clean",
    img: "/hex/gpt2xl.webp",
    description:
      "Opus 5.5 is able to identify 3-19% of the neurons of GPT 2-XL based on activations, up from the 0.3% that GPT-4 achieved in 2023.",
  },
  {
    kind: "Internship",
    title: "Surgical warming blanket control",
    cat: "Research",
    href: "/warming-control/",
    img: "/warming-control/bench-setup.webp",
    description:
      "Closed-loop temperature control for the Mistral-Air MA1200 surgical warming system. R&D internship at TSC Life Sciences, February to May 2026, graded 8/10.",
  },
  {
    kind: "Live map",
    title: "AI safety research map",
    cat: "Research",
    href: "/ai-safety-map/",
    img: "/hex/ai-safety-map.webp",
    description:
      "A live map of AI safety research: papers and posts sorted into research areas, with the open questions in each.",
  },
  {
    kind: "LessWrong",
    title: "What rogue agent swarms might look like",
    cat: "Posts",
    href: "https://www.lesswrong.com/posts/G9nZfbtYuBqhK2vwJ/what-rogue-agent-swarms-might-look-like",
    img: "/hex/agent-swarms.webp",
    description: "An article on what rogue swarms of AI agents might look like.",
  },
  {
    kind: "Dutch policy plan",
    title: "AI 2040 Netherlands",
    cat: "Posts",
    href: "/ai2040netherlands/",
    img: "/hex/ai2040.webp",
    pos: "0% 50%",
    description:
      "A policy plan in Dutch on how prepared the Netherlands is for advanced AI by 2040, with a dashboard of official CPB series.",
  },
  {
    kind: "Epistemics tool",
    title: "Epistack claim source map",
    cat: "Research",
    href: "/epistack/",
    img: "/hex/epistack.webp",
    pos: "50% 0%",
    description:
      "A three-layer tool for contested claims: verbatim source quotes, a typed tree of Update Nodes, and a per-reader probability on top.",
  },
  {
    kind: "Game on itch.io",
    title: "You are a tornado",
    cat: "Games & tools",
    href: "https://jasperblank.itch.io/you-are-a-tornado",
    img: "/hex/tornado.webp",
    description:
      "Experience what it is like to be a tornado and bring ruin upon the land. An incremental game made in Godot, playable in the browser or as a Windows download.",
  },
  {
    kind: "Bluff game",
    title: "Mind Chess",
    cat: "Games & tools",
    href: "/mind-chess/",
    img: "/hex/mind-chess.webp",
    description:
      "A two-player bluff game: keep saying Check until someone commits to Checkmate. You win by calling it just before your opponent does.",
  },
  {
    kind: "Game and bot",
    title: "1D Chess",
    cat: "Games & tools",
    href: "/1d-chess/",
    img: "/hex/1d-chess.webp",
    description:
      "Chess collapsed to a single rank, with reachable-position graph and winning-tree viewers and a search bot.",
  },
  {
    kind: "Game and bot",
    title: "Hex Tic Tac Toe",
    cat: "Games & tools",
    href: "/hex-tictactoe.html",
    img: "/hex/hex-tictactoe.webp",
    description:
      "Tic-tac-toe on an infinite hexagonal grid. Players alternate two-move turns, racing to get six in a row, against an AI opponent.",
  },
  {
    kind: "Tool",
    title: "Boardgame Scorekeeper",
    cat: "Games & tools",
    href: "/scorekeeper/",
    img: "/hex/scorekeeper.webp",
    pos: "0% 50%",
    description:
      "Per-game score templates (Azul, Wingspan and more) with a fast score calculator. Everything stays in your browser.",
  },
];

const SQRT3 = Math.sqrt(3);

// ---------- Geometry ----------
// Everything sits on one flat-top hexagon lattice. Outlines run clockwise on screen.

const hexVerts = (cx, cy, r) =>
  Array.from({ length: 6 }, (_, k) => {
    const a = (k * Math.PI) / 3;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  });

const unit = (a, b) => {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const l = Math.hypot(dx, dy) || 1;
  return [dx / l, dy / l];
};

// Outline of one lattice cell, or of several neighbouring cells fused into one tile,
// pulled in by `inset` so that tiles keep an even gap between them.
// Each cell is { c: [x, y] on the plain lattice, s: [dx, dy] its shift }. Cells on either side of a
// widened line have different shifts; the outline then bridges the line with a straight piece.
function fusedOutline(cells, R, inset) {
  // Corners are named by their place on the lattice, so two cells always agree on a shared corner.
  const o = cells[0].c;
  const key = (p) => `${Math.round((p[0] - o[0]) / (R / 2))},${Math.round((p[1] - o[1]) / ((SQRT3 * R) / 2))}`;
  const edges = new Map();
  for (const { c, s } of cells) {
    const v = hexVerts(c[0], c[1], R);
    for (let k = 0; k < 6; k++) {
      const a = v[k];
      const b = v[(k + 1) % 6];
      edges.set(`${key(a)}>${key(b)}`, { a, b, s });
    }
  }
  const next = new Map();
  for (const [k, e] of edges) {
    const [ka, kb] = k.split(">");
    if (!edges.has(`${kb}>${ka}`)) next.set(ka, e); // an edge shared by two cells is inside the tile
  }
  const first = next.values().next().value;
  const chain = [];
  let e = first;
  do {
    chain.push(e);
    e = next.get(key(e.b));
  } while (e && e !== first && chain.length < 500);
  const loop = [];
  chain.forEach((cur, i) => {
    const prev = chain[(i + chain.length - 1) % chain.length];
    if (prev.s[0] !== cur.s[0] || prev.s[1] !== cur.s[1]) loop.push([prev.b[0] + prev.s[0], prev.b[1] + prev.s[1]]);
    loop.push([cur.a[0] + cur.s[0], cur.a[1] + cur.s[1]]);
  });
  return loop.map((v, i) => {
    const d1 = unit(loop[(i + loop.length - 1) % loop.length], v);
    const d2 = unit(v, loop[(i + 1) % loop.length]);
    const n = [-d1[1] - d2[1], d1[0] + d2[0]]; // sum of the two inward normals
    const denom = 1 + (d1[1] * d2[1] + d1[0] * d2[0]);
    return [v[0] + (n[0] * inset) / denom, v[1] + (n[1] * inset) / denom];
  });
}
// Rounds every corner of a polygon. Returns the SVG path and the same outline as short straight segments.
function rounded(pts, corner) {
  const f = (p) => `${p[0].toFixed(2)} ${p[1].toFixed(2)}`;
  const flat = [];
  let d = "";
  pts.forEach((v, k) => {
    const p = pts[(k + pts.length - 1) % pts.length];
    const n = pts[(k + 1) % pts.length];
    const c = Math.min(corner, Math.hypot(p[0] - v[0], p[1] - v[1]) / 2.2, Math.hypot(n[0] - v[0], n[1] - v[1]) / 2.2);
    const up = unit(v, p);
    const un = unit(v, n);
    const a = [v[0] + up[0] * c, v[1] + up[1] * c];
    const b = [v[0] + un[0] * c, v[1] + un[1] * c];
    d += `${k === 0 ? "M" : "L"}${f(a)} Q${f(v)} ${f(b)} `;
    flat.push(a);
    for (let s = 1; s <= 4; s++) {
      const t = s / 4;
      const q = (i) => (1 - t) * (1 - t) * a[i] + 2 * (1 - t) * t * v[i] + t * t * b[i];
      flat.push([q(0), q(1)]);
    }
  });
  return { d: d + "Z", flat };
}

// The faces you see when an outline is pushed `depth` pixels down the screen.
// facing "down": the sides of a raised tile. facing "up": the far inner walls of a socket.
// Each face carries u in [-1, 1]: which way it leans left or right, used to shade it.
function faces(flat, depth, facing) {
  const out = [];
  for (let i = 0; i < flat.length; i++) {
    const a = flat[i];
    const b = flat[(i + 1) % flat.length];
    const d = unit(a, b);
    const nx = d[1]; // outward normal
    const ny = -d[0];
    if (facing === "down" ? ny <= 0.03 : ny >= -0.03) continue;
    const p = (q, dy) => `${q[0].toFixed(2)},${(q[1] + dy).toFixed(2)}`;
    out.push({ points: `${p(a, 0)} ${p(b, 0)} ${p(b, depth)} ${p(a, depth)}`, u: nx });
  }
  return out;
}

const sideFill = (u) => `hsl(var(--side-hs) calc(var(--side-l) - ${(8 * u).toFixed(1)}%))`; // edge of a paper tile, lit from the upper left
const wallFill = (u) => `hsl(var(--wall-hs) calc(var(--wall-l) + ${(7 * u).toFixed(1)}%))`; // inside wall of a socket

function Faces({ list, fill }) {
  return list.map((q, i) => {
    const c = fill(q.u);
    return <polygon key={i} points={q.points} style={{ fill: c, stroke: c }} strokeWidth="0.6" strokeLinejoin="round" />;
  });
}

// What you see through the empty hexagons: three painted layers of a greenhouse (tools/make_scene.py),
// fixed to the window. Scrolling the page from top to bottom slides each layer from its top to its
// bottom; the taller a layer, the further it travels, so near leaves pass faster than the far dome.
// The layers only move up and down, and only with scrolling: the pointer does not move them.
// The pictures themselves are loaded in sceneImages.js, before the page is first drawn.

// Shows the full picture of a layer straight away if it was loaded on an earlier visit (a reload or
// a repeat visit). If not, shows the small copy and swaps in the full one once it has downloaded
// and decoded, so the swap never shows a half-loaded picture.
function SceneLayer({ src }) {
  const [ready, setReady] = useState(startFull);
  useEffect(() => {
    let live = true;
    fullLoads[src].then((ok) => live && ok && setReady(true));
    return () => {
      live = false;
    };
  }, [src]);
  return <img src={ready ? src : smallOf(src)} alt="" decoding="sync" />;
}

// `full` is the page's height with every pile unstacked. The layers move against that fixed length,
// not the page's current height, so opening or stacking a pile does not shift the scene.
function Scene({ full }) {
  const box = useRef(null);
  const fullRef = useRef(full);
  fullRef.current = full;
  useEffect(() => {
    let raf = 0;
    // On a phone the address bar slides away and back while scrolling, which changes the window's
    // height. The scene is sized against the height with the bar away (100lvh), which stays the
    // same, so the layers do not jump when the bar moves.
    const probe = document.createElement("div");
    probe.style.cssText = "position:fixed;top:0;left:0;width:0;height:100lvh;visibility:hidden;pointer-events:none";
    document.body.appendChild(probe);
    let vh = 0;
    const measure = () => {
      vh = probe.offsetHeight || window.innerHeight;
    };
    measure();
    const draw = () => {
      raf = 0;
      const vw = window.innerWidth;
      const room = Math.max(1, fullRef.current - vh);
      const p = Math.min(1, Math.max(0, window.scrollY / room));
      sceneLayers.forEach((l, i) => {
        const el = box.current.children[i];
        const dw = Math.max(vw, 960, (vh * l.min * l.w) / l.h);
        const dh = (dw * l.h) / l.w;
        const x = (vw - dw) / 2;
        const y = Math.min(0, Math.max(vh - dh, -p * (dh - vh)));
        el.style.width = `${dw}px`;
        el.style.height = `${dh}px`;
        el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      });
    };
    const ask = () => {
      if (!raf) raf = requestAnimationFrame(draw);
    };
    draw();
    // index.html draws the top of the scene itself so it is there from the first frame. Once the
    // layers here are ready to paint they cover it, and it can go.
    const first = document.getElementById("first");
    if (first)
      Promise.all([...box.current.children].map((el) => el.decode().catch(() => {}))).then(() =>
        requestAnimationFrame(() => first.remove()),
      );
    window.addEventListener("scroll", ask, { passive: true });
    const resized = () => {
      measure();
      ask();
    };
    window.addEventListener("resize", resized);
    const ro = new ResizeObserver(ask); // the page gets taller or shorter when the grid reflows
    ro.observe(document.documentElement);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", ask);
      window.removeEventListener("resize", resized);
      ro.disconnect();
      probe.remove();
    };
  }, []);
  return (
    <div className="scene" ref={box} aria-hidden="true">
      {sceneLayers.map((l) => (
        <SceneLayer key={l.src} src={l.src} />
      ))}
    </div>
  );
}

function useWidth() {
  const [w, setW] = useState(() => document.documentElement.clientWidth);
  useLayoutEffect(() => {
    const update = () => setW(document.documentElement.clientWidth);
    const ro = new ResizeObserver(update);
    ro.observe(document.documentElement);
    return () => ro.disconnect();
  }, []);
  return w;
}

export default function PersonalWebsite() {
  const W = useWidth();
  const { choice, theme, setChoice } = useTheme();
  const [slam, setSlam] = useState(null); // index of the hexagon that was just clicked
  const [expand, setExpand] = useState(null); // screen rect the opening hexagon grows from
  const timer = useRef(0);
  // Each pile is "closed", "opening" (unstacking while the pointer rests on it) or "open" (locked).
  const [pileState, setPileState] = useState(["closed", "closed", "closed"]);
  const [pileFast, setPileFast] = useState([false, false, false]);
  const pileTimer = useRef([0, 0, 0]);
  const pileOpenedAt = useRef([0, 0, 0]);
  const setPile = (gi, state, fast) => {
    clearTimeout(pileTimer.current[gi]);
    if (state === "open") pileOpenedAt.current[gi] = performance.now();
    setPileState((list) => list.map((v, k) => (k === gi ? state : v)));
    setPileFast((list) => list.map((v, k) => (k === gi ? fast : v)));
  };
  const pileEnter = (e, gi, n) => {
    if (e.pointerType !== "mouse" || pileState[gi] !== "closed") return;
    setPile(gi, "opening", false);
    pileTimer.current[gi] = setTimeout(() => setPile(gi, "open", false), LOCK_AT * (FLY_MS + (n - 1) * STAGGER_MS));
  };
  const pileLeave = (gi) => {
    if (pileState[gi] === "opening") setPile(gi, "closed", false);
  };
  const pileClick = (gi) => {
    // A click finishes the unstacking at once. On a pile that is already open it stacks it again
    // (but not in the moment right after it locked, when the click was meant to hurry it).
    if (pileState[gi] !== "open") setPile(gi, "open", true);
    else if (performance.now() - pileOpenedAt.current[gi] > 500) setPile(gi, "closed", false);
  };

  // Coming back with the browser's back button restores the page as it was left: put the hexagons back.
  useEffect(() => {
    const reset = () => {
      setSlam(null);
      setExpand(null);
    };
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);

  const g = useMemo(() => {
    // R is the lattice radius; tiles are drawn `gap` apart. `thick` is how far a tile stands
    // above the grey frame, `deep` how far an empty socket goes down.
    // Each category is a band of rows. The zigzag line above it is widened by `wide` and carries
    // its name: every row from there on moves that much further down.
    const cols = W >= 860 ? 3 : 2;
    const R = Math.min(150, (W - 24) / (cols === 3 ? 5 : 3.5));
    const piled = cols === 3; // wide screens: each category is a pile that unstacks; phones show every tile
    const wide = piled ? 0 : R * 0.3;
    const gap = Math.max(10, R * 0.13);
    const thick = R * 0.075;
    const deep = R * 0.12;
    const r = R - gap / SQRT3;
    const h = SQRT3 * r;
    const dx = 1.5 * R;
    const dy = SQRT3 * R;
    const corner = r * 0.1;
    const x0 = (W - (2 * R + (cols - 1) * dx)) / 2 + R;
    const padTop = 22 + thick;
    // yH is the centre line of the name tile's even columns.
    const yH = cols === 3 ? padTop + dy : padTop + dy / 2;
    const firstRow = cols === 3 ? 1 : 2;

    // Below the opening screen the bands of tiles spread over as many columns as fit, up to five.
    // The lattice stays where it is, so extra columns are added left and right of the first three.
    // (Four would hang off one side of the centred name tile and needs the same width as five.)
    const band = cols === 3 ? (W >= 8 * R + 48 ? [-1, 0, 1, 2, 3] : [0, 1, 2]) : [0, 1];
    // A row that is not full keeps its tiles side by side, in the middle (or one column right of it).
    const rowCols = (k) => {
      const off = (band.length === 5 ? Math.ceil : Math.floor)((band.length - k) / 2);
      return band.slice(off, off + k);
    };

    const groups = categories.map((name) => ({ name, list: items.filter((it) => it.cat === name) }));
    const startRow = []; // the row each category starts on
    let row = firstRow;
    for (const grp of groups) {
      startRow.push(row);
      row += Math.ceil(grp.list.length / band.length);
    }
    let lastRow = row - 1;

    const shift = (c, rw) => [0, wide * startRow.filter((s) => s <= rw).length];
    const plain = (c, rw) => [x0 + c * dx, yH + rw * dy + (c % 2 ? dy / 2 : 0)];
    const at = (c, rw) => {
      const p = plain(c, rw);
      const s = shift(c, rw);
      return [p[0] + s[0], p[1] + s[1]];
    };

    // The name tile: neighbouring cells fused into one.
    const nameAt = cols === 3 ? [[0, 0], [2, 0], [1, -1], [1, 0]] : [[0, 0], [0, 1], [1, 0], [1, 1]];
    const name = rounded(
      fusedOutline(nameAt.map(([c, rw]) => ({ c: plain(c, rw), s: shift(c, rw) })), R, gap / 2),
      corner
    );
    const pad = R * 0.1;
    const left = at(0, 0)[0] - R / 2 + pad;
    const text =
      cols === 3
        ? { left, top: yH - dy * 0.54, width: at(2, 0)[0] + R / 2 - pad - left, height: dy }
        : { left, top: yH + dy * 0.3, width: 2.5 * R - 2 * pad, height: dy * 0.9 };
    const mid = at(1, 0)[0];
    const logo = cols === 3 ? { x: mid, y: yH - dy * 0.63 } : { x: x0, y: yH - dy * 0.14 }; // where "Hi," goes
    // Phones: the name tile is four hexagons in a zigzag. "Hi," sits in the top one, the name and
    // introduction across the middle two, the contact links in the bottom one.
    const links =
      cols === 3
        ? { left: mid - R, top: yH + dy / 2 - R * 0.03, width: 2 * R }
        : { left: at(1, 1)[0] - R, top: at(1, 1)[1] - R * 0.33, width: 2 * R };

    // Where every tile goes, and where the category names sit on their lines.
    const placed = [];
    const labels = [];
    const taken = new Set(nameAt.map(([c, rw]) => `${c},${rw}`));
    if (!piled) groups.forEach((grp, gi) => {
      grp.list.forEach((it, j) => {
        const n = band.length;
        const inRow = Math.floor(j / n);
        const k = Math.min(n, grp.list.length - inRow * n); // tiles in this row
        const c = rowCols(k)[j % n];
        const rw = startRow[gi] + inRow;
        const [cx, cy] = at(c, rw);
        taken.add(`${c},${rw}`);
        placed.push({ it, i: items.indexOf(it), cx, cy });
        // The names line up under each other: each sits over its band's tile in the first main column.
        if (inRow === 0 && c === 0) {
          // on the widened line, above the flat top edge of that tile
          labels.push({ key: grp.name, name: grp.name, x: cx, y: cy - dy / 2 - wide / 2 + thick * 0.2 });
        }
      });
    });

    // Piles: the three cells under the name tile each hold a category. Its tiles lie stacked there
    // and fly out to the empty cells around it (five columns) or straight down below it (three).
    const piles = [];
    if (piled) {
      const around =
        band.length === 5
          ? [
              [[-1, 0], [-1, 1], [0, 2]],
              [[3, 0], [3, 1], [2, 2], [3, 2]],
              [[1, 2], [0, 3], [2, 3], [1, 3], [1, 4]],
            ]
          : [[], [], []];
      const bases = [[0, 1], [2, 1], [1, 1]]; // left, right, bottom middle
      groups.forEach((grp, gi) => {
        const base = bases[gi];
        const [bx, by] = at(base[0], base[1]);
        taken.add(`${base[0]},${base[1]}`);
        piles.push({ name: grp.name, n: grp.list.length, x: bx, y: by });
        grp.list.forEach((it, j) => {
          const [c, rw] = around[gi][j] ?? [base[0], base[1] + 1 + j];
          const [cx, cy] = at(c, rw);
          lastRow = Math.max(lastRow, rw);
          placed.push({ it, i: items.indexOf(it), cx, cy, pile: gi, order: j, fx: bx - cx, fy: by - cy });
        });
      });
    }

    // Every other cell on screen is an empty socket: a hole in the frame, with a window in it.
    const sockets = [];
    const cMin = Math.floor((-R - x0) / dx) - 1;
    const cMax = Math.ceil((W + R - x0) / dx) + 1;
    for (let c = cMin; c <= cMax; c++) {
      for (let rw = -2; rw <= lastRow + 2; rw++) {
        if (!taken.has(`${c},${rw}`)) sockets.push(at(c, rw));
      }
    }

    const cell = rounded(fusedOutline([{ c: [r, h / 2], s: [0, 0] }], R, gap / 2), corner); // one tile, in its own box
    const socket = rounded(fusedOutline([{ c: [0, 0], s: [0, 0] }], R, gap / 2), corner); // one socket, centred on 0,0
    const height = at(1, lastRow)[1] + dy * 0.75;
    const frame =
      `M0 0H${W}V${height}H0Z` +
      sockets.map((c) => rounded(fusedOutline([{ c, s: [0, 0] }], R, gap / 2), corner).d).join("");
    return {
      cols, R, r, h, dy, thick, deep, name, text, logo, links, cell, socket, placed, piles, labels, sockets, frame, height,
    };
  }, [W]);

  const { cols, R, r, h, dy, thick, deep } = g;

  // The light under a floating tile: a blurred amber hexagon, drawn as an SVG background.
  // (A CSS blur filter here was painted underneath the neighbouring hexagons.)
  const glowPad = R * 0.34;
  const glowSvg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${2 * r + 2 * glowPad}" height="${h + 2 * glowPad}">` +
    `<filter id="b" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="${R * 0.085}"/></filter>` +
    `<path transform="translate(${glowPad} ${glowPad})" d="${g.cell.d}" fill="${theme.vars["--light"]}" stroke="${theme.vars["--light"]}" stroke-width="${R * 0.08}" filter="url(#b)"/></svg>`;
  const glowImg = `url("data:image/svg+xml,${encodeURIComponent(glowSvg)}")`;

  const prefetched = useRef(new Set());
  const prefetch = (href) => {
    if (isExternal(href) || prefetched.current.has(href)) return;
    prefetched.current.add(href);
    const link = document.createElement("link");
    link.rel = "prefetch";
    link.href = href;
    document.head.appendChild(link);
  };

  // The link opens at once, as a normal link; the slam and the growing hexagon play while it loads.
  const onOpen = (e, i, href) => {
    setSlam(i);
    clearTimeout(timer.current);
    const sameTab = !isExternal(href) && e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;
    if (sameTab) {
      const b = e.currentTarget.getBoundingClientRect();
      const scale = (2.4 * Math.hypot(window.innerWidth, window.innerHeight)) / b.width;
      setExpand({ left: b.left, top: b.top, width: b.width, height: b.height, scale });
      timer.current = setTimeout(() => {
        setSlam(null);
        setExpand(null);
      }, 4000);
    } else {
      timer.current = setTimeout(() => setSlam(null), 520);
    }
  };

  // Tiles start on a whole screen pixel (not a whole CSS pixel: Windows often scales by 125% or
  // 150%), so they do not shift against the frame by a pixel as the page scrolls.
  const dpr = window.devicePixelRatio || 1;
  const snap = (v) => Math.round(v * dpr) / dpr;
  const cellSides = faces(g.cell.flat, thick, "down");
  // The page ends just below the lowest thing on show: the piles, plus the tiles of every pile
  // that is unstacked. (Never shorter than the window.)
  const lowest = g.piles.length
    ? Math.max(...g.piles.map((pl) => pl.y), ...g.placed.filter((t) => pileState[t.pile] !== "closed").map((t) => t.cy))
    : null;
  const pageHeight = lowest === null ? `${g.height}px` : `min(${g.height}px, max(${lowest + dy * 0.75}px, 100vh))`;
  const contact = (
    <nav className="links" aria-label="Contact" style={{ ...g.links, top: g.links.top - (cols === 3 ? 0 : thick) }}>
      <a className="link" href={linkedinUrl} target="_blank" rel="noopener noreferrer" data-umami-event="Contact link" data-umami-event-which="LinkedIn">
        <Linkedin size={17} aria-hidden="true" /> LinkedIn
      </a>
      {xUrl && (
        <a className="link" href={xUrl} target="_blank" rel="noopener noreferrer" data-umami-event="Contact link" data-umami-event-which="X">
          <XIcon /> X
        </a>
      )}
      <a className="link" href="/JasperBlank_CV.pdf" data-umami-event="Contact link" data-umami-event-which="CV">
        <FileText size={17} aria-hidden="true" /> CV
      </a>
      <button
        type="button"
        className="link"
        data-umami-event="Contact link"
        data-umami-event-which="Email"
        onClick={() => {
          window.location.href = `mailto:${[user, domain].join("@")}`;
        }}
      >
        <Mail size={17} aria-hidden="true" /> Contact
      </button>
    </nav>
  );

  return (
    <div
      className={`page cols-${cols}`}
      style={{
        height: pageHeight,
        "--R": R,
        "--thick": `${thick}px`,
        "--hex": `path("${g.cell.d}")`,
        "--glow-img": glowImg,
        "--glow-pad": `${glowPad}px`,
      }}
    >
      <Scene full={g.height} />

      {/* The grey frame, with a hole for every empty cell. Each hole shows its far inner walls
          and a pane of glass; the greenhouse is what lies behind. */}
      <svg className="sockets" aria-hidden="true">
        <defs>
          <clipPath id="socket-clip">
            <path d={g.socket.d} />
          </clipPath>
          <g id="socket">
            <g clipPath="url(#socket-clip)">
              <polygon
                className="socket-glare"
                points={`${-0.95 * r},${-0.08 * h} ${-0.25 * r},${-0.5 * h} ${0.12 * r},${-0.5 * h} ${-0.95 * r},${0.3 * h}`}
              />
              <polygon
                className="socket-glare"
                points={`${-0.2 * r},${0.5 * h} ${0.95 * r},${-0.18 * h} ${0.95 * r},${-0.06 * h} ${-0.06 * r},${0.5 * h}`}
              />
              <Faces list={faces(g.socket.flat, deep, "up")} fill={wallFill} />
            </g>
            <path className="socket-rim" d={g.socket.d} />
          </g>
        </defs>
        <path className="frame" d={g.frame} fillRule="evenodd" />
        {g.sockets.map(([x, y]) => (
          <use key={`${x.toFixed(0)},${y.toFixed(0)}`} href="#socket" x={x} y={y} />
        ))}
      </svg>

      <ThemePicker choice={choice} setChoice={setChoice} />
      <MessageBox mailTo={[user, domain].join("@")} />

      <header className="name-tile">
        <svg className="name-shape" aria-hidden="true">
          <g transform={`translate(0 ${-thick})`}>
            <Faces list={faces(g.name.flat, thick, "down")} fill={sideFill} />
            <path className="tile-top" d={g.name.d} />
          </g>
        </svg>
        <p className="hi" aria-hidden="true" style={{ left: g.logo.x, top: g.logo.y - thick }}>
          Hi,
        </p>
        <div className="name-text" style={{ ...g.text, top: g.text.top - thick }}>
          <h1>
            <span className="sr-only">Hi, </span>I'm Jasper Blank
          </h1>
          <p className="tagline">
            Robotics engineer moving into AI safety. I research how AI models work on the inside and where their
            values come from.
          </p>
        </div>
        {contact}
      </header>

      <main>
        {g.labels.map((l) => (
          <h2 key={l.key} className="cat" style={{ left: l.x, top: l.y }}>
            {l.name}
          </h2>
        ))}
        <ul className="cells">
          {g.placed.map(({ it, i, cx, cy, pile, order, fx, fy }) => {
            const ext = isExternal(it.href);
            return (
              <li
                key={it.title}
                className={`cell${slam === i ? " is-slam" : ""}${
                  pile === undefined ? "" : ` piled${pileState[pile] === "closed" ? " is-stowed" : ""}${pileFast[pile] ? " is-fast" : ""}`
                }`}
                inert={pile !== undefined && pileState[pile] !== "open"}
                style={{
                  left: snap(cx - r),
                  top: snap(cy - h / 2 - thick),
                  width: 2 * r,
                  height: h,
                  ...(pile === undefined ? {} : { "--fx": `${fx}px`, "--fy": `${fy}px`, "--delay": `${order * STAGGER_MS}ms` }),
                }}
              >
                <a
                  className="hit"
                  href={it.href}
                  data-umami-event="Open tile"
                  data-umami-event-title={it.title}
                  {...(ext ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  onPointerEnter={() => prefetch(it.href)}
                  onFocus={() => prefetch(it.href)}
                  onClick={(e) => onOpen(e, i, it.href)}
                >
                  <span className="sr-only">
                    {it.title}. {it.kind}. {it.description}
                    {ext ? " Opens in a new tab." : ""}
                  </span>
                </a>
                <span className="glow" aria-hidden="true" />
                <span className="tilt-a" aria-hidden="true">
                  <span className="tilt-b">
                    <span className="slab">
                      <svg className="side" width={2 * r} height={h}>
                        <Faces list={cellSides} fill={sideFill} />
                      </svg>
                      <span className="plaque">
                        <span className="plaque-top">
                          <span className="title">{it.title}</span>
                        </span>
                        <img
                          className="plaque-img"
                          src={it.img}
                          alt=""
                          loading={i < 6 ? "eager" : "lazy"}
                          style={it.pos ? { objectPosition: it.pos } : undefined}
                        />
                        <svg className="rim" width={2 * r} height={h}>
                          <path d={g.cell.d} />
                        </svg>
                      </span>
                    </span>
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
        {g.piles.map((pl, gi) => {
          const state = pileState[gi];
          const step = thick * 0.25; // how far each stacked tile stands above the one below
          const up = state === "closed" ? 1 : 0;
          return (
            <div
              key={pl.name}
              className={`pile is-${state}${pileFast[gi] ? " is-fast" : ""}`}
              style={{ left: snap(pl.x - r), top: snap(pl.y - h / 2 - thick), width: 2 * r, height: h }}
            >
              {Array.from({ length: pl.n }, (_, k) => (
                <svg
                  key={k}
                  className="pile-layer"
                  aria-hidden="true"
                  width={2 * r}
                  height={h}
                  style={{ translate: `0 ${-k * step * up}px` }}
                >
                  <Faces list={cellSides} fill={sideFill} />
                  <path className="tile-top" d={g.cell.d} />
                </svg>
              ))}
              <span className="pile-cover" aria-hidden="true" style={{ translate: `0 ${-pl.n * step * up}px` }}>
                <svg className="pile-layer" width={2 * r} height={h}>
                  <Faces list={cellSides} fill={sideFill} />
                  <path className="tile-top" d={g.cell.d} />
                </svg>
                <span className="pile-name">{pl.name}</span>
              </span>
              <button
                type="button"
                className="pile-hit"
                aria-expanded={state === "open"}
                onPointerEnter={(e) => pileEnter(e, gi, pl.n)}
                onPointerLeave={() => pileLeave(gi)}
                onClick={() => pileClick(gi)}
              >
                <span className="sr-only">
                  {pl.name}: {pl.n} tiles. {state === "open" ? "Stack them again." : "Spread them out."}
                </span>
              </button>
            </div>
          );
        })}
      </main>

      {expand && (
        <div
          className="expander"
          aria-hidden="true"
          style={{
            left: expand.left,
            top: expand.top,
            width: expand.width,
            height: expand.height,
            "--scale": expand.scale,
          }}
        />
      )}
    </div>
  );
}
