function element(document, tag, text, className) {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function resourceUrl(value, base) {
  if (!value) return;
  try {
    const parsed = new URL(value, base);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return parsed.href;
  } catch {
    // A missing or malformed source can be omitted from the viewer.
  }
}

function sourceLink(document, label, href) {
  const link = element(document, 'a', label);
  link.href = href;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  return link;
}

function mountWebsite(container, url, title) {
  if (!url) return;
  const frame = element(container.ownerDocument, 'iframe', null, 'publication-detail__frame');
  frame.title = title + ' website';
  frame.setAttribute('sandbox', 'allow-scripts');
  frame.referrerPolicy = 'no-referrer';
  frame.src = url;
  container.replaceChildren(frame);
}

async function mountDocument(container, pdf, website, title, detailsContainer) {
  if (!pdf) {
    mountWebsite(container, website, title);
    return;
  }
  const document = container.ownerDocument;
  const status = element(document, 'p', 'Loading PDF…', 'publication-detail__status');
  status.setAttribute('role', 'status');
  container.replaceChildren(status);
  try {
    const response = await fetch(pdf, { credentials: 'omit' });
    if (!response.ok) throw new Error('PDF request failed.');
    const bytes = await response.blob();
    if (!/^%PDF-/.test(await bytes.slice(0, 5).text())) throw new Error('Expected PDF bytes.');
    if (!container.isConnected) return;
    const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
    document.defaultView?.addEventListener('pagehide', () => URL.revokeObjectURL(url), { once: true });
    const frame = element(document, 'iframe', null, 'publication-detail__frame');
    frame.title = title + ' PDF';
    frame.src = url;
    container.replaceChildren(frame);
  } catch {
    if (!container.isConnected) return;
    status.textContent = 'PDF preview unavailable. You can open the PDF directly using the link above.';
    if (detailsContainer && detailsContainer !== container) detailsContainer.append(status);
    if (website) {
      if (detailsContainer) {
        mountWebsite(container, website, title);
      } else {
        const fallback = element(document, 'div');
        mountWebsite(fallback, website, title);
        container.append(fallback);
      }
    }
  }
}

export function renderPublication(container, { paper, organizations = new Map(), recordUrl, assetsBase = recordUrl, detailsContainer }) {
  const document = container.ownerDocument;
  const detail = element(document, 'article', null, 'publication-detail');
  detail.append(element(document, 'h1', paper.title));
  const citation = [paper.author, paper.year, paper.design].filter(Boolean).join(' · ');
  if (citation) detail.append(element(document, 'p', citation));

  const facts = element(document, 'dl', null, 'publication-detail__facts');
  for (const [label, value] of [
    ['Population', paper.population],
    ['Ages studied', paper.age],
    ['Intervention', paper.strategy],
    ['Outcomes studied', paper.outcome],
  ]) {
    if (value != null && value !== '') {
      facts.append(element(document, 'dt', label), element(document, 'dd', value));
    }
  }

  const affiliations = element(document, 'ul');
  for (const { id, role, source } of paper.organizations ?? []) {
    const organization = organizations.get(id);
    if (!organization) continue;
    const row = element(document, 'li');
    const website = resourceUrl(organization.website);
    const reference = resourceUrl(source);
    row.append(website ? sourceLink(document, organization.name, website) : organization.name);
    if (role) row.append(' · ' + role);
    if (reference) row.append(' · ', sourceLink(document, 'Source', reference));
    affiliations.append(row);
  }
  const links = element(document, 'p', null, 'publication-detail__links');
  const source = resourceUrl(paper.source || paper.record_url, recordUrl);
  const website = resourceUrl(paper.website, recordUrl) || source;
  const pdf = resourceUrl(paper.pdf_asset?.path, assetsBase) || resourceUrl(paper.pdf, recordUrl);
  if (source) links.append(sourceLink(document, 'Open publication source', source));
  if (website && website !== source) links.append(sourceLink(document, 'Open website', website));
  if (pdf) links.append(sourceLink(document, 'Open PDF', pdf));
  if (links.childElementCount) detail.append(links);
  const summary = paper.summary || paper.abstract;
  if (summary) detail.append(element(document, 'p', summary));
  const canEmbedWebsite = paper.embed !== false && (paper.access !== 'Publisher access' || paper.website);
  const renderableWebsite = canEmbedWebsite ? website : undefined;
  if (!pdf && website && paper.embed === false) {
    detail.append(element(document, 'p', 'This source opens in its own tab because it restricts embedded viewing.'));
  } else if (!pdf && !renderableWebsite && paper.access === 'Publisher access') {
    detail.append(element(document, 'p', 'This record links to the publisher. No open full-text copy is cataloged.'));
  }

  const preview = element(document, 'section', null, 'publication-detail__preview');
  const hasPreview = Boolean(pdf || renderableWebsite);
  if (!detailsContainer && hasPreview) detail.append(preview);
  if (facts.childElementCount) detail.append(facts);
  if (affiliations.childElementCount) detail.append(element(document, 'h2', 'Organizations'), affiliations);
  if (detailsContainer) {
    detailsContainer.replaceChildren(detail);
    preview.classList.add('publication-detail__preview--fill');
    container.replaceChildren(preview);
  } else {
    container.replaceChildren(detail);
  }
  if (hasPreview) mountDocument(preview, pdf, renderableWebsite, paper.title, detailsContainer ? detail : undefined);
}
