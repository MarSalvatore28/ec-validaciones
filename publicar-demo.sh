#!/bin/sh
# Publica la demo en Cloudflare Pages: la página y la librería en la misma carpeta
set -e
cd "$(dirname "$0")"
rm -rf dist && mkdir -p dist
sed "s#'../src/index.js'#'./index.js'#; s#import('/src/index.js')#import('./index.js')#" demo/index.html > dist/index.html
cp src/index.js dist/index.js
cp -r demo/fonts dist/fonts
cp demo/og.png dist/og.png
npx --yes wrangler pages deploy dist --project-name ec-validaciones --branch main --commit-dirty=true
