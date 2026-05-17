import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import pngToIco from 'png-to-ico';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');
const srcDir = path.join(root, 'assets', 'icons');
const publicDir = path.join(root, 'public');
const iconsDir = path.join(publicDir, 'icons');

const BG = { r: 10, g: 14, b: 20, alpha: 1 };

function requireFile(name) {
  const p = path.join(srcDir, name);
  if (!fs.existsSync(p)) throw new Error(`Missing ${p}. Add source art under assets/icons/.`);
  return p;
}

async function writePng(input, output, size) {
  await sharp(input)
    .resize(size, size, { fit: 'contain', background: BG })
    .png()
    .toFile(output);
}

async function main() {
  fs.mkdirSync(iconsDir, { recursive: true });

  const faviconSrc = requireFile('favicon.png');
  const appIconSrc = requireFile('app-icon.jpg');
  const splashSrc = requireFile('splash.jpg');

  await writePng(faviconSrc, path.join(publicDir, 'favicon.png'), 48);
  await sharp(path.join(publicDir, 'favicon.png'))
    .resize(32, 32)
    .png()
    .toFile(path.join(publicDir, 'favicon-32.png'));

  await writePng(appIconSrc, path.join(iconsDir, 'icon-192.png'), 192);
  await writePng(appIconSrc, path.join(iconsDir, 'icon-512.png'), 512);
  await writePng(appIconSrc, path.join(iconsDir, 'apple-touch-icon.png'), 180);
  await writePng(appIconSrc, path.join(iconsDir, 'maskable-512.png'), 512);

  await sharp(splashSrc)
    .resize(512, 512, { fit: 'contain', background: BG })
    .png()
    .toFile(path.join(iconsDir, 'splash-512.png'));

  const icoBuffers = await Promise.all(
    [16, 32, 48].map((s) => sharp(faviconSrc).resize(s, s).png().toBuffer()),
  );
  fs.writeFileSync(path.join(publicDir, 'favicon.ico'), await pngToIco(icoBuffers));

  const gitkeep = path.join(iconsDir, '.gitkeep');
  if (fs.existsSync(gitkeep)) fs.unlinkSync(gitkeep);

  console.log('Icons written to public/ and public/icons/');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
