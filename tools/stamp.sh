#!/bin/sh
# Ajoute ?v=<horodatage> aux scripts et feuilles de style locaux d'index.html : le navigateur reprend la nouvelle version.
V=$(date +%Y%m%d%H%M)
sed -E -i "s#(src=\"/[a-z0-9_-]+\.js)(\?v=[0-9a-z]+)?\"#\1?v=$V\"#g; s#(href=\"/?[a-z0-9_-]+\.css)(\?v=[0-9a-z]+)?\"#\1?v=$V\"#g" public/index.html
