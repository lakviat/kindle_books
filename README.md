# Kindle Books Studio

A lightweight review application for illustrated KDP projects. Every book opens at its front cover. The reader supports square, 8½ × 11 inch, 8 × 10 inch and 6 × 9 inch proofs.

## Book 004: One Million Whys

[Read the complete book](https://lakviat.github.io/kindle_books/?book=one-million-whys) · [Pricing, downloads and production notes](https://lakviat.github.io/kindle_books/production/004/review.html)

**One Million Whys: 32 Little Questions for Big Curious Minds**, by Nora Books, is a complete original 40-page illustrated review proof for ages 3-7. It includes 32 questions across 16 topics, 17 original illustrations, parent guidance, noticing activities, and a source note. The title is figurative; the subtitle accurately states the question count.

Proposed paperback: 8 × 10 inches, premium color on white paper, bleed, $14.99 US. Current standard Amazon.com economics estimate about $4.79 royalty per sale after printing, before ads, tax and other expenses. The production page explains the assumptions and cost allowance for the user's $300-$400 per 100-copy goal.

Status: **design review pending; not submitted to KDP**. The repository includes separate interior and wraparound-cover PDFs, a 42-page screen review with covers, a front-cover JPEG, an integrity-checked print-files ZIP, 42 page previews, and reproducible production sources under [`production/004`](production/004/README.md). Automated checks cover content completeness, dimensions, fonts, CMYK images, resolution, safe text bounds and download integrity. KDP Previewer acceptance, ISBN/barcode assignment, generated-content disclosure and a physical proof remain publication steps.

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
- To add a book, load a new script after `books.js` and before `app.js` in `index.html`. Include the script in the catalog and download tests. Use stable book and page IDs, `type:"cover"` first, numbered interior pages and `type:"back"` last. The portrait books use one WebP per trimmed page. Set `printProof.sizes` to `["6x9"]` for the compact portrait layout `["8x10"]` for Book 004, or `["8.5x11"]` for large pages. Use a numeric `puzzleNumber` for each puzzle and `searchText` for searchable clues.

## Maintain the publishing catalog

The catalog tracks design approval, print preparation and KDP status separately. After verifying the status in Amazon KDP, update the relevant record in `books.js`, `whys.js`, `express.js` or `million.js` and deploy the site. Each book can track several editions.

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

For *My First 100 Animals*, the reader starts on the 8½-inch front cover. The size controls keep the current page selected, including on mobile. Original restores the first concept artwork and existing page notes. Current decisions use review keys for each revision and size. Importing a v1 export retains the original review history.

Each file in assets/animals-r2 has two trimmed page renders side by side, 8½-inch on the left and 6-inch on the right. Number 000 is the front cover, 001–100 are the interiors and 101 is the back cover. The print manuscripts separately embed 1,254-pixel square paintings at 4.15 inches. Use the original PDFs in the Library panel for printing. The web images are compressed previews. The approved square edition is tracked manually. Disclose AI-generated content to KDP.

## Hosting

The folder can be served by any static web host. This repository contains an explicitly authorized public digital concept proof, including artwork. To host it on GitHub Pages, select Settings → Pages → Deploy from a branch → main → /(root). A .nojekyll file disables Jekyll processing. The public review URL is https://lakviat.github.io/kindle_books/ once deployment succeeds. Review records remain local to each browser; no data is sent to the repository.

## Tests

```sh
node tests/catalog.test.cjs
node tests/downloads.test.cjs
```

For responsive checks on a web server, open [the layout test](tests/layout.html). The four viewport checks exercise the reader without saving notes.

## Nora Books · December 25, 2026

- [Book 001](https://lakviat.github.io/kindle_books/?book=my-first-100-animals-v1) is the 100-page approved square edition of *My First 100 Animals*. The owner confirmed submission on December 24 and the KDP Bookshelf showed the paperback in review.
- [Book 002](https://lakviat.github.io/kindle_books/?book=1000-whys) is *1,000 Whys for Curious Kids*. The 176-page paperback uses 8½ × 11 inch pages and standard color. Its 1,000 questions are searchable in Pages by topic, text or a number such as Q301. Zoom page opens a larger view. The paperback is in KDP review.
- [Book 003](https://lakviat.github.io/kindle_books/?book=midnight-cookie-express) is *The Midnight Cookie Express*. This 80-page, 6 × 9 inch color paperback has 60 puzzles for ages 7–10. The proposed US list price is $14.99. The proof awaits design review. In Pages, use `#12` or `Puzzle 12` for the twelfth puzzle and `12` for page 12. Search by clue text or use Zoom page to inspect details.
- Under Library, choose a title to see its original interior and full wraparound cover. The PDFs can be saved separately or in a ZIP. All books downloads the current collection. Owners and readers have the same access to these public files. On small screens reopen Library & pages after selecting a book.
- For Book 003, use the green Interior PDF and Cover PDF links to download the original files separately or use Both PDFs for the print-only archive. If the browser opens a PDF, save it with Download or Share → Save to Files. The Open in browser links work without an automatic download. Keep private publishing notes and working files outside this public download directory.
- For other titles and the whole collection, the browser assembles numbered parts over HTTPS or localhost and checks SHA-256 before offering a file. It uses the original PDF in each ZIP and never prints from the preview images. Collection ZIP is available for bundles up to 500 MB to avoid excessive browser memory use. Larger collections retain individual title downloads.
- After adding a catalog entry and reader previews, run `python3 tools/pack-downloads.py BOOK_ID NNN PATH_TO_INTERIOR_PDF PATH_TO_COVER_PDF`. Add `--direct` for standalone PDFs and a print-only ZIP as well as parts. Keep this flag when rebuilding a title that already has direct links. Use a new three-digit directory per book. Give the two PDFs unique ASCII filenames. Recheck the file list, page count, ISBN, publication state, design and production badges before committing the manifest and its matching parts. Plan separate file hosting as the site approaches the 1 GB GitHub Pages limit. Keep all download links and tracking in the reader.
- Test with `node tests/catalog.test.cjs` and `node tests/downloads.test.cjs`. Supply an optional output directory for ZIP verification. Use a current Node runtime with built-in Blob support.

### Verify direct print downloads

Run `python3 tests/direct-downloads.py` to verify the standalone print PDFs against the SHA-256 values in files.js. The test extracts the print ZIP in memory and compares both files byte for byte. After deployment, run `python3 tests/direct-downloads.py --live` for the same check against GitHub Pages. The Verify print downloads workflow also runs these checks and can be started manually from Actions.

For the direct-link interface, run `node tests/direct-links.test.cjs`. The read-only verification workflow uses Chrome with Playwright Core to click and tap all three Book 003 links on desktop and mobile viewports. It compares each saved file with the corresponding PDF or ZIP.


### Kindle eBook preparation · December 25, 2026

The owner's ChatGPT Library contains the following prepared eBook assets. Their presence was confirmed in the Library file list; this update does not certify EPUB validation or KDP acceptance.

| Book | Kindle manuscript | Kindle front cover | KDP status last checked |
| --- | --- | --- | --- |
| 001 — My First 100 Animals: Look, Learn & Discover | `Ebook_My_First_100_Animals.epub` | `Ebook_My_First_100_Animals_Cover.jpg` | No Kindle edition attached; paperback in review |
| 002 — 1,000 Whys for Curious Kids | `Ebook_1000_Whys_for_Curious_Kids.epub` | `Ebook_1000_Whys_for_Curious_Kids_Cover.jpg` | No Kindle edition attached; paperback in review |

The combined Library archive is `Nora_Kindle_001_002.zip`. Local eBook backups and KDP uploads are still pending because the Library download could not be completed in this session. The public `downloads/001` and `downloads/002` directories continue to contain print files only.

Next: retrieve the prepared EPUBs and JPG covers, save each pair in its matching local book folder, validate the files, and use **Create Kindle eBook** on each existing KDP Bookshelf title. Preserve the existing title/author metadata and paperback records. Update Kindle publication status only after KDP confirms the resulting draft or submission.
