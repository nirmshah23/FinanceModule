// Package the single Angular entry point for offline review after npm run build.
import { readFileSync, writeFileSync } from 'node:fs';
const folder = 'dist/finance/browser/';
const read = name => readFileSync(folder + name, 'utf8');
const licenses = [read('../3rdpartylicenses.txt'), ...['plus-jakarta-sans', 'jetbrains-mono'].map(
  family => readFileSync('node_modules/@fontsource-variable/' + family + '/LICENSE', 'utf8')
)].join('\n');
const html = read('index.html')
  .replace('<base href="/">','')
  .replace(/<style[\s\S]*?<\/style>/g,'')
  .replace(/<noscript>[\s\S]*?<\/noscript>/g,'')
  .replace(/<link rel="stylesheet" href="([^"]+)"[^>]*>/, (_, file) => {
    const css = read(file).replace(/url\("([^"]+\.woff2)"\)/g, (_, font) =>
      'url(data:font/woff2;base64,' + readFileSync(folder + font).toString('base64') + ')');
    return '<style>' + css + '</style>';
  })
  .replace(/<script src="([^"]+)" type="module"><\/script>/, (_, file) =>
    '<script type="module">' + read(file).replaceAll('</script', '<\\/script') + '</script>')
  .replace('</body>', () => '<pre hidden>' + licenses.replaceAll('&','&amp;').replaceAll('<','&lt;') + '</pre></body>');
writeFileSync('Finance-Workflow.html', html);

