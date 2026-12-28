import {build} from 'esbuild'; import {copyFileSync,writeFileSync} from 'fs';
await build({entryPoints:['src/app.js'],bundle:true,minify:true,format:'esm',target:'es2022',outfile:'docs/app.js'}); copyFileSync('src/index.html','docs/index.html'); writeFileSync('docs/.nojekyll','');
