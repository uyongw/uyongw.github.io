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
    if (notes && meta && Number.isSafeInteger(page_pv))
      add(meta, 'span', ' · 阅读 ' + page_pv.toLocaleString() + ' 次');
  }
  async function discussion(thread) {
    const url = 'https://api.github.com/repos/' + thread;
    const issue = await getJSON(url);
    const reactions = issue.reactions?.total_count || 0;
    document.querySelector('#reader-count').textContent = issue.comments + ' 条留言 · ' + reactions + ' 个表情回应';
    if (!issue.comments) return;
    const list = document.querySelector('#reader-list');
    const last = Math.ceil(issue.comments / 50);
    const comments = await getJSON(url + '/comments?per_page=50&page=' + last);
    if (last > 1 && comments.length < 5) {
      comments.unshift(...await getJSON(url + '/comments?per_page=50&page=' + (last - 1)));
    }
    for (const comment of comments.slice(-5)) {
      const item = add(list, 'div', '');
      const link = add(item, 'a', (comment.user?.login || 'GitHub') + ' · ' + comment.created_at.slice(0, 10));
      link.href = 'https://github.com/' + thread + '#issuecomment-' + comment.id;
      add(item, 'p', comment.body.slice(0, 600) + (comment.body.length > 600 ? '…' : ''));
    }
  }
  // Network failures should leave the article and GitHub link usable.
  count().catch(() => {});
  if (notes) {
    if (meta) add(meta, 'a', ' · 留言 ↓').href = '#comments';
    if (notes.dataset.thread) discussion(notes.dataset.thread).catch(() => {
      notes.querySelector('.reader-link').textContent = '去 GitHub 查看与留言 ↗';
    });
  }
})();
