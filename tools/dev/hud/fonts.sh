#!/bin/bash
# Kanit (SIL Open Font License) beside the workshop, so that test pages look right on a machine whose browser reaches no other host
O=${THAI:-$HOME/thai}/work/fonts; mkdir -p "$O" && cd "$O" || exit 1
curl -sf -A 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36' 'https://fonts.googleapis.com/css2?family=Kanit:wght@300;400;500;600&display=swap' -o k.css || exit 1
grep -o 'https://[^)]*woff2' k.css | sort -u | while read -r u; do curl -sf -O "$u"; done
sed 's#https://[^)]*/#/work/fonts/#' k.css > kanit.css; rm k.css
