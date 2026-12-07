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
  const text = rows[0]?.textContent.trim() || '';
  const source = rows[1]?.textContent.trim() || '';

  const figure = document.createElement('figure');
  const quote = document.createElement('blockquote');
  const p = document.createElement('p');
  p.textContent = text;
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
