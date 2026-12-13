# Ravi Canvas Studio, Lahore (painting website)

Live at https://www.sqwebsites.co.uk/painting/

Plain HTML, CSS and JS. There is no build step: edit the files and push.

## Replace the sample details before launch

The studio name, prices, phone, email and address are placeholders.

1. **Contact details:** edit `CONFIG` at the top of `js/site.js` (WhatsApp number, phone text, email, address). The page fills these in everywhere.
2. **Search engines:** in `index.html`, update the JSON-LD block (`<script type="application/ld+json">`), which has the same phone, email and address. Also update the `<title>` and meta description if the name changes.
3. **Footer:** remove the line "Sample studio name, paintings, prices and contact details…".

## Replace the pictures

The paintings are drawn placeholders in `img/`:

| File | What it is |
|---|---|
| `art-01.svg` … `art-12.svg` | the collection (portrait 4:5, e.g. 1200 × 1500 px) |
| `hero.svg` | the big painting at the top (3:2) |
| `studio.svg` | easel picture in the Commissions section |
| `lahore-map.svg` | delivery-area map |
| `og.png` | the image shown when the link is shared (1200 × 630) |

To use real photos:
1. Save them as `.jpg` or `.webp` in `img/`.
2. In `index.html`, change each `<img src>` to the new file, and change the `ARTS` list near the end of the file. That list holds the title, size, medium, price and alt text for each painting.
3. In `js/site.js`, change the `.svg` in `img/${a.f}.svg` to the new extension.
