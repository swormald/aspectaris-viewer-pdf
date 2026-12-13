function element(document, tag, text, className) {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function resourceUrl(value) {
  if (!value) return;
  try {
    const parsed = new URL(value);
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

export function renderPublication(container, { paper, organizations = new Map() }) {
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
  if (facts.childElementCount) detail.append(facts);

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
  if (affiliations.childElementCount) detail.append(element(document, 'h2', 'Organizations'), affiliations);

  const links = element(document, 'p', null, 'publication-detail__links');
  const source = resourceUrl(paper.source);
  if (source) links.append(sourceLink(document, 'Open publication source', source));

  const pdf = resourceUrl(paper.pdf);
  if (pdf) {
    links.append(sourceLink(document, 'Open PDF', pdf));
    const preview = element(document, 'button', 'Preview PDF');
    preview.type = 'button';
    preview.addEventListener('click', () => {
      const frame = element(document, 'iframe', null, 'publication-detail__pdf');
      frame.src = pdf;
      frame.title = paper.title + ' PDF';
      frame.referrerPolicy = 'no-referrer';
      detail.append(frame);
      preview.remove();
    }, { once: true });
    links.append(preview);
  }
  if (links.childElementCount) detail.append(links);
  container.replaceChildren(detail);
}
