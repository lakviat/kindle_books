"use strict";
// Publication statuses are durable catalog metadata, not design decisions or live KDP lookups.
const PUBLICATION_STATUS=Object.freeze({
  not_started:{label:"Not started",tone:"muted"},
  not_submitted:{label:"Not submitted",tone:"draft"},
  draft:{label:"KDP draft · not submitted",tone:"draft"},
  ready:{label:"Ready to submit",tone:"ready"},
  submitted:{label:"Submitted to KDP",tone:"review"},
  in_review:{label:"In KDP review",tone:"review"},
  changes_requested:{label:"Changes requested",tone:"warning"},
  published:{label:"Published",tone:"live"},
  archived:{label:"Archived",tone:"muted"}
});
const EDITION_PRIORITY=["published","in_review","submitted","changes_requested","ready","draft","not_submitted","not_started","archived"];
const DESIGN_STATUS=Object.freeze({
  approved:{label:"Design approved",tone:"live"},
  pending:{label:"Design review pending",tone:"muted"},
  revision:{label:"Design changes requested",tone:"warning"}
});
const PRODUCTION_STATUS=Object.freeze({
  not_started:{label:"Print preparation not started",tone:"muted"},
  preparing_print_files:{label:"Preparing print files",tone:"ready"},
  proof_review:{label:"New proofs for review",tone:"review"},
  print_files_ready:{label:"Print files ready",tone:"ready"}
});
function designStatus(book){return DESIGN_STATUS[book.design?.status]||DESIGN_STATUS.pending;}
function productionStatus(book){return PRODUCTION_STATUS[book.production?.status]||PRODUCTION_STATUS.not_started;}
function isWorkflowFilter(filter){return filter.startsWith("design:")||filter.startsWith("production:");}
function matchesWorkflow(book,filter){
  const [group,status]=filter.split(":");
  return group==="design"?(book.design?.status||"pending")===status:(book.production?.status||"not_started")===status;
}
function editionSearchFields(e){return [e.format,e.asin,e.isbn,e.isbnSource,e.trimSize,e.price,e.status,e.status?.replaceAll("_"," "),e.submittedAt?"Submitted to KDP":null,PUBLICATION_STATUS[e.status]?.label];}
function editionsFor(book){return book.publication?.editions?.length?book.publication.editions:[{format:"Paperback",status:"not_submitted"}];}
function publicationStatus(book){const editions=editionsFor(book);return EDITION_PRIORITY.find(s=>editions.some(e=>e.status===s))||"not_submitted";}
function matchesEdition(edition, filter){
  if(filter==="all")return true;
  if(filter==="history")return !!edition.submittedAt || !!edition.publishedAt ||
    ["submitted","in_review","published","changes_requested"].includes(edition.status);
  if(filter==="not_submitted")return ["not_submitted","draft","ready"].includes(edition.status);
  if(filter==="submitted")return ["submitted","in_review"].includes(edition.status);
  return edition.status===filter;
}
function matchesPublication(book,filter){
  return editionsFor(book).some(edition=>matchesEdition(edition,filter));
}
function matchingEdition(book,filter="all",query=""){
  if(isWorkflowFilter(filter)&&!matchesWorkflow(book,filter))return undefined;
  const relevant=editionsFor(book).filter(edition=>matchesEdition(edition,isWorkflowFilter(filter)?"all":filter));
  const q=query.trim().toLowerCase();
  const matches=q?relevant.filter(e=>editionSearchFields(e).some(x=>x&&String(x).toLowerCase().includes(q))):[];
  const candidates=matches.length?matches:relevant;
  const code=EDITION_PRIORITY.find(s=>candidates.some(e=>e.status===s));
  return candidates.find(e=>e.status===code);
}
function filterBooks(books,query,filter){
  const q=query.trim().toLowerCase();
  return books.filter(book=>{
    const edition=matchingEdition(book,filter,q);
    return edition&&(!q||[book.title,book.subtitle,book.author,book.id,designStatus(book).label,productionStatus(book).label,...editionSearchFields(edition)]
      .some(value=>value&&String(value).toLowerCase().includes(q)));
  });
}
function publishingMetrics(books){return {total:books.length,submitted:books.filter(b=>matchesPublication(b,"submitted")).length,published:books.filter(b=>matchesPublication(b,"published")).length};}
if(typeof module!=="undefined")module.exports={PUBLICATION_STATUS,DESIGN_STATUS,PRODUCTION_STATUS,designStatus,productionStatus,matchesWorkflow,editionsFor,publicationStatus,matchingEdition,matchesPublication,filterBooks,publishingMetrics};
