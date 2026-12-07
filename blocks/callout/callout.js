/*
 * Callout block: a boxed summary a skimming reader can take in at a glance.
 *
 * Authored as a table. The first row is the title. Each later row is one line: either one
 * cell (plain text) or two cells (a short bold label, then the line).
 *   Callout
 *   Field notes
 *   Insurer | Four business units ...
 */
export default function decorate(block) {
  const rows = [...block.children];
  const [titleRow, ...itemRows] = rows;

  const title = document.createElement('p');
  title.className = 'callout-title';
  title.textContent = titleRow?.textContent.trim() || '';

  const list = document.createElement('ul');
  list.className = 'callout-list';
  itemRows.forEach((row) => {
    const cells = [...row.children];
    const li = document.createElement('li');
    if (cells.length > 1) {
      const label = document.createElement('strong');
      label.textContent = cells[0].textContent.trim();
      const text = document.createElement('span');
      text.append(...cells[1].childNodes);
      li.append(label, ' ', text);
    } else if (cells[0]) {
      li.append(...cells[0].childNodes);
    }
    list.append(li);
  });

  const box = document.createElement('aside');
  box.setAttribute('aria-label', title.textContent || 'Summary');
  box.append(title, list);
  block.replaceChildren(box);
}
