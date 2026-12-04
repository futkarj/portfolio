/*
 * Diagram block.
 *
 * Authored as a two-column table: each row is a title and a short description.
 *   Diagram (venn): two or three rows for the circles, then one row for what they add up to.
 *   Diagram (flow): one row per step, in order.
 * The text stays real text (readable by search engines and screen readers); the drawing is
 * decoration over it and is hidden from assistive tech.
 */

const SVG_NS = 'http://www.w3.org/2000/svg';

// circle centres and radius in a 400 x 380 box, for two and three sets
const VENN_LAYOUT = {
  2: {
    r: 128,
    circles: [[138, 190], [262, 190]],
    labels: [[76, 190], [324, 190]],
    centre: [200, 190],
  },
  3: {
    r: 118,
    circles: [[138, 138], [262, 138], [200, 242]],
    labels: [[84, 112], [316, 112], [200, 306]],
    centre: [200, 174],
  },
};

function readRows(block) {
  return [...block.children].map((row) => {
    const [titleCell, descCell] = row.children;
    return {
      title: titleCell ? titleCell.textContent.trim() : '',
      desc: descCell ? [...descCell.childNodes] : [],
    };
  }).filter((row) => row.title);
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function descNode(row, className) {
  const desc = el('div', className);
  desc.append(...row.desc);
  return desc;
}

function buildVennFigure(sets, overlap) {
  const layout = VENN_LAYOUT[sets.length];
  const figure = el('div', 'diagram-venn-figure');

  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 400 380');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  layout.circles.forEach(([cx, cy], i) => {
    const circle = document.createElementNS(SVG_NS, 'circle');
    circle.setAttribute('cx', cx);
    circle.setAttribute('cy', cy);
    circle.setAttribute('r', layout.r);
    circle.setAttribute('class', `diagram-set diagram-set-${i + 1}`);
    svg.append(circle);
  });
  figure.append(svg);

  // labels sit over the drawing as HTML so they wrap and scale with the text
  const place = (node, [x, y]) => {
    node.style.left = `${(x / 400) * 100}%`;
    node.style.top = `${(y / 380) * 100}%`;
    node.setAttribute('aria-hidden', 'true');
    figure.append(node);
  };
  sets.forEach((set, i) => place(el('span', `diagram-venn-label diagram-venn-label-${i + 1}`, set.title), layout.labels[i]));
  if (overlap) place(el('span', 'diagram-venn-centre', overlap.title), layout.centre);

  return figure;
}

function decorateVenn(block, rows) {
  const sets = rows.slice(0, -1);
  const overlap = rows[rows.length - 1];

  const list = el('ul', 'diagram-venn-list');
  sets.forEach((set, i) => {
    const item = el('li', `diagram-venn-item diagram-venn-item-${i + 1}`);
    item.append(el('p', 'diagram-title', set.title), descNode(set, 'diagram-desc'));
    list.append(item);
  });

  const text = el('div', 'diagram-venn-text');
  text.append(list);
  if (overlap) {
    const result = el('div', 'diagram-venn-result');
    result.append(el('p', 'diagram-title', overlap.title), descNode(overlap, 'diagram-desc'));
    text.append(result);
  }

  block.replaceChildren(buildVennFigure(sets, overlap), text);
}

function decorateFlow(block, rows) {
  const list = el('ol', 'diagram-flow-steps');
  rows.forEach((row, i) => {
    const step = el('li', 'diagram-flow-step');
    const marker = el('span', 'diagram-flow-marker', String(i + 1));
    marker.setAttribute('aria-hidden', 'true');
    step.append(marker, el('p', 'diagram-title', row.title), descNode(row, 'diagram-desc'));
    list.append(step);
  });
  block.classList.add(`diagram-flow-${rows.length}`);
  block.replaceChildren(list);
}

export default function decorate(block) {
  const rows = readRows(block);
  const vennSets = rows.length - 1;
  if (block.classList.contains('venn') && (vennSets === 2 || vennSets === 3)) {
    decorateVenn(block, rows);
  } else {
    block.classList.remove('venn');
    block.classList.add('flow');
    decorateFlow(block, rows);
  }
}
