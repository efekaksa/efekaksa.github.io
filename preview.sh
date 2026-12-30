#!/bin/zsh
# Opens the page as it is on this Mac. Nothing is uploaded.
cd ${0:a:h}; curl -s -o /dev/null http://127.0.0.1:8462/ || { nohup python3 serve.py > /dev/null 2>&1 < /dev/null &! ; sleep 1; }
[ "$1" = quiet ] || open "http://127.0.0.1:8462/"
