// The three background layers, far to near. Each has a full-size picture and a small copy
// (made by tools/make_scene.py) that loads almost at once.
//
// A first visit starts with the small copies, and Scene swaps each for its full picture once that
// has arrived. When all three full pictures have loaded, that is remembered; on a reload or a
// later visit the page then starts with the full pictures straight away (they are in the
// browser's cache), so the background does not go blurry and sharpen again on every load. If the
// cache was emptied in between, the small copies drawn by index.html show until they arrive.
export const sceneLayers = [
  { src: "/scene/far.webp", w: 1400, h: 1600, min: 1.12 },
  { src: "/scene/mid.webp", w: 1400, h: 2100, min: 1.45 },
  { src: "/scene/near.webp", w: 1400, h: 2700, min: 1.9 },
];

export const smallOf = (src) => src.replace(".webp", "-small.webp");

const KEY = "jb-scene-full";
const recall = () => {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
};
export const startFull = recall(); // the full pictures were loaded on an earlier visit

export const fullLoads = {}; // src -> promise: true once the full picture can be drawn
for (const { src } of sceneLayers) {
  const img = new Image();
  img.src = src;
  fullLoads[src] = img.decode().then(
    () => true,
    () => false,
  );
}
Promise.all(Object.values(fullLoads)).then((all) => {
  try {
    if (all.every(Boolean)) localStorage.setItem(KEY, "1");
    else localStorage.removeItem(KEY);
  } catch {
    // private mode: every visit simply starts with the small copies
  }
});
