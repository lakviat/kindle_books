# Nora Books

[Browse the books](https://lakviat.github.io/kindle_books/) · [Reading Corner](https://lakviat.github.io/kindle_books/blog/) · [Sitemap](https://lakviat.github.io/kindle_books/sitemap.xml)

This is the public storefront for Nora Books. All purchases take place on Amazon. The site uses static HTML, CSS, and JavaScript. It has no tracking scripts, checkout, account system or database.

## Publish a content change

Use Node.js 20 or later. No package installation is required.

```sh
node scripts/build.mjs
node --check app.js
node scripts/verify.mjs
```

Commit the generated HTML, feed, sitemap, and robots file along with the source changes. GitHub Pages serves the repository root from main. For a local preview, run `python3 -m http.server 8080 --bind 127.0.0.1` in the project root, then visit http://localhost:8080/.

## Add an edition, book or post

- In `content/books.json`, give each available format its own verified public US Amazon ASIN. Set `kindle` to null until that format is live. All shop links and edition metadata derive from this file. Prices stay on Amazon.
- For a new book, add its entry, age range, five print page numbers, short description, and features. Add a cover.jpg and just 1.webp through 5.webp in `assets/books/<id>/`. Add the five image descriptions and matching transcripts in `content/samples.json` and `content/transcript.json`. Check the rights and sample length before adding artwork.
- Add an article at the start of `content/articles.json` using an existing record as a template. Use a unique slug, the matching book ID, and a date formatted YYYY-MM-DD. Put the associated illustration in `assets/blog/<id>.jpg`. The first three articles feature on the home page. Rebuild and verify after every edit.
- For a custom domain, configure DNS and GitHub Pages, then change the default HTTPS address at the top of `scripts/build.mjs`. Rebuild, check HTTPS, and submit the sitemap URL at the new domain to the search engines. The site links are relative.

## What belongs here

Only approved public excerpts and customer-facing material belong in this repository. Keep complete books, production files, account details, and private records outside this public project. The local fonts Fredoka and Nunito are distributed with their OFL licenses in `assets/fonts/`.

© 2026 Nora Books.
