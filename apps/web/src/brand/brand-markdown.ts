/** Export the rendered article, excluding navigation and interactive controls. */
export function brandMarkdown(article: HTMLElement): string {
  const copy = article.cloneNode(true) as HTMLElement;
  copy.querySelectorAll('h1 button,h2 button,h3 button,.ui-snippet--inline button').forEach(node => node.replaceWith(node.textContent ?? ''));
  copy.querySelectorAll('button,[role="status"],[role="alert"],.brand-page-actions,.doc-heading-status,.doc-heading-alias,footer,svg').forEach(node => node.remove());
  const text = (node: Element) => (node.textContent ?? '').replace(/\s+/g, ' ').trim();
  const inline = (node: Element): string => Array.from(node.childNodes).map(child => {
    if (child.nodeType === 3) return child.textContent ?? '';
    if (!(child instanceof Element)) return '';
    if (child.tagName === 'BR') return ' ';
    if (child.tagName === 'SMALL') return ' — '+inline(child);
    if (child.tagName === 'A' && !child.classList.contains('doc-heading-link')) return `[${text(child)}](${child.getAttribute('href')})`;
    return inline(child);
  }).join('').replace(/\s+/g, ' ').trim();
  return Array.from(copy.querySelectorAll('h1,h2,h3,p,table,a[download]')).filter(node => !node.closest('table') || node.tagName === 'TABLE').map(node => {
    if (/^H[1-3]$/.test(node.tagName)) return `${'#'.repeat(Number(node.tagName[1]))} ${inline(node)}`;
    if (node.tagName === 'TABLE') return Array.from(node.querySelectorAll('tr')).map((row,index) => {const line='| '+Array.from(row.children).map(cell=>inline(cell).replace(/\|/g,'\\|')).join(' | ')+' |';return index===0?line+'\n| '+Array.from(row.children).map(()=>'---').join(' | ')+' |':line;}).join('\n');
    if (node.tagName === 'A') return node.closest('p') ? '' : `[${text(node)}](${node.getAttribute('href')})`;
    return inline(node);
  }).filter(Boolean).join('\n\n')+'\n';
}
