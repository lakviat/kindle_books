"use strict";
// Publication statuses are durable catalog metadata, not design decisions or live KDP lookups.
const PUBLICATION_STATUS=Object.freeze({
  not_started:{label:"Not started",tone:"muted"},
  draft:{label:"Draft · not submitted",tone:"draft"},
  ready:{label:"Ready to submit",tone:"ready"},
  submitted:{label:"Submitted",tone:"review"},
  in_review:{label:"In KDP review",tone:"review"},
  changes_requested:{label:"Changes requested",tone:"warning"},
  published:{label:"Published",tone:"live"},
  archived:{label:"Archived",tone:"muted"}
});
const EDITION_PRIORITY=["published","in_review","submitted","changes_requested","ready","draft","not_started","archived"];
function editionsFor(book){return book.publication?.editions?.length?book.publication.editions:[{format:"Paperback",status:"draft"}];}
function publicationStatus(book){const editions=editionsFor(book);return EDITION_PRIORITY.find(s=>editions.some(e=>e.status===s))||"draft";}
function matchesEdition(edition, filter){
  if(filter==="all")return true;
  if(filter==="history")return !!edition.submittedAt || !!edition.publishedAt ||
    ["submitted","in_review","published","changes_requested"].includes(edition.status);
  if(filter==="submitted")return ["submitted","in_review"].includes(edition.status);
  return edition.status===filter;
}
function matchesPublication(book,filter){
  return editionsFor(book).some(edition=>matchesEdition(edition,filter));
}
function matchingEdition(book,filter="all",query=""){
  const relevant=editionsFor(book).filter(edition=>matchesEdition(edition,filter));
  const q=query.trim().toLowerCase();
  const matches=q?relevant.filter(e=>[e.format,e.asin,e.isbn].some(x=>x&&String(x).toLowerCase().includes(q))):[];
  const candidates=matches.length?matches:relevant;
  const code=EDITION_PRIORITY.find(s=>candidates.some(e=>e.status===s));
  return candidates.find(e=>e.status===code);
}
function filterBooks(books,query,filter){
  const q=query.trim().toLowerCase();
  return books.filter(book=>{
    const edition=matchingEdition(book,filter,q);
    return edition&&(!q||[book.title,book.subtitle,book.id,edition.format,edition.isbn,edition.asin]
      .some(value=>value&&String(value).toLowerCase().includes(q)));
  });
}
function publishingMetrics(books){return {total:books.length,submitted:books.filter(b=>matchesPublication(b,"submitted")).length,published:books.filter(b=>matchesPublication(b,"published")).length};}
if(typeof module!=="undefined")module.exports={PUBLICATION_STATUS,editionsFor,publicationStatus,matchingEdition,matchesPublication,filterBooks,publishingMetrics};
