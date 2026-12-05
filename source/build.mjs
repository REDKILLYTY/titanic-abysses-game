import {readFile, writeFile} from 'node:fs/promises';
const read = file => readFile(new URL(file, import.meta.url), 'utf8');
const [shell, style, ...scripts] = await Promise.all(['shell.html', 'style.css', 'simulation.js', 'physics.js', 'evacuation.js', 'systems.js', 'render.js', 'graphics.js', 'fleet.js', 'controls.js'].map(read));
const carpathiaImage = await readFile(new URL('assets/carpathia-side.png', import.meta.url));
const gameScripts = scripts.join('\n\n').replace('@@CARPATHIA_IMAGE@@', `data:image/png;base64,${carpathiaImage.toString('base64')}`);
const result = shell.replace('@@CSS@@', () => style).replace('@@JS@@', () => gameScripts);
await writeFile(new URL('dist/index.html', import.meta.url), result);
