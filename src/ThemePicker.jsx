import { useEffect, useLayoutEffect, useRef, useState } from "react";

// Every colour of the front page lives here, one set per theme. Picking a theme writes the set
// onto <html> as CSS variables; hex.css only ever reads the variables.
export const themes = [
  {
    id: "sandstone",
    name: "Sandstone",
    note: "Warm stone, light",
    scheme: "light",
    vars: {
      "--frame": "hsl(32 17% 57%)",
      "--frame-rim": "hsl(32 22% 69%)",
      "--floor": "#4fa58f",
      "--paper": "#faf5ec",
      "--rim": "rgb(255 255 255 / 0.6)",
      "--ink": "#2a2018",
      "--ink-soft": "#6f5f50",
      "--on-frame": "#2a2018",
      "--light": "#ff9a3c",
      "--light-ink": "#b0560a",
      "--side-hs": "32 22%",
      "--side-l": "80%",
      "--wall-hs": "24 24%",
      "--wall-l": "28%",
    },
  },
  {
    id: "workshop",
    name: "Workshop",
    note: "Cool grey, light",
    scheme: "light",
    vars: {
      "--frame": "hsl(207 11% 55%)",
      "--frame-rim": "hsl(207 14% 66%)",
      "--floor": "#4fa58f",
      "--paper": "#f3f5f7",
      "--rim": "rgb(255 255 255 / 0.55)",
      "--ink": "#14202a",
      "--ink-soft": "#566877",
      "--on-frame": "#14202a",
      "--light": "#ffb648",
      "--light-ink": "#b56a00",
      "--side-hs": "207 14%",
      "--side-l": "77%",
      "--wall-hs": "207 22%",
      "--wall-l": "27%",
    },
  },
  {
    id: "night",
    name: "Night shift",
    note: "Charcoal, dark",
    scheme: "dark",
    vars: {
      "--frame": "hsl(210 14% 25%)",
      "--frame-rim": "hsl(210 14% 34%)",
      "--floor": "#1f5346",
      "--paper": "hsl(210 17% 14%)",
      "--rim": "rgb(255 255 255 / 0.1)",
      "--ink": "#e9eef2",
      "--ink-soft": "#9db0be",
      "--on-frame": "#e9eef2",
      "--light": "#ffb648",
      "--light-ink": "#ffb648",
      "--side-hs": "210 18%",
      "--side-l": "9%",
      "--wall-hs": "210 26%",
      "--wall-l": "12%",
      "--scene-filter": "brightness(0.5) saturate(0.85)",
    },
  },
];

const KEY = "jb-theme";
const read = () => {
  try {
    return localStorage.getItem(KEY) || "system";
  } catch {
    return "system";
  }
};

// Returns the chosen setting ("system" or a theme id), the theme actually shown, and a setter.
export function useTheme() {
  const [choice, setChoice] = useState(read);
  const [dark, setDark] = useState(() => matchMedia("(prefers-color-scheme: dark)").matches);

  useEffect(() => {
    const mq = matchMedia("(prefers-color-scheme: dark)");
    const on = () => setDark(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  const theme = themes.find((t) => t.id === (choice === "system" ? (dark ? "night" : "sandstone") : choice)) ?? themes[0];

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.style.removeProperty("--scene-filter");
    for (const [k, v] of Object.entries(theme.vars)) root.style.setProperty(k, v);
    root.style.colorScheme = theme.scheme;
    try {
      localStorage.setItem(KEY, choice);
      // index.html uses these two before the page script loads
      localStorage.setItem("jb-frame", theme.vars["--frame"]);
      localStorage.setItem("jb-scene-filter", theme.vars["--scene-filter"] ?? "");
    } catch {
      // private mode: the theme simply is not remembered
    }
  }, [theme, choice]);

  return { choice, theme, setChoice };
}

// A thumbnail of a theme: three tiles of its grid.
function Swatch({ t, split }) {
  const hex = (cx, cy, r) =>
    Array.from({ length: 6 }, (_, k) => `${cx + r * Math.cos((k * Math.PI) / 3)},${cy + r * Math.sin((k * Math.PI) / 3)}`).join(" ");
  const v = t.vars;
  return (
    <svg className="swatch" viewBox="0 0 72 46" aria-hidden="true">
      <rect width="72" height="46" fill={v["--frame"]} />
      {split && <rect x="36" width="36" height="46" fill={split.vars["--frame"]} />}
      <polygon points={hex(16, 14, 13)} fill={v["--paper"]} />
      <polygon points={hex(16, 39, 13)} fill={v["--floor"]} />
      <polygon points={hex(37.5, 26.5, 13)} fill={v["--paper"]} stroke={v["--light"]} strokeWidth="2.5" />
      <polygon points={hex(59, 14, 13)} fill={(split ?? t).vars["--floor"]} />
      <polygon points={hex(59, 39, 13)} fill={(split ?? t).vars["--paper"]} />
    </svg>
  );
}

export default function ThemePicker({ choice, setChoice }) {
  const [open, setOpen] = useState(false);
  const box = useRef(null);

  useEffect(() => {
    if (!open) return;
    const away = (e) => {
      if (!box.current?.contains(e.target)) setOpen(false);
    };
    const esc = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  const options = [
    { id: "system", name: "System", note: "Follows your machine", t: themes.find((t) => t.id === "sandstone"), split: themes.find((t) => t.id === "night") },
    ...themes.map((t) => ({ id: t.id, name: t.name, note: t.note, t })),
  ];

  return (
    <div className="theme" ref={box}>
      <button
        type="button"
        className="theme-button"
        aria-label="Choose a theme"
        aria-haspopup="true"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
          <polygon points="21,12 16.5,19.8 7.5,19.8 3,12 7.5,4.2 16.5,4.2" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
          <polygon points="12,12 16.5,19.8 7.5,19.8 3,12 7.5,4.2" fill="currentColor" opacity="0.85" />
        </svg>
      </button>
      {open && (
        <div className="theme-panel" role="radiogroup" aria-label="Theme">
          {options.map((o) => (
            <button
              key={o.id}
              type="button"
              role="radio"
              aria-checked={choice === o.id}
              className="theme-option"
              onClick={() => setChoice(o.id)}
            >
              <Swatch t={o.t} split={o.split} />
              <span className="theme-text">
                <span className="theme-name">
                  {o.name}
                  {choice === o.id && <span className="theme-used"> · in use</span>}
                </span>
                <span className="theme-note">{o.note}</span>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
