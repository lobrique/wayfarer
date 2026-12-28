// Rebuilds the PNG icons from src/app/icon.svg: node scripts/icons.mjs
import { readFile } from "node:fs/promises";
import sharp from "sharp";

const svg = await readFile("src/app/icon.svg", "utf8");
// iOS and maskable icons are cropped by the system, so they need square corners.
const square = svg.replace(' rx="112"', "");
const render = (source, size, file) => sharp(Buffer.from(source)).resize(size).png().toFile(file);

await Promise.all([
  render(svg, 192, "public/icons/icon-192.png"),
  render(svg, 512, "public/icons/icon-512.png"),
  render(square, 512, "public/icons/icon-maskable-512.png"),
  render(square, 180, "src/app/apple-icon.png"),
]);
