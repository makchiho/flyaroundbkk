#!/bin/sh
# see.sh [-r] NAME "{...}" ... : pictures from the page that stage.cjs beside it keeps open -> ~/thai/shots/NAME.png. -r: a fresh page first. C: across
PORT=${PORT:-8821} exec "$(dirname "$0")/../ground/see.sh" "$@"
