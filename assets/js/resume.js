/* ============================================================
   resume.html 展示页交互
   - 读取本地保存的简历，交给分页器渲染为多张 A4 卡片
   - 按内容块高度自动分页：每页一张独立的 A4 卡片（圆角 + 阴影 + 页码）
   - 窄屏自动缩放适配，打印时每张卡片对应一页 A4
   ============================================================ */
(() => {
  'use strict';

  const Store = window.ResumeStore;
  const Render = window.ResumeRender;
  const Paginate = window.ResumePaginate;
  if (!Store || !Render) return;

  const pagesEl = document.getElementById('resumePages');
  const statusEl = document.getElementById('resumeStatus');
  const toast = document.getElementById('viewToast');
  const pageMetaEl = document.getElementById('viewPageMeta');
  if (!pagesEl) return;

  const data = Store.load();

  const PAPER_WIDTH_PX = 794; // 210mm @ 96dpi

  /* ---------- 渲染为分页卡片 ---------- */
  function renderPages() {
    if (!Paginate) return Promise.reject(new Error('分页器未加载'));
    return Paginate.render(pagesEl, data).then((total) => {
      if (pageMetaEl) pageMetaEl.textContent = ' · 共 ' + total + ' 页';
      document.body.dataset.resumePages = String(total);
      return total;
    });
  }

  function renderFallback() {
    pagesEl.innerHTML = '';
    const pageEl = document.createElement('section');
    pageEl.className = 'resume-page';
    const paperEl = document.createElement('div');
    paperEl.className = 'resume-paper resume-page-paper';
    Render.render(paperEl, data);
    pageEl.appendChild(paperEl);
    pagesEl.appendChild(pageEl);
  }

  /* ---------- 顶栏状态 / 缩放适配 ---------- */
  function renderStatus() {
    if (!statusEl) return;
    const updatedAt = Store.updatedAt();
    if (Store.hasSaved() && updatedAt) {
      statusEl.innerHTML = '<i></i>本地简历 · 已保存 ' + Store.formatUpdatedAt(updatedAt);
    } else {
      statusEl.innerHTML = '<i></i>默认简历';
    }
  }

  function fitPaper() {
    const wrap = pagesEl.parentElement;
    if (!wrap) return;
    const cs = getComputedStyle(wrap);
    const padX = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
    const available = document.documentElement.clientWidth - padX;
    const scale = Math.min(1, available / PAPER_WIDTH_PX);
    pagesEl.style.zoom = scale < 0.999 ? String(Math.max(0.3, scale)) : '';
  }

  document.title = (data.basics.name || '个人') + ' · 简历';
  renderStatus();
  fitPaper();

  renderPages().catch((error) => {
    if (window.console && console.error) console.error('简历分页渲染失败，已降级为单页：', error);
    renderFallback();
    fitPaper();
  });

  let resizeTimer = 0;
  window.addEventListener('resize', () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(fitPaper, 80);
  });

  const printBtn = document.getElementById('printResumeBtn');
  if (printBtn) printBtn.addEventListener('click', () => window.print());

  // 从编辑页保存后跳转回来时提示
  const params = new URLSearchParams(location.search);
  if (params.get('saved') === '1' && toast) {
    toast.hidden = false;
    window.setTimeout(() => { toast.hidden = true; }, 2800);
    params.delete('saved');
    const query = params.toString();
    history.replaceState(null, '', location.pathname + (query ? '?' + query : '') + location.hash);
  }

  // 同一浏览器另一个标签页保存后，回到本页时自动刷新
  window.addEventListener('storage', (event) => {
    if (event.key !== Store.STORAGE_KEY) return;
    location.reload();
  });
})();
