// Zostaví samostatný index.html: vloží fonty, ilustrácie a ikonu ako data: URI.
import fs from 'node:fs';
const A = new URL('../assets/', import.meta.url);
let s = fs.readFileSync(new URL('./src.html', import.meta.url), 'utf8');
const b64 = (p) => fs.readFileSync(new URL(p, A)).toString('base64');
s = s.replace(/%%IMG:([\w.-]+)%%/g, (_, f) => 'data:image/svg+xml;base64,' + b64('ill/' + f));
s = s.replace(/%%ICON%%/g, () => 'data:image/svg+xml;base64,' + b64('icon.svg'));
s = s.replace(/%%FONT:([\w.-]+)%%/g, (_, f) => 'data:font/woff2;base64,' + b64('fonts/' + f));
fs.writeFileSync(new URL('../index.html', import.meta.url), s);
console.log('built', (s.length / 1024).toFixed(0) + ' kB');
