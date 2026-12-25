# One Million Whys - Book 004

Complete review proof of **One Million Whys: 32 Little Questions for Big Curious Minds**, by Nora Books. Ages 3-7, 40 interior pages, 16 illustrated topics. Not submitted to KDP.

- [Read in the library](https://lakviat.github.io/kindle_books/?book=one-million-whys)
- [Review, pricing and production settings](https://lakviat.github.io/kindle_books/production/004/review.html)
- [Screen review PDF](../../downloads/004/One_Million_Whys_Review.pdf)
- [Paperback print-files ZIP](../../downloads/004/One_Million_Whys_Print_Files.zip)

The screen review contains the front cover, 40 interior pages and back cover. The separate interior and cover PDFs are the files intended for eventual KDP paperback upload. No EPUB is included in this paperback package.

## Production sources

- `book.json` and `manuscript.md`: original questions, answers, noticing activities, and source keys.
- `art/`: 17 original PNG illustrations generated with the built-in image_gen tool; source files are preserved without image retouching. The build converts color space for print and places each at no more than 4.15 inches, retaining at least 302 effective pixels per inch.
- `art-generation.json`: generation mode, saved prompts/briefs, and relative asset paths.
- `fonts/`: Nunito and Fredoka, with both SIL Open Font License files. Static font instances have unique internal family/weight names so regular and bold remain separate in the PDF. Original variable fonts are retained.
- `sources.json` and `fact-check.md`: educational references and the checks they support.
- `layout-audit.json` and `preflight.json`: layout geometry and final PDF checks.

## Rebuild

Use a Python environment with `reportlab`, `pypdf`, `pymupdf`, and `pillow` installed. From the repository root:

```sh
python tools/build-million-whys.py
python tools/preflight-million-whys.py
python tools/pack-downloads.py one-million-whys 004 downloads/004/One_Million_Whys_Interior.pdf downloads/004/One_Million_Whys_Cover.pdf --direct
node tests/catalog.test.cjs
node tests/downloads.test.cjs
node tests/direct-links.test.cjs
python tests/direct-downloads.py
```

The build writes the interior, wraparound cover, trimmed review copy, front-cover JPEG, 42 WebP previews, searchable `million.js`, and a layout audit. Temporary contact sheets and the unboxed interior stay in ignored `output/`. Inspect the newly rendered pages after any design or text change; automated checks do not replace visual review.

For a changed page count, ink or paper type, calculate the cover spine again. This cover is specifically for 40 pages, premium color on white paper, 8 x 10 inches. Review the current KDP specifications, disclose generated text and images, complete the Print Previewer and inspect a physical proof before publishing.
