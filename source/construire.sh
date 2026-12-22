#!/bin/bash
# Assemble le programme du lieu. Dans le dépôt : npm install dans ce dossier, puis bash construire.sh
cd "$(dirname "$0")"; S=../lieu; [ -d site ] && S=site/lieu; [ -e node_modules ] || { [ -d ../monde/node_modules ] && ln -s ../monde/node_modules node_modules; }
npx esbuild src/site.js --bundle --minify --format=iife --target=es2021 --outfile=$S/lieu.js 2>&1 | grep -iE -A6 "error|warn"; ls -la $S/lieu.js | awk '{print $5}'
