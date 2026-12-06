#!/usr/bin/env python3
"""Merge a transmission exported from the workspace into data/transmissions.json.
Usage: python3 tools/add-transmission.py path/to/2026-12-19-economics.json
Run from the kalki/ folder. Public fields only; the private reflection never leaves the workspace."""
import json, sys, pathlib
dst = pathlib.Path(__file__).resolve().parent.parent / 'data' / 'transmissions.json'
items = json.loads(dst.read_text())
tx = json.loads(pathlib.Path(sys.argv[1]).read_text())
assert len(tx['movements']) == 5, 'a transmission has five movements'
items = [x for x in items if x['id'] != tx['id']] + [tx]
items.sort(key=lambda x: (x['date'], x['id']))
dst.write_text(json.dumps(items, indent=2, ensure_ascii=False) + '\n')
print('added', tx['id'])
