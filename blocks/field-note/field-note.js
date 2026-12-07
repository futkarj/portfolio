/*
 * Field note block: one short note from real work, placed right after the paragraph it backs up.
 *
 * Authored as a one-row table with two cells: a short label (who or where), then the note.
 *   Field Note
 *   Insurer | Four business units coming onto one platform ...
 * A single cell works too (no label).
 */
export default function decorate(block) {
  const cells = [...(block.firstElementChild?.children || [])];
  const [labelCell, textCell] = cells.length > 1 ? cells : [null, cells[0]];

  const note = document.createElement('aside');
  const label = document.createElement('p');
  label.className = 'field-note-label';
  label.textContent = 'Field note';
  if (labelCell?.textContent.trim()) {
    const where = document.createElement('span');
    where.textContent = labelCell.textContent.trim();
    label.append(' · ', where);
  }
  note.setAttribute('aria-label', label.textContent);

  const body = document.createElement('div');
  body.className = 'field-note-body';
  if (textCell) body.append(...textCell.childNodes);
  [...body.childNodes].forEach((n) => {
    if (n.nodeType === Node.TEXT_NODE && n.textContent.trim()) {
      const p = document.createElement('p');
      p.textContent = n.textContent.trim();
      n.replaceWith(p);
    }
  });

  note.append(label, body);
  block.replaceChildren(note);
}
