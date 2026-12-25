// banner.js — render kaneki.jpg ke ASCII art berwarna untuk Termux
const fs = require("fs");
const path = require("path");
const Jimp = require("jimp");

const IMG = path.join(__dirname, "kaneki.jpg");
const CACHE = path.join(__dirname, ".banner.cache");

const RED = "\x1b[38;5;196m";
const DIM = "\x1b[38;5;240m";
const WHITE = "\x1b[97m";
const RESET = "\x1b[0m";

const CHARS = " .:-=+*#%@";

async function render(width = 78, height = 30) {
  if (fs.existsSync(CACHE)) return fs.readFileSync(CACHE, "utf8");
  if (!fs.existsSync(IMG)) return null;

  const original = await Jimp.read(IMG);
  original.resize(width, height);
  const colored = [];

  for (let y = 0; y < height; y++) {
    let row = "";
    for (let x = 0; x < width; x++) {
      const { r, g, b } = Jimp.intToRGBA(original.getPixelColor(x, y));
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const idx = Math.min(CHARS.length - 1, Math.floor((lum / 255) * (CHARS.length - 1)));
      const ch = CHARS[idx];
      if (r > 150 && g < 80 && b < 80) row += `${RED}${ch}${RESET}`;
      else if (lum > 150) row += `${WHITE}${ch}${RESET}`;
      else row += `${DIM}${ch}${RESET}`;
    }
    colored.push(row);
  }

  const header = `${RED}╔══════════════════════════════════════════════════════════════════════════════╗${RESET}`;
  const title = `${WHITE}  D A P I N   R E P O R T   //   K A N E K I   K E N   E D I T I O N${RESET}`;
  const footer = `${RED}╚══════════════════════════════════════════════════════════════════════════════╝${RESET}`;
  const block = [header, title, header, ...colored, footer].join("\n");
  fs.writeFileSync(CACHE, block);
  return block;
}

module.exports = { render };
