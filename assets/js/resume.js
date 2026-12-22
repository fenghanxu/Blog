/* ============================================================
   resume.html 展示页交互
   - 读取本地保存的简历，渲染为一份连续的 A4 文档
   - 按内容块高度自动分页：每页一张独立的 A4 卡片（圆角 + 阴影 + 页码）
   - 窄屏自动缩放适配，打印时每张卡片对应一页 A4
   ============================================================ */
(() => {
  'use strict';

  const Store = window.ResumeStore;
  const Render = window.ResumeRender;
  if (!Store || !Render) return;

  const pagesEl = document.getElementById('resumePages');
  const statusEl = document.getElementById('resumeStatus');
  const toast = document.getElementById('viewToast');
  const pageMetaEl = document.getElementById('viewPageMeta');
  if (!pagesEl) return;

  const data = Store.load();

  const PAPER_WIDTH_PX = 794; // 210mm @ 96dpi
  const PAGE_HEIGHT_MM = 297;
  const PAGE_PAD_MM = 12.7;

  /* ---------- 工具 ---------- */
  function measureMmToPx() {
    const probe = document.createElement('div');
    probe.style.cssText = 'position:absolute;left:-9999px;top:0;width:100mm;height:100mm;visibility:hidden;pointer-events:none';
    document.body.appendChild(probe);
    const px = probe.getBoundingClientRect().height / 100 || 96 / 25.4;
    probe.remove();
    return px;
  }

  function waitForAssets(root) {
    const fontsReady = document.fonts && document.fonts.ready
      ? document.fonts.ready.catch(() => {})
      : Promise.resolve();
    const imgs = Array.from(root.querySelectorAll('img'));
    // 测量容器在屏幕外，lazy 图片不会加载，这里改为立即加载
    imgs.forEach((img) => { img.loading = 'eager'; });
    const imagesReady = Promise.all(imgs.map((img) => {
      if (img.complete) return Promise.resolve();
      return new Promise((resolve) => {
        img.addEventListener('load', resolve, { once: true });
        img.addEventListener('error', resolve, { once: true });
      });
    }));
    const timeout = new Promise((resolve) => window.setTimeout(resolve, 4000));
    return Promise.race([Promise.all([fontsReady, imagesReady]), timeout]);
  }

  /* ---------- 测量：把简历拆成可独立排布的区块 ---------- */
  function collectUnits(source) {
    const sourceTop = source.getBoundingClientRect().top;
    const contentTop = sourceTop + (parseFloat(getComputedStyle(source).paddingTop) || 0);
    const units = [];

    function add(node, kind) {
      const rect = node.getBoundingClientRect();
      units.push({
        node: node,
        kind: kind,
        top: rect.top - contentTop,
        bottom: rect.bottom - contentTop,
        height: rect.height
      });
    }

    Array.from(source.children).forEach((child) => {
      if (child.classList.contains('works-section')) {
        const head = child.querySelector('.works-head');
        if (head) add(head, 'works-head');
        child.querySelectorAll('.work').forEach((work) => add(work, 'work'));
      } else if (child.classList.contains('resume-header')) {
        add(child, 'header');
      } else if (child.classList.contains('edu-section')) {
        add(child, 'edu');
      } else if (child.classList.contains('skills-section')) {
        add(child, 'skills');
      } else {
        add(child, 'block');
      }
    });

    return units;
  }

  /* 表格单元格会被拉伸到整行高度，这里只计算其自身内容占用的高度 */
  function intrinsicBoxHeight(el) {
    if (!el) return 0;
    const cs = getComputedStyle(el);
    let h = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
    Array.from(el.children).forEach((child) => {
      const childCs = getComputedStyle(child);
      h += child.getBoundingClientRect().height +
        (parseFloat(childCs.marginTop) || 0) +
        (parseFloat(childCs.marginBottom) || 0);
    });
    return h;
  }

  function makeWorkContinuation(sourceWork) {
    const article = document.createElement('article');
    article.className = 'work work-continuation';
    if (sourceWork.dataset.workIndex != null) article.dataset.workIndex = sourceWork.dataset.workIndex;
    article.innerHTML =
      '<div class="work-row work-detail-row">' +
        '<div class="work-media"></div>' +
        '<div class="work-content"></div>' +
      '</div>';
    return article;
  }

  /* 单个工作经历超过一页时，按正文段落拆成多段（续页沿用 logo 列缩进） */
  function splitTallWork(work, cap, mmPx, firstCap) {
    const limitFirst = firstCap || cap;
    const titleRow = work.querySelector('.work-title-row');
    const media = work.querySelector('.work-media');
    const content = work.querySelector('.work-content');
    if (!content) return [{ node: work, height: work.getBoundingClientRect().height + 1 }];

    const titleH = titleRow ? titleRow.getBoundingClientRect().height : 0;
    const mediaH = media ? intrinsicBoxHeight(media) : 0;
    const children = Array.from(content.children);
    if (!children.length) return [{ node: work, height: work.getBoundingClientRect().height + 1 }];

    const infos = children.map((el) => ({
      el: el,
      h: el.getBoundingClientRect().height,
      mb: parseFloat(getComputedStyle(el).marginBottom) || 0
    }));

    const groups = [];
    let idx = 0;
    while (idx < infos.length) {
      const first = groups.length === 0;
      const group = [];
      let contentH = 0;
      let prevMb = 0;
      while (idx < infos.length) {
        const info = infos[idx];
        const nextH = contentH + (group.length ? prevMb : 0) + info.h;
        const total = first
          ? titleH + Math.max(mediaH, nextH) + 0.6 * mmPx
          : nextH + 0.9 * mmPx;
        const limit = first ? limitFirst : cap;
        if (group.length && total > limit + 0.5) break;
        group.push(info);
        contentH = nextH;
        prevMb = info.mb;
        idx += 1;
        if (total > limit + 0.5) break;
      }
      groups.push({ els: group.map((item) => item.el), height: contentH });
    }

    children.forEach((el) => el.remove());

    return groups.map((group, gi) => {
      const node = gi === 0 ? work : makeWorkContinuation(work);
      const target = node.querySelector('.work-content');
      group.els.forEach((el) => target.appendChild(el));
      const height = gi === 0
        ? titleH + Math.max(mediaH, group.height) + 0.6 * mmPx
        : group.height + 0.9 * mmPx;
      return { node: node, height: height + 0.4 * mmPx };
    });
  }

  /* 技能条目过多超过一页时，按条目拆成多段 */
  function splitTallSkills(section, cap, mmPx) {
    const head = section.querySelector('.skills-head');
    const side = section.querySelector('.skills-side');
    const main = section.querySelector('.skills-main');
    if (!main) return [{ node: section, height: section.getBoundingClientRect().height + 1 }];

    const headH = head ? head.getBoundingClientRect().height : 0;
    const sideH = side ? intrinsicBoxHeight(side) : 0;
    const lines = Array.from(main.children);
    if (!lines.length) return [{ node: section, height: section.getBoundingClientRect().height + 1 }];

    const infos = lines.map((el) => ({ el: el, h: el.getBoundingClientRect().height }));
    const groups = [];
    let idx = 0;
    while (idx < infos.length) {
      const first = groups.length === 0;
      const group = [];
      let contentH = 0;
      while (idx < infos.length) {
        const info = infos[idx];
        const nextH = contentH + info.h;
        const total = first
          ? headH + Math.max(sideH, nextH) + 0.5 * mmPx
          : nextH + 0.8 * mmPx;
        if (group.length && total > cap + 0.5) break;
        group.push(info);
        contentH = nextH;
        idx += 1;
        if (total > cap + 0.5) break;
      }
      groups.push({ els: group.map((item) => item.el), height: contentH });
    }

    lines.forEach((el) => el.remove());

    return groups.map((group, gi) => {
      let node = section;
      if (gi > 0) {
        node = document.createElement('section');
        node.className = 'resume-section skills-section skills-continuation';
        node.innerHTML =
          '<div class="skills-row">' +
            '<div class="skills-side"></div>' +
            '<div class="skills-main"></div>' +
          '</div>';
      }
      const target = node.querySelector('.skills-main');
      group.els.forEach((el) => target.appendChild(el));
      const height = gi === 0
        ? headH + Math.max(sideH, group.height) + 0.5 * mmPx
        : group.height + 0.8 * mmPx;
      return { node: node, height: height + 0.4 * mmPx };
    });
  }

  /* 把区块整理成待排版的流，记录相邻区块间距与超大区块的拆分结果 */
  function buildFlow(units, cap, mmPx) {
    const items = [];
    units.forEach((unit, i) => {
      const gapBefore = i === 0 ? 0 : Math.max(0, unit.top - units[i - 1].bottom);

      if (unit.kind === 'work' && unit.height > cap + 0.5) {
        // 紧跟“工作经验”标题时，首段要为标题预留高度，避免标题单独留在页尾
        const prev = i > 0 ? units[i - 1] : null;
        const reserve = prev && prev.kind === 'works-head' ? prev.height + 1.2 * mmPx : 0;
        const chunks = splitTallWork(unit.node, cap, mmPx, cap - reserve - 3 * mmPx);
        chunks.forEach((chunk, ci) => {
          items.push({
            node: chunk.node,
            height: chunk.height,
            gapBefore: ci === 0 ? gapBefore : 1.2 * mmPx,
            keepWithNext: false
          });
        });
        return;
      }

      if (unit.kind === 'skills' && unit.height > cap + 0.5) {
        const chunks = splitTallSkills(unit.node, cap, mmPx);
        chunks.forEach((chunk, ci) => {
          items.push({
            node: chunk.node,
            height: chunk.height,
            gapBefore: ci === 0 ? gapBefore : 1.8 * mmPx,
            keepWithNext: false
          });
        });
        return;
      }

      items.push({
        node: unit.node,
        height: unit.height,
        gapBefore: gapBefore,
        keepWithNext: unit.kind === 'works-head'
      });
    });
    return items;
  }

  /* 顺序装页：整块放不下就整体挪到下一页，分区标题不单独留在页尾 */
  function paginate(items, cap) {
    const pages = [];
    let current = null;
    function newPage() {
      current = { items: [], used: 0 };
      pages.push(current);
    }
    newPage();

    items.forEach((item, i) => {
      if (item.keepWithNext && i + 1 < items.length && current.items.length) {
        const next = items[i + 1];
        const headEnd = current.used + item.gapBefore + item.height;
        const nextNeed = next.gapBefore + next.height;
        if (headEnd + nextNeed > cap + 0.5) newPage();
      }

      const gap = current.items.length ? item.gapBefore : 0;
      if (current.items.length && current.used + gap + item.height > cap + 0.5) {
        newPage();
        current.items.push(item);
        current.used = item.height;
        return;
      }

      current.items.push(item);
      current.used += gap + item.height;
    });

    return pages;
  }

  /* ---------- 渲染为分页卡片 ---------- */
  function pad2(num) {
    return num < 10 ? '0' + num : String(num);
  }

  function renderPages() {
    const mmPx = measureMmToPx();
    const pageH = PAGE_HEIGHT_MM * mmPx;
    const padPx = PAGE_PAD_MM * mmPx;
    const cap = pageH - padPx * 2;

    const source = document.createElement('div');
    source.className = 'resume-paper resume-source';
    source.setAttribute('aria-hidden', 'true');
    document.body.appendChild(source);
    Render.render(source, data);

    return waitForAssets(source).then(() => {
      const units = collectUnits(source);
      const flow = buildFlow(units, cap, mmPx);
      const pages = paginate(flow, cap);
      const total = pages.length;

      const fragment = document.createDocumentFragment();
      pages.forEach((page, pageIndex) => {
        const pageEl = document.createElement('section');
        pageEl.className = 'resume-page';
        pageEl.dataset.page = String(pageIndex + 1);
        pageEl.setAttribute('aria-label', '简历第 ' + (pageIndex + 1) + ' 页，共 ' + total + ' 页');

        const paperEl = document.createElement('div');
        paperEl.className = 'resume-paper resume-page-paper';
        page.items.forEach((item) => paperEl.appendChild(item.node));

        const numEl = document.createElement('span');
        numEl.className = 'resume-page-num';
        numEl.setAttribute('aria-hidden', 'true');
        numEl.textContent = pad2(pageIndex + 1) + ' / ' + pad2(total);

        pageEl.appendChild(paperEl);
        pageEl.appendChild(numEl);
        fragment.appendChild(pageEl);
      });

      pagesEl.innerHTML = '';
      pagesEl.appendChild(fragment);
      source.remove();

      if (pageMetaEl) pageMetaEl.textContent = ' · 共 ' + total + ' 页';
      document.body.dataset.resumePages = String(total);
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
