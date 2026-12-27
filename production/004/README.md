# I Have a Million Whys!

**40 Amazing Science Questions for Curious Kids** by Nora Books · Ages 3–7

[Open Book 004](https://lakviat.github.io/kindle_books/?book=one-million-whys) · [View pricing and download files](https://lakviat.github.io/kindle_books/production/004/review.html#downloads)

The revised reader provides 64 pages and both covers. The reading PDF has 35 screens with paired pages. The paperback PDFs are 64 single pages with bleed and one full cover for premium color on white paper. The print archive contains just these two upload files. The reader assembles each file from 2 MB parts and verifies the original digest.

## Rebuild

Keep the editable working folder and KDP handoff private. Export the revised edition with its local Source project first. From the repository root, set REVISED to the directory containing the three exported PDFs and the Source folder. Use Python with PyMuPDF and pypdf, plus Node with sharp available. Run

    python3 tools/build-million-whys.py "$REVISED"
    python3 tools/preflight-million-whys.py "$REVISED"
    node tests/catalog.test.cjs
    node tests/downloads.test.cjs
    node tests/direct-links.test.cjs
    python3 tests/direct-downloads.py

The reader uses an RGB screen proof for the page images. The production files use resampled CMYK artwork. Check the Amazon Print Previewer and a physical proof before publishing. Disclose AI-generated text and artwork in the KDP submission. The editable illustrations and original generation records from the first proof are retained for the reused artwork.
