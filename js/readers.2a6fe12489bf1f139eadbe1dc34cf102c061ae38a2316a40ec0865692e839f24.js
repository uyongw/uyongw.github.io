(() => {
  const site = new URL(document.currentScript.dataset.site);
  const notes = document.querySelector('#comments.reader-notes');
  const meta = document.querySelector('.post-single .post-meta');
  const options = {credentials: 'omit', referrerPolicy: 'no-referrer'};
  async function getJSON(url, init = {}) {
    const response = await fetch(url, {...options, ...init, signal: AbortSignal.timeout(8000)});
    if (!response.ok) throw new Error(String(response.status));
    return response.json();
  }
  function add(parent, tag, text) {
    const node = document.createElement(tag);
    node.textContent = text;
    parent.append(node);
    return node;
  }
  async function count() {
    if (location.origin !== site.origin || document.querySelector(".not-found") || window !== window.top) return;
    const result = await getJSON('https://events.vercount.one/api/v2/log', {
      method: 'POST', headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({url: location.origin + location.pathname, isNewUv: false})
    });
    if (result.status !== 'success') return;
    const {site_pv, page_pv} = result.data;
    const footer = document.querySelector('footer.footer');
    if (footer && Number.isSafeInteger(site_pv))
      add(footer, 'span', ' · 全站浏览 ' + site_pv.toLocaleString() + ' 次').title = 'Vercount · 页面浏览次数';
    if (meta && document.querySelector('[data-reader-article]') && Number.isSafeInteger(page_pv))
      add(meta, 'span', ' · 阅读 ' + page_pv.toLocaleString() + ' 次');
  }
  count().catch(() => {});
  if (notes && meta) add(meta, 'a', ' · 留言 ↓').href = '#comments';
})();
