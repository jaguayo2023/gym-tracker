#!/bin/sh
# Corre todos los tests sin instalar nada: Node (node:test) y Python (unittest).
set -e
cd "$(dirname "$0")/.."
node --test tests/*.test.js
if ls tests/test_*.py >/dev/null 2>&1; then python3 -m unittest discover -s tests -p 'test_*.py' -v; fi
