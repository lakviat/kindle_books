# Nora Books

[Browse the books](https://norabooksonline.com/) · [Reading Corner](https://norabooksonline.com/blog/) · [Sitemap](https://norabooksonline.com/sitemap.xml)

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
- The generator reads the custom domain from `CNAME`. When changing it, update GitHub Pages and DNS first. Rebuild, check HTTPS, and submit the sitemap URL at the new domain to the search engines. The site links are relative.

## Search visibility

- Use the exact cover title and subtitle. The book's `lead` is its search description, `subject` completes its page title and `topics` describe its subjects. Use specific phrases in `keywords`. Alternate spellings in `aliases` help the site search. Write the `guide`, `note` and `prompt` for families using the five sample pages.
- Rebuilding updates the book guide, HTML, structured data, RSS feed, image sitemap, crawler rules and optional plain-text catalog. Preserve the homepage Google verification tag in `scripts/build.mjs`.
- Check the sitemap and URL Inspection reports in Google Search Console. Search visibility and AI citations depend on the individual provider.
- The IndexNow workflow sends changed public page URLs to participating search engines after checking their contents against the live site. Preview the URL list with `node scripts/indexnow.mjs --dry-run`. Keep the public key file and host in sync with `scripts/indexnow.mjs` when moving domains.

## What belongs here

Only approved public excerpts and customer-facing material belong in this repository. Keep complete books, production files, account details, and private records outside this public project. The local fonts Fredoka and Nunito are distributed with their OFL licenses in `assets/fonts/`.

© 2026 Nora Books.
