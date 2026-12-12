/*
 * Quote block: a pull quote lifted from the post so a skimming reader still gets the argument.
 *
 * Authored as a one-cell table holding one sentence from the body. An optional second row
 * names a source (for a quote from someone else); leave it out for the author's own line.
 * The sentence also stays in the body text, so the pull quote is decoration for skimmers and
 * is hidden from screen readers to avoid reading it twice.
 */
export default function decorate(block) {
  const rows = [...block.children];
  const cell = rows[0]?.querySelector(':scope > div') || rows[0];
  const text = cell?.textContent.trim() || '';
  const source = rows[1]?.textContent.trim() || '';

  const figure = document.createElement('figure');
  const quote = document.createElement('blockquote');
  const p = document.createElement('p');
  // keep inline formatting (italics for a phrase in another language, bold), drop wrapper paragraphs
  const inner = cell?.querySelector(':scope > p') || cell;
  if (text && inner) {
    p.append(...[...inner.childNodes].map((n) => n.cloneNode(true)));
    p.normalize();
  }
  quote.append(p);
  figure.append(quote);

  if (source) {
    const cite = document.createElement('figcaption');
    cite.textContent = source;
    figure.append(cite);
  } else {
    // the author's own line, repeated from the body: decoration only
    block.setAttribute('aria-hidden', 'true');
  }

  block.replaceChildren(figure);
}
