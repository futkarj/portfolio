import {
  loadHeader,
  loadFooter,
  decorateIcons,
  decorateSections,
  decorateBlocks,
  decorateTemplateAndTheme,
  waitForFirstImage,
  loadSection,
  loadSections,
  loadCSS,
  buildBlock,
  sampleRUM,
  getMetadata,
  toClassName,
} from './aem.js';

if (window.trustedTypes && window.trustedTypes.createPolicy) {
  const innerTT = window.trustedTypes.createPolicy('tt-inner', {
    createHTML: (s) => s, // avoid stack overflow
  });

  window.trustedTypes.createPolicy('default', {
    createHTML: (input, type, sink) => {
      let processedInput = input;
      if (/srcdoc\s*=/i.test(processedInput)) {
        const doc = new DOMParser().parseFromString(innerTT.createHTML(processedInput), 'text/html');
        doc.querySelectorAll('iframe[srcdoc]').forEach((el) => el.removeAttribute('srcdoc'));
        processedInput = doc.body.innerHTML;
      }
      if (sink.includes('createContextualFragment') || sink.includes('Document write')) {
        const doc = new DOMParser().parseFromString(innerTT.createHTML(processedInput), 'text/html');
        doc.querySelectorAll('script').forEach((el) => el.remove());
        processedInput = doc.body.innerHTML;
      }
      return processedInput;
    },
    createScriptURL: (input) => input,
    createScript: (input) => input,
  });
}

/**
 * load fonts.css and set a session storage flag
 */
async function loadFonts() {
  await loadCSS(`${window.hlx.codeBasePath}/styles/fonts.css`);
  try {
    if (!window.location.hostname.includes('localhost')) sessionStorage.setItem('fonts-loaded', 'true');
  } catch (e) {
    // do nothing
  }
}

/**
 * Turns `/widgets/...` links into widget blocks.
 * @param {Element} main The container element
 */
function buildWidgetAutoBlocks(main) {
  const widgetLinks = [...main.querySelectorAll('a[href*="/widgets/"]')];
  widgetLinks.forEach((link) => {
    if (link.closest('.widget')) return;
    const newLink = link.cloneNode(true);
    const widgetBlock = buildBlock('widget', { elems: [newLink] });
    const p = link.closest('p');
    if (
      p
      && p.querySelectorAll('a').length === 1
      && p.querySelector('a') === link
      && p.textContent.trim() === link.textContent.trim()
    ) {
      p.replaceWith(widgetBlock);
    } else {
      link.replaceWith(widgetBlock);
    }
  });
}

/**
 * Turns a Metadata table into <meta> tags. The publishing pipeline does this for real pages;
 * local drafts (aem up --html-folder) keep the table in the body, so this fills the gap there.
 * @param {Element} main The main element
 */
function liftDraftMetadata(main) {
  const table = main.querySelector(':scope div.metadata');
  if (!table) return;
  [...table.children].forEach((row) => {
    const [key, value] = [...row.children].map((cell) => cell.textContent.trim());
    if (!key) return;
    const meta = document.createElement('meta');
    meta.name = toClassName(key);
    meta.content = value;
    document.head.append(meta);
  });
  table.remove();
}

/**
 * Work pages (any page with a Type) get a header built from their metadata.
 * @param {Element} main The container element
 */
function buildWorkHeader(main) {
  if (!getMetadata('type')) return;
  const h1 = main.querySelector('h1');
  if (!h1) return;
  h1.after(buildBlock('work-header', ''));
}

/**
 * The skill template: one page serves every /skills/<slug> URL. It gets a skill header
 * (name and description from the skills sheet) and a work grid filtered to that skill.
 * @param {Element} main The container element
 */
function buildSkillTemplate(main) {
  if (getMetadata('template') !== 'skill') return;
  const slug = getMetadata('skill') || window.location.pathname.split('/').filter(Boolean).pop();
  const section = main.querySelector(':scope > div') || main.appendChild(document.createElement('div'));
  section.prepend(buildBlock('skill-header', [[slug]]));
  section.append(buildBlock('work-grid', [['Skill', slug]]));
}

/**
 * Builds all synthetic blocks in a container element.
 * @param {Element} main The container element
 */
function buildAutoBlocks(main) {
  try {
    // page-level auto-blocks only for the page itself, not for nav/footer fragments,
    // which go through decorateMain too and see the same page metadata
    if (main === document.querySelector('body > main')) {
      buildWorkHeader(main);
      buildSkillTemplate(main);
    }
    // auto load `*/fragments/*` references
    const fragments = [...main.querySelectorAll('a[href*="/fragments/"]')].filter((f) => !f.closest('.fragment'));
    if (fragments.length > 0) {
      // eslint-disable-next-line import/no-cycle
      import('../blocks/fragment/fragment.js').then(({ loadFragment }) => {
        fragments.forEach(async (fragment) => {
          try {
            const { pathname } = new URL(fragment.href);
            const frag = await loadFragment(pathname);
            fragment.parentElement.replaceWith(...frag.children);
          } catch (error) {
            // eslint-disable-next-line no-console
            console.error('Fragment loading failed', error);
          }
        });
      });
    }
    buildWidgetAutoBlocks(main);
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('Auto Blocking failed', error);
  }
}

/**
 * Decorates formatted links to style them as buttons.
 * @param {HTMLElement} main The main container element
 */
function decorateButtons(main) {
  main.querySelectorAll('p a[href]').forEach((a) => {
    a.title = a.title || a.textContent;
    const p = a.closest('p');
    const text = a.textContent.trim();

    // quick structural checks
    if (a.querySelector('img') || p.textContent.trim() !== text) return;

    // skip URL display links
    try {
      if (new URL(a.href).href === new URL(text, window.location).href) return;
    } catch { /* continue */ }

    // require authored formatting for buttonization
    const strong = a.closest('strong');
    const em = a.closest('em');
    if (!strong && !em) return;

    p.className = 'button-wrapper';
    a.className = 'button';
    if (strong && em) { // high-impact call-to-action
      a.classList.add('accent');
      const outer = strong.contains(em) ? strong : em;
      outer.replaceWith(a);
    } else if (strong) {
      a.classList.add('primary');
      strong.replaceWith(a);
    } else {
      a.classList.add('secondary');
      em.replaceWith(a);
    }
  });
}

/**
 * Decorates the main element.
 * @param {Element} main The main element
 */
// eslint-disable-next-line import/prefer-default-export
export function decorateMain(main) {
  decorateIcons(main);
  buildAutoBlocks(main);
  decorateSections(main);
  decorateBlocks(main);
  decorateButtons(main);
}

/**
 * Loads everything needed to get to LCP.
 * @param {Element} doc The container element
 */
/**
 * Minimal A/B test. Page metadata:
 *   Experiment          = a short name, e.g. three-years
 *   Experiment Variants = path of the challenger page, e.g. /drafts/three-years-b
 * Each visitor gets one variant (50/50), kept in localStorage.
 * ?experiment=control or ?experiment=challenger forces one for checking.
 * The pick is sent to RUM as an 'experiment' checkpoint.
 * @param {Element} main The page's main element
 */
async function runExperiment(main) {
  const name = getMetadata('experiment');
  const challengerPath = getMetadata('experiment-variants');
  if (!name || !challengerPath) return;
  const key = `experiment-${toClassName(name)}`;
  const forced = new URLSearchParams(window.location.search).get('experiment');
  let variant = ['control', 'challenger'].includes(forced) ? forced : null;
  if (!variant) {
    try { variant = localStorage.getItem(key); } catch (e) { /* storage blocked */ }
  }
  if (!['control', 'challenger'].includes(variant)) {
    variant = Math.random() < 0.5 ? 'control' : 'challenger';
    try { localStorage.setItem(key, variant); } catch (e) { /* storage blocked */ }
  }
  if (variant === 'challenger') {
    try {
      const path = new URL(challengerPath.trim(), window.location.origin).pathname;
      const resp = await fetch(`${path.replace(/\/$/, '')}.plain.html`);
      if (!resp.ok) throw new Error(resp.status);
      main.innerHTML = await resp.text();
      main.querySelectorAll(':scope div.metadata').forEach((m) => m.remove());
    } catch (e) {
      variant = 'control';
    }
  }
  document.body.dataset.experiment = name;
  document.body.dataset.variant = variant;
  sampleRUM('experiment', { source: name, target: variant });
}

async function loadEager(doc) {
  document.documentElement.lang = 'en';
  const main = doc.querySelector('main');
  if (main) liftDraftMetadata(main);
  if (main) await runExperiment(main);
  decorateTemplateAndTheme();
  if (main) {
    decorateMain(main);
    document.body.classList.add('appear');
    await loadSection(main.querySelector('.section'), waitForFirstImage);
  }

  try {
    /* if desktop (proxy for fast connection) or fonts already loaded, load fonts.css */
    if (window.innerWidth >= 900 || sessionStorage.getItem('fonts-loaded')) {
      loadFonts();
    }
  } catch (e) {
    // do nothing
  }
}

/**
 * Loads everything that doesn't need to be delayed.
 * @param {Element} doc The container element
 */
async function loadLazy(doc) {
  loadHeader(doc.querySelector('body > header'));

  const main = doc.querySelector('main');
  await loadSections(main);

  const { hash } = window.location;
  const element = hash ? doc.getElementById(hash.substring(1)) : false;
  if (hash && element) element.scrollIntoView();

  loadFooter(doc.querySelector('body > footer'));

  loadCSS(`${window.hlx.codeBasePath}/styles/lazy-styles.css`);
  loadFonts();
}

/**
 * Loads everything that happens a lot later,
 * without impacting the user experience.
 */
function loadDelayed() {
  import('./consent-check.js');
  // load anything that can be postponed to the latest here
}

async function loadPage() {
  await loadEager(document);
  await loadLazy(document);
  loadDelayed();
}

loadPage();
