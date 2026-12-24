# Kindle Books Studio

A lightweight offline-capable book-review application for illustrated KDP projects. Its first concept manuscript is **My First 100 Animals**: 100 interior pages (one animal per page), plus front and back covers. It always starts at the front cover rather than resuming the previous page.

## Open locally

Double-click `index.html` to open it in a browser, or run:

```sh
python3 -m http.server 8000
```

Visit http://localhost:8000. The site uses plain HTML, CSS, and JavaScript; no build step or external runtime dependencies.

- Turn pages with one click, arrow buttons, keyboard, or touch swipe.
- Switch between individual pages and actual facing-page groupings.
- Search/filter the thumbnail list. Jump to the cover or any interior page.
- Approve concept design or request changes; record notes per page.
- Review decisions save in the current browser and can be exported/imported as JSON. They **do not automatically sync across devices**.
- Export includes all page decisions and notes.
- Add additional books to the catalog in `books.js` using stable page IDs. Never reuse a book ID for an unrelated edition.

## Content and publishing caveats

All illustrations are original generated concept art for design review. Contact-sheet previews are not individual high-resolution print masters. Some animal identifications or anatomy may require correction during review. Front/back covers and interior layout are draft proof designs, not final KDP cover/interior PDFs. The first title needs a full copy edit, animal review, copyright/title/imprint treatment, print-resolution masters, KDP bleed and margin checks, and a physical proof before publishing. The app intentionally labels approvals as **design approvals**, not manufacturing or publishing approvals. KDP requires disclosure of AI-generated content.

## Hosting

The folder can be served by any static web host. A private repository is recommended for unpublished manuscript assets. GitHub Pages may be publicly visible depending on plan and settings; do not turn it on for unpublished assets without explicit approval.

## Tests

```sh
node tests/catalog.test.cjs
```
