# Kimiton catalog preview

A no-dependency, editable bilingual catalog preview. Open `index.html` in a browser; all image assets are local to this folder.

## Files

- `index.html` — page structure and stylesheet/script references.
- `styles.css` — visual styles, sticky category navigation, horizontal image galleries, selectable color swatches, and tablet/mobile layouts.
- `catalog-data.js` — category names, model codes, product specifications, and image references.
- `catalog.js` — catalog rendering, inline editing, and browser-local saving.
- `assets/` — product and reference images used by the preview.

Text can be edited directly in the page. Edits and any entered wholesale prices or carton quantities are saved in the current browser on this device. The source defaults for product content are in `catalog-data.js`. No PDF is generated.
