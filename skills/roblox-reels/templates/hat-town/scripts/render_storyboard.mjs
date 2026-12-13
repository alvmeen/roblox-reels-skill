import {mkdir, readFile} from "node:fs/promises";
import {resolve} from "node:path";
import {bundle} from "@remotion/bundler";
import {openBrowser, renderStill, selectComposition} from "@remotion/renderer";

const [storyFile, wordsFile, output, fullShotList = "", selection = ""] = process.argv.slice(2);
const story = JSON.parse(await readFile(storyFile, "utf8"));
const words = JSON.parse(await readFile(wordsFile, "utf8"));
const fullShots = new Set(fullShotList.split(",").map(Number));
const selected = new Set(selection.split(",").filter(Boolean).map(Number));
const shots = story.shots.map((shot, index) => {
  const length = Math.round(shot.seconds * 30);
  return {number: index + 1, length};
});
await mkdir(output, {recursive: true});
const chromiumOptions = {gl: "swangle"};
const puppeteerInstance = await openBrowser("chrome", {
  browserExecutable: process.env.CHROMIUM_PATH ?? "/usr/bin/chromium", chromiumOptions,
});
try {
  const serveUrl = await bundle({entryPoint: "src/engine/index.tsx"});
  const options = {serveUrl, puppeteerInstance, chromiumOptions,
    inputProps: {story, words, profile: "scale-matched"}};
  const composition = await selectComposition({...options, id: "StoryEngine"});
  let start = 0;
  for (const shot of shots) {
    const frame = start + Math.round(shot.length * .64);
    start += shot.length;
    if (selected.size && !selected.has(shot.number)) continue;
    const scale = fullShots.has(shot.number) ? 1 : 1/3;
    const filename = resolve(output, `shot-${String(shot.number).padStart(2, "0")}.png`);
    await renderStill({...options, composition, frame, scale, output: filename});
    console.log(JSON.stringify({shot: shot.number, frame, scale, filename}));
  }
} finally {
  await puppeteerInstance.close({silent: true});
}
