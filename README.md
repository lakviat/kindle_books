# Kindle Books Studio

A lightweight offline-capable book-review application for illustrated KDP projects. Its first concept manuscript is **My First 100 Animals**: 100 interior pages (one animal per page), plus front and back covers. It always starts at the front cover rather than resuming the previous page.

## Open locally

Double-click `index.html` to open it in a browser, or run:

```sh
python3 -m http.server 8000
```

Visit http://localhost:8000. The site uses plain HTML, CSS, and JavaScript; no build step or external runtime dependencies.

- Turn pages with one click, arrow buttons, keyboard, or touch swipe.
- Switch between individual pages and actual facing-page groupings. Use Reader view to hide the review sidebars.
- Browse the left-hand Library tab by title, status, or edition. Each book shows its actual front-cover proof. Selecting a book opens its front cover. Switch to Pages for the review thumbnails, page search, filters, and cover shortcuts.
- Publishing status is maintained separately per edition (paperback, hardcover, Kindle eBook) and is shared by all visitors. The dashboard counts unique books and separates active submissions from live titles. It is not connected to Amazon; do not mark an edition submitted or published until KDP confirms it.
- Whole-book design approval and print-file preparation are shared catalog milestones independently of each edition’s KDP status. Page-specific approvals and notes are optional and remain local to the current browser.
- Review decisions save in the current browser and can be exported/imported as JSON. They **do not automatically sync across devices**.
- Export includes all page decisions and notes, plus a snapshot of the shared publication metadata. Import restores page reviews only; it never overwrites the verified shared status.
- Add additional books to the catalog in `books.js` using stable book/page IDs. Never reuse an ID for an unrelated title. Use `type:"cover"` first, numbered interior pages (including generic `type:"picture"`), and `type:"back"` last. Artwork can be a whole image (`art:{src:"assets/file.webp"}`) or an existing concept-sheet tile. Define a title-specific `backCopy` heading and description.

## Maintain the publishing catalog

The version-controlled `design`, `production`, and `publication.editions` manifest fields are the source of truth for whole-book approval, print preparation, and confirmed KDP status respectively, rather than browser-only status fields. Update the record in `books.js` after verifying the status in Amazon KDP, then deploy the website. Each book supports multiple editions independently. A record looks like:

```js
design: { status: "approved", approvedAt: "2026-12-24" },
production: { status: "preparing_print_files" },
publication: {
  editions: [
    { format: "Paperback", status: "not_submitted", price: "$19.99 proposed" },
    { format: "Hardcover", status: "not_started" },
    { format: "Kindle eBook", status: "not_started" }
  ],
  nextStep: "Print-quality artwork and final print files required before KDP submission."
}
```

Edition statuses: `not_started`, `not_submitted`, `draft`, `ready`, `submitted`, `in_review`, `changes_requested`, `published`, and `archived`. Use `draft` only after an actual KDP draft has been confirmed. A design approval or file preparation is not a KDP draft or a submission. Add verified dates (`submittedAt`, `publishedAt`, YYYY-MM-DD), identifiers (`asin`, `isbn`), and a public Amazon listing `url` when available. Never include account credentials, tax details, or personal data in this public repository. The catalog is scalable and searchable; it contains no mock books or fabricated KDP events.

## Content and publishing caveats

All illustrations are original generated concept art for design review. Contact-sheet previews are not individual high-resolution print masters. Some animal identifications or anatomy may require correction during review. Front/back covers and interior layout are draft proof designs, not final KDP cover/interior PDFs. The first title needs a full copy edit, animal review, copyright/title/imprint treatment, print-resolution masters, KDP bleed and margin checks, and a physical proof before publishing. The app intentionally labels approvals as **design approvals**, not manufacturing or publishing approvals. KDP requires disclosure of AI-generated content.

## Hosting

The folder can be served by any static web host. This repository contains an explicitly authorized public digital concept proof, including artwork. To host it on GitHub Pages, select Settings → Pages → Deploy from a branch → main → /(root). A .nojekyll file disables Jekyll processing. The public review URL is https://lakviat.github.io/kindle_books/ once deployment succeeds. Review records remain local to each browser; no data is sent to the repository.

## Tests

```sh
node tests/catalog.test.cjs
```
