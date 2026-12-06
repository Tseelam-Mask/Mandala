# The Mirror Transmission (Kalki)

Static, no-build PWA. Served by the repo's existing GitHub Pages workflow at `/Mandala/kalki/`.

- `#/` quiet entry, `#/read/<id>` reading interface, `#/archive` map and navigation
- `#/workspace` internal prompting workflow (not linked anywhere; state lives in this browser only)
- `data/transmissions.json` is the public record. Add a transmission with
  `python3 tools/add-transmission.py <exported.json>` and push.
- Reading interface: leave with Escape, or tap the very top edge and then the arrow that appears.
- Colour signatures per domain: `js/store.js` (`DOMAIN_REGISTRY`).
