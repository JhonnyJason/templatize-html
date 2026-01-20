# templatize-html

CLI tool to decompose static HTML into templatized artifacts for Pug-based frontend build systems.

## Installation

```bash
npm install -g templatize-html
```

Or use directly via npx:

```bash
npx templatize-html <input.html> [output-map.json]
```

## Usage

```bash
templatize-html path/to/index.html
templatize-html path/to/index.html custom-output-map.json
```

## What it does

Takes a statically rendered HTML page and decomposes it into:
- Pug templates (document-head, body)
- Extracted assets (style.css, script.js)
- Content JSON (for i18n and dynamic rendering)

---

# License
[CC0](https://creativecommons.org/publicdomain/zero/1.0/)
