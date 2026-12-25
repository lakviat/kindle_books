# Kindle Books Studio

A lightweight offline-capable book-review application for illustrated KDP projects. Its first manuscript is **My First 100 Animals**: 100 interior pages (one animal per page), plus front and back covers. It always starts at the front cover rather than resuming the previous page.

## Open locally

Double-click `index.html` to open it in a browser, or run:

```sh
python3 -m http.server 8000
```

Visit http://localhost:8000. The site uses plain HTML, CSS, and JavaScript; no build step or external runtime dependencies.

- Turn pages with one click, arrow buttons, keyboard, or touch swipe.
- Read the animal name, then try the sound or movement beneath the picture. The words are playful approximations. Both square print previews include these lines and the original concept stays unchanged.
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
production: { status: "proof_review" },
  printProof: { version: "r2", captionVersion: "sounds1", directory: "assets/animals-r2", sizes: ["8.5","6"], dpi: 302 },
publication: {
  editions: [
    { format: "Paperback", status: "not_submitted", price: "$19.99 proposed" },
    { format: "Hardcover", status: "not_started" },
    { format: "Kindle eBook", status: "not_started" }
  ],
  nextStep: "Compare both proofs and review new artwork before KDP submission."
}
```

Edition statuses: `not_started`, `not_submitted`, `draft`, `ready`, `submitted`, `in_review`, `changes_requested`, `published`, and `archived`. Use `draft` only after an actual KDP draft has been confirmed. A design approval or file preparation is not a KDP draft or a submission. Add verified dates (`submittedAt`, `publishedAt`, YYYY-MM-DD), identifiers (`asin`, `isbn`), and a public Amazon listing `url` when available. Never include account credentials, tax details, or personal data in this public repository. The catalog is scalable and searchable; it contains no mock books or fabricated KDP events.

## Content and publishing caveats

The latest review pairs are screen renders of two revised 100-page print layouts. The reader starts on the 8½-inch front cover. The size controls keep the current page selected, including on mobile. Original restores the first concept artwork and existing page notes. Current decisions use review keys for each revision and size. Importing a v1 export retains the original review history.

Each file in assets/animals-r2 has two trimmed page renders side by side, 8½-inch on the left and 6-inch on the right. Number 000 is the front cover, 001–100 are the interiors and 101 is the back cover. The print manuscripts separately embed 1,254-pixel square paintings at 4.15 inches. Use the original PDFs in the Library panel for printing. The web images are compressed previews. The approved square edition is tracked manually. Disclose AI-generated content to KDP.

## Hosting

The folder can be served by any static web host. This repository contains an explicitly authorized public digital concept proof, including artwork. To host it on GitHub Pages, select Settings → Pages → Deploy from a branch → main → /(root). A .nojekyll file disables Jekyll processing. The public review URL is https://lakviat.github.io/kindle_books/ once deployment succeeds. Review records remain local to each browser; no data is sent to the repository.

## Tests

```sh
node tests/catalog.test.cjs
```

For responsive checks on a web server, open [the layout test](tests/layout.html). The four viewport checks exercise the reader without saving notes.

## Nora Books · December 24, 2026

- [Book 001](https://lakviat.github.io/kindle_books/?book=my-first-100-animals-v1) is the 100-page approved square edition of *My First 100 Animals*. The owner confirmed submission to KDP on December 24. Amazon approval and a live listing are separate events.
- [Book 002](https://lakviat.github.io/kindle_books/?book=1000-whys) is *1,000 Whys for Curious Kids*. The 176-page 8½ × 11 inch standard-color paperback is in design review. Its 1,000 questions are searchable in Pages by topic, text or a number such as Q301. Zoom page opens a larger view. It has no KDP submission.
- Under Library, choose a title to see its original interior and full wraparound cover. The PDFs can be saved separately or in a ZIP. All books downloads the current collection. Owners and readers have the same access to these public files. On small screens reopen Library & pages after selecting a book.
- Open the site over HTTPS or on localhost to download. Print files are stored losslessly as numbered parts to support reliable transfers. The browser verifies the complete PDF's size and SHA-256 before offering it. It uses the original PDF in each ZIP and never prints from the preview images. Collection ZIP is available for bundles up to 500 MB to avoid excessive browser memory use. Larger collections retain individual title downloads.
- After adding a catalog entry and reader previews, run `python3 tools/pack-downloads.py BOOK_ID NNN PATH_TO_INTERIOR_PDF PATH_TO_COVER_PDF`. Use a new three-digit directory per book. Give the two PDFs unique ASCII filenames. Recheck the file list, page count, ISBN, publication state, design and production badges before committing the manifest and its matching parts. Plan separate file hosting as the site approaches the 1 GB GitHub Pages limit. Keep all download links and tracking in the reader.
- Test with `node tests/catalog.test.cjs` and `node tests/downloads.test.cjs`. Supply an optional output directory for ZIP verification. Use a current Node runtime with built-in Blob support.
