# Devansh Singh | Photography

**Live site:** https://devanshdhaked.github.io/Photography-Portfolio/

Static photography portfolio (plain HTML, CSS and JS, no build step).

- `index.html`: About me and every gallery, in one scroll
- `projects.html`: Projects (listed in `PROJECTS` in `js/main.js`)
- `before-after.html`: Before and after sliders (listed in `COMPARE` in `js/main.js`, photos in `images/comparing-pics/`)
- `gear.html`: Gear & Software
- `images/photos.json`: the list of photos and their camera settings. Remove an entry to remove that photo from the site.
- `images/<folder>/`: web-size WebP copies, one folder per gallery
- `images/thumbs/`: small gallery previews. After adding photos, run `python tools/make_thumbs.py`

Run locally: `python -m http.server`, then open http://localhost:8000
