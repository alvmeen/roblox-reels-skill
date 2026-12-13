import {mkdir, appendFile, readFile} from "node:fs/promises";
import {resolve} from "node:path";
import {bundle} from "@remotion/bundler";
import {openBrowser, renderFrames, renderMedia, selectComposition} from "@remotion/renderer";

const [storyFile, wordsFile, output, mode, first = "0"] = process.argv.slice(2);
const preview = mode === "animatic";
if (!preview && mode !== "final") throw new Error("Choose animatic or final.");
const story = JSON.parse(await readFile(storyFile, "utf8"));
const words = JSON.parse(await readFile(wordsFile, "utf8"));
const directory = resolve(output);
await mkdir(directory, {recursive: true});
const metrics = resolve(directory, "frames.jsonl");
const chromiumOptions = {gl: "swangle"};
const browserExecutable = process.env.CHROMIUM_PATH ?? "/usr/bin/chromium";
const puppeteerInstance = await openBrowser("chrome", {browserExecutable, chromiumOptions});

try {
  const inputProps = {story, words, profile: "scale-matched", diagnostics: !preview};
  const serveUrl = await bundle({entryPoint: "src/engine/index.tsx"});
  const options = {serveUrl, puppeteerInstance, chromiumOptions, inputProps};
  const composition = await selectComposition({...options, id: "StoryEngine"});
  const media = {
    timeoutInMilliseconds: 120000,
    ...options, composition, codec: "h264", muted: true, x264Preset: "fast",
    crf: preview ? 23 : 16, scale: preview ? 1/3 : 2/3, concurrency: 2,
    onBrowserLog: ({text, type}) => {
      if (type === "error" || text.includes("-stats ")) console.log(text);
    },
  };
  if (preview) {
    await renderMedia({...media, everyNthFrame: 6, outputLocation: resolve(directory, "animatic-picture.mp4"),
      onProgress: ({renderedFrames}) => {
        if (renderedFrames % 30 === 0) console.log("animatic", renderedFrames);
      },
    });
  } else {
    const {onBrowserLog, scale, concurrency, muted} = media;
    const started = performance.now();
    let measured = [];
    let recorded = Promise.resolve();
    const outputDir = resolve(directory, "frames");
    await mkdir(outputDir, {recursive: true});
    const result = await renderFrames({
      ...options, composition, outputDir, onBrowserLog, scale, concurrency, muted, timeoutInMilliseconds: media.timeoutInMilliseconds,
      imageFormat: "jpeg", jpegQuality: 96, frameRange: [Number(first), composition.durationInFrames - 1],
      onStart: () => console.log("Rendering the full-resolution picture sequence"),
      onFrameUpdate: (done, frame, milliseconds) => {
        const elapsed = performance.now() - started;
        const measurement = {frame, milliseconds, elapsed};
        measured.push(measurement);
        if (done % 10 === 0 || done === composition.durationInFrames - Number(first)) {
          const lines = measured.map((value) => JSON.stringify(value)).join("\n") + "\n";
          measured = [];
          recorded = recorded.then(() => appendFile(metrics, lines));
          console.log(`Frames ${done}/${composition.durationInFrames}, ${(elapsed/1000).toFixed(1)} s`);
        }
      },
    });
    await recorded;
    console.log(JSON.stringify({imageSequenceName:result.assetsInfo.imageSequenceName}));

  }
} finally {
  await puppeteerInstance.close({silent: true});
}
