#!/bin/sh
# Generate gzip sidecars only for static text assets. Preserve original content
# and mtime so nginx can negotiate either encoding with existing cache headers.
set -eu
root=${1:?asset directory required}
test -d "$root"
find "$root" -type f -size +1024c \
  \( -name '*.js' -o -name '*.css' -o -name '*.json' -o -name '*.svg' -o -name '*.xml' \) \
  -exec sh -ec '
    for file do
      gzip -9 -c < "$file" > "$file.gz"
      touch -r "$file" "$file.gz"
    done
  ' sh {} +
