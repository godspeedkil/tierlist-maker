# Tier List Maker

Rank movies, TV series and video games in a drag-and-drop tier list. Paste a list of titles and the posters are fetched for you. No account, API key or build step needed.

## Features

- **Tiers**: add, insert, delete and rename tiers (click a label to edit it). Drag the ⠿ handle to reorder them.
- **Colors**: give each tier its own color, or apply a preset scheme (Classic, Pastel, Heat, Ocean, Neon, Mono).
- **Automatic posters**: paste titles one per line. Posters come from the Wikipedia API, with the iTunes Search API as a backup for movies and series.
- **Mixed lists**: auto-detect sorts out movies, series and games in one list. Force a type with a tag: `Shōgun [series]`, `Hades [game]`, `Heat [movie]`.
- **Disambiguation**: remakes, US/UK versions and same-name titles get a **?** badge. Click it, or the ⇄ button, to pick the right version or search by alternate title. Add a year or country to pin a version up front: `Dune (1984)`, `The Office (UK)`.
- **Drag and drop**: move posters between tiers and the Unranked tray, and reorder within a tier. Works with touch.
- **Export image**: copy the finished list to your clipboard or download it as a PNG, with or without the title and the unranked tray. Copying needs the https site; when you open the file from disk, download instead.
- **Your own images**: upload a replacement poster for any card.
- **Saving**: your list saves automatically in your browser's local storage. Export and import JSON to back it up or move it to another device.

## Run it locally

Open `index.html` in a browser, or serve the folder:

```sh
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Deploying

Every push to `main` deploys the site to GitHub Pages through `.github/workflows/pages.yml`.

One-time setup for a new repo: go to **Settings → Pages** and set **Source** to **GitHub Actions**. The workflow can't turn Pages on by itself. If you pushed before doing this, re-run the failed workflow from the **Actions** tab.

## Project layout

```
index.html                    page markup
css/styles.css                styles
js/app.js                     tier board, drag and drop, poster lookup, match picker
.github/workflows/pages.yml   GitHub Pages deployment
```

[SortableJS](https://github.com/SortableJS/Sortable) handles drag and drop and loads from cdnjs.

## Notes

- Poster images are hotlinked from Wikimedia and Apple. They belong to their respective rights holders.
- Lists live in one browser. Clearing site data deletes them, so export a JSON backup of lists you care about.

## License

MIT. See [LICENSE](LICENSE).
