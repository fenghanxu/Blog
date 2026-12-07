/* ============================================================
   index.html 数据与交互
   - 启动时从 IndexedDB 读取文章
   - 分类 / 搜索 / 排序 / 分页在本地完成
   - 点击标题进详情，点击“编辑”进编辑器
   ============================================================ */
(() => {
  'use strict';

  const Util = window.BlogUtil;
  const SORT_LABEL = { latest: '最新发布', reads: '最多阅读', likes: '最多点赞' };
  const PER_PAGE = 20;

  const state = { cat: 'all', tag: '', q: '', sort: 'latest', page: 1 };
  let articles = [];

  const $ = (selector) => document.querySelector(selector);
  const listEl = $('#articleList');
  const emptyEl = $('#emptyState');
  const pagerEl = $('#pager');
  const rangeEl = $('#rangeInfo');
  const totalEl = $('#totalCount');
  const titleEl = $('#listTitle');
  const sortFilter = $('#sortFilter');
  const sortFilterBtn = $('#sortFilterBtn');
  const sortValue = $('#sortValue');
  const sortMenu = $('#sortMenu');
  const searchInput = $('#searchInput');
  const categoryFilter = $('#categoryFilter');
  const categoryFilterBtn = $('#categoryFilterBtn');
  const categoryMenu = $('#categoryMenu');
  const tagFilter = $('#tagFilter');
  const tagFilterBtn = $('#tagFilterBtn');
  const tagMenu = $('#tagMenu');
  const emptyTitle = $('.empty-title');
  const emptyHint = $('.empty-hint');
  const emptyBtn = $('.empty-btn');
  const toastEl = $('#toast');
  const backupBtn = $('#backupBtn');
  const backupModal = $('#backupModal');
  const exportBackupBtn = $('#exportBackupBtn');
  const exportBackupText = $('#exportBackupText');
  const importFile = $('#importFile');
  const backupFileLabel = $('#backupFileLabel');
  const backupFileText = $('#backupFileText');
  const backupStats = $('#backupStats');
  const exportSearch = $('#exportSearch');
  const exportSelectAll = $('#exportSelectAll');
  const exportClear = $('#exportClear');
  const exportList = $('#exportList');
  const exportSelection = $('#exportSelection');
  const exportImageCount = $('#exportImageCount');
  const deleteAllBtn = $('#deleteAllBtn');
  const deleteAllModal = $('#deleteAllModal');
  const deleteAllSummary = $('#deleteAllSummary');
  const confirmDeleteAllBtn = $('#confirmDeleteAllBtn');
  const imageCheckBtn = $('#imageCheckBtn');
  const imageCheckModal = $('#imageCheckModal');
  const imageCheckTotal = $('#imageCheckTotal');
  const imageCheckUsed = $('#imageCheckUsed');
  const imageCheckOrphan = $('#imageCheckOrphan');
  const imageCheckProgress = $('#imageCheckProgress');
  const imageCheckProgressText = $('#imageCheckProgressText');
  const imageCheckPercent = $('#imageCheckPercent');
  const imageCheckProgressBar = $('#imageCheckProgressBar');
  const imageCheckSelectAll = $('#imageCheckSelectAll');
  const imageCheckDeleteBtn = $('#imageCheckDeleteBtn');
  const imageCheckDeleteText = $('#imageCheckDeleteText');
  const imageCheckSelection = $('#imageCheckSelection');
  const imageCheckList = $('#imageCheckList');
  const imageCheckFootHint = $('#imageCheckFootHint');
  const imageDeleteModal = $('#imageDeleteModal');
  const imageDeleteSummary = $('#imageDeleteSummary');
  const confirmImageDeleteBtn = $('#confirmImageDeleteBtn');
  const visibilityBtn = $('#visibilityBtn');
  const visibilityModal = $('#visibilityModal');
  const visibilityPublicCount = $('#visibilityPublicCount');
  const visibilityPrivateCount = $('#visibilityPrivateCount');
  const visibilityKeepCount = $('#visibilityKeepCount');
  const visibilityTempCount = $('#visibilityTempCount');
  const visibilityHint = $('#visibilityHint');
  const visibilityMakePublicBtn = $('#visibilityMakePublicBtn');
  const visibilityMakePublicText = $('#visibilityMakePublicText');
  const visibilityRestoreBtn = $('#visibilityRestoreBtn');
  const visibilityRestoreText = $('#visibilityRestoreText');
  const visibilityList = $('#visibilityList');
  const visibilityListCount = $('#visibilityListCount');
  const visibilityFootHint = $('#visibilityFootHint');
  const deleteModal = $('#deleteModal');
  const deleteArticleName = $('#deleteArticleName');
  const confirmDeleteBtn = $('#confirmDeleteBtn');
  const categoryModal = $('#categoryModal');
  const categoryForm = $('#categoryForm');
  const categoryInput = $('#categoryInput');
  const categoryList = $('#categoryList');
  const categoryTotal = $('#categoryTotal');
  const categoryError = $('#categoryError');
  const categoryAddBtn = $('#categoryAddBtn');
  const tagModal = $('#tagModal');
  const tagForm = $('#tagForm');
  const tagInput = $('#tagInput');
  const tagList = $('#tagList');
  const tagTotal = $('#tagTotal');
  const tagError = $('#tagError');
  const tagAddBtn = $('#tagAddBtn');

  let toastTimer = 0;
  const exportState = { q: '', selected: new Set(), items: [], imageSizes: new Map(), limit: 80, exporting: false };
  const imageCheckState = {
    images: [],
    orphans: [],
    selected: new Set(),
    scanning: false,
    deleting: false,
    scanToken: 0,
    thumbUrls: new Map(),
    thumbObserver: null,
    pendingDeleteIds: []
  };
  let pendingDeleteId = null;
  let deleteTrigger = null;
  let deleting = false;
  let deletingAll = false;
  let visibilityBusy = false;
  function toast(message) {
    toastEl.textContent = message;
    toastEl.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-show'), 2600);
  }

  function counts() {
    return articles.reduce((acc, item) => {
      acc[item.cat] = (acc[item.cat] || 0) + 1;
      return acc;
    }, { all: articles.length });
  }

  function renderSort() {
    sortMenu.innerHTML = Object.entries(SORT_LABEL).map(([value, label]) => `
      <button class="category-menu-item${state.sort === value ? ' is-active' : ''}" type="button" role="menuitemradio" aria-checked="${state.sort === value}" data-sort="${value}">
        <span>${label}</span>
      </button>`).join('');
    sortValue.textContent = SORT_LABEL[state.sort];
  }

  function openSortMenu() {
    closeCategoryMenu();
    closeTagMenu();
    renderSort();
    sortMenu.hidden = false;
    sortFilterBtn.setAttribute('aria-expanded', 'true');
    sortMenu.querySelector('.category-menu-item.is-active')?.focus();
  }

  function closeSortMenu() {
    sortMenu.hidden = true;
    sortFilterBtn.setAttribute('aria-expanded', 'false');
  }

  function selectSort(sort) {
    state.sort = sort;
    state.page = 1;
    closeSortMenu();
    renderSort();
    render();
    sortFilterBtn.focus();
  }

  function renderCategories() {
    const map = counts();
    const categories = Util.getCategories();
    const items = categories.map((category) => `
      <button class="category-menu-item${state.cat === category.id ? ' is-active' : ''}" type="button" role="menuitemradio" aria-checked="${state.cat === category.id}" data-cat="${Util.escapeHtml(category.id)}">
        <span>${Util.escapeHtml(category.label)}</span><span class="category-menu-count">${Util.pad2(map[category.id] || 0)}</span>
      </button>`);
    categoryMenu.innerHTML = `
      <button class="category-menu-item${state.cat === 'all' ? ' is-active' : ''}" type="button" role="menuitemradio" aria-checked="${state.cat === 'all'}" data-cat="all">
        <span>全部文章</span><span class="category-menu-count">${Util.pad2(map.all || 0)}</span>
      </button>
      ${items.join('')}
      <div class="category-menu-divider" role="separator"></div>
      <button class="category-menu-edit" type="button" role="menuitem" data-category-edit>
        <span>分类编辑</span><svg class="icon"><use href="#i-pen"/></svg>
      </button>`;
    if (state.cat !== 'all' && !categories.some((item) => item.id === state.cat) && !articles.some((item) => item.cat === state.cat)) {
      state.cat = 'all';
    }
    categoryFilterBtn.querySelector('span').textContent = state.cat === 'all' ? '分类' : (categories.find((item) => item.id === state.cat)?.label || '分类');
  }

  function openCategoryMenu() {
    closeSortMenu();
    closeTagMenu();
    renderCategories();
    categoryMenu.hidden = false;
    categoryFilterBtn.setAttribute('aria-expanded', 'true');
    categoryMenu.querySelector('.category-menu-item')?.focus();
  }

  function closeCategoryMenu() {
    categoryMenu.hidden = true;
    categoryFilterBtn.setAttribute('aria-expanded', 'false');
  }

  function selectCategory(cat) {
    state.cat = cat;
    state.page = 1;
    closeCategoryMenu();
    render();
    renderCategories();
    categoryFilterBtn.focus();
  }

  function syncAllCategories() {
    renderCategories();
    renderTags();
  }

  function tagCounts() {
    return articles.reduce((map, item) => {
      (item.tags || []).forEach((tag) => { map[tag] = (map[tag] || 0) + 1; });
      return map;
    }, {});
  }

  function renderTags() {
    const map = tagCounts();
    const tags = Util.getTags();
    tagMenu.innerHTML = `${tags.map((tag) => `
        <button class="category-menu-item${state.tag === tag ? ' is-active' : ''}" type="button" role="menuitemradio" aria-checked="${state.tag === tag}" data-tag="${Util.escapeHtml(tag)}">
          <span>${Util.escapeHtml(tag)}</span><span class="category-menu-count">${Util.pad2(map[tag] || 0)}</span>
        </button>`).join('')}
      <div class="category-menu-divider" role="separator"></div>
      <button class="category-menu-edit" type="button" role="menuitem" data-tag-edit>
        <span>标签编辑</span><svg class="icon"><use href="#i-pen"/></svg>
      </button>`;
    if (state.tag && !tags.includes(state.tag)) state.tag = '';
    tagFilterBtn.querySelector('span').textContent = state.tag || '标签';
  }

  function openTagMenu() {
    closeSortMenu();
    closeCategoryMenu();
    renderTags();
    tagMenu.hidden = false;
    tagFilterBtn.setAttribute('aria-expanded', 'true');
    tagMenu.querySelector('.category-menu-item')?.focus();
  }

  function closeTagMenu() {
    tagMenu.hidden = true;
    tagFilterBtn.setAttribute('aria-expanded', 'false');
  }

  function selectTag(tag) {
    state.tag = tag && tag !== state.tag ? tag : '';
    state.page = 1;
    closeTagMenu();
    render();
    renderTags();
    tagFilterBtn.focus();
  }

  function searchText(item) {
    return [item.title, item.summary, (item.tags || []).join(' '), Util.stripMarkdown(item.body)]
      .join(' ')
      .toLowerCase();
  }

  function pinTime(item) {
    const time = item?.pinnedAt ? new Date(item.pinnedAt).getTime() : 0;
    return Number.isFinite(time) ? time : 0;
  }

  function filtered() {
    const query = state.q.trim().toLowerCase();
    let items = articles.filter((item) => (state.cat === 'all' || item.cat === state.cat)
      && (!state.tag || (item.tags || []).includes(state.tag)));

    if (query) items = items.filter((item) => searchText(item).includes(query));

    const sorters = {
      latest: (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
      reads: (a, b) => b.reads - a.reads,
      likes: (a, b) => b.likes - a.likes
    };
    const bySort = sorters[state.sort];

    // 置顶文章按置顶时间排在前面，其余文章按当前排序方式排列。
    return items.sort((a, b) => {
      const aPinned = pinTime(a);
      const bPinned = pinTime(b);
      if (aPinned !== bPinned) return bPinned - aPinned;

      return bySort(a, b);
    });
  }

  function rowTemplate(item) {
    const tags = (item.tags || [])
      .map((tag) => `<span class="tag">${Util.escapeHtml(tag)}</span>`)
      .join('');
    const detailUrl = `detail.html?id=${encodeURIComponent(item.id)}`;
    const editUrl = `edit.html?id=${encodeURIComponent(item.id)}`;
    const pinned = Boolean(item.pinnedAt);
    const pinText = pinned ? '取消置顶' : '置顶';
    const isDraft = item.isDraft === true;
    const visibility = Util.resolveVisibility(item.visibility, item.temporaryPublic === true);
    const visibilityMeta = Util.VISIBILITY[visibility] || Util.VISIBILITY.private;
    const statusBadge = isDraft
      ? '<span class="visibility-badge is-draft" title="草稿不会进入只读站点，也不计入四种可见范围">草稿</span>'
      : `<span class="visibility-badge is-${visibilityMeta.tone}" title="${visibilityMeta.hint}">${visibilityMeta.label}</span>`;

    return `
      <article class="row${pinned ? ' is-pinned' : ''}${isDraft ? ' is-draft' : ''}" data-id="${Util.escapeHtml(item.id)}">
        <span class="row-cat"><span class="category-badge">${Util.escapeHtml(Util.categoryLabel(item.cat))}</span></span>
        <a class="row-main" href="${detailUrl}" target="_blank" rel="noopener" aria-label="在新标签页阅读：${Util.escapeHtml(item.title)}">
          <h2 class="title">${Util.escapeHtml(item.title)}${statusBadge}</h2>
          <p class="summary">${Util.escapeHtml(item.summary || '暂无摘要')}</p>
          <div class="tags">${tags}</div>
        </a>
        <div class="row-side">
          <div class="meta">
            <span>${Util.formatListDate(item.createdAt)}</span>
            <span class="dot">·</span>
            <span>阅读 ${Util.formatReads(item.reads)}</span>
          </div>
          <div class="row-actions">
            <button class="pin-btn${pinned ? ' is-pinned' : ''}" type="button" data-pin-id="${Util.escapeHtml(item.id)}" data-pinned="${pinned}" aria-pressed="${pinned}" aria-label="${pinText}：${Util.escapeHtml(item.title)}" title="${pinText}">
              <svg class="icon"><use href="#i-pin"/></svg><span>${pinText}</span>
            </button>
            <a class="edit-link" href="${editUrl}" target="_blank" rel="noopener" aria-label="在新标签页编辑：${Util.escapeHtml(item.title)}">
              <svg class="icon"><use href="#i-pen"/></svg>编辑
            </a>
            <button class="delete-btn" type="button" data-delete-id="${Util.escapeHtml(item.id)}" aria-label="删除：${Util.escapeHtml(item.title)}">
              <svg class="icon"><use href="#i-trash"/></svg>删除
            </button>
          </div>
        </div>
      </article>`;
  }

  function pageNumbers(current, total) {
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
    const pages = [1];
    const start = Math.max(2, current - 1);
    const end = Math.min(total - 1, current + 1);
    if (start > 2) pages.push('...');
    for (let i = start; i <= end; i += 1) pages.push(i);
    if (end < total - 1) pages.push('...');
    pages.push(total);
    return pages;
  }

  function paintPager(totalPages) {
    if (totalPages <= 1) {
      pagerEl.innerHTML = '';
      return;
    }

    const items = pageNumbers(state.page, totalPages).map((item) => {
      if (item === '...') return '<span class="gap">…</span>';
      const active = item === state.page;
      return `<button type="button" data-page="${item}" class="${active ? 'is-active' : ''}" aria-label="第 ${item} 页" ${active ? 'aria-current="page"' : ''}>${item}</button>`;
    });

    items.push(`<button type="button" class="next" data-next="1" ${state.page >= totalPages ? 'disabled' : ''}>下一页<svg class="icon"><use href="#i-arrow"/></svg></button>`);
    pagerEl.innerHTML = items.join('');
  }

  function setEmpty(kind, title, hint, buttonText) {
    emptyEl.hidden = false;
    listEl.hidden = true;
    emptyTitle.textContent = title;
    emptyHint.textContent = hint;
    emptyBtn.textContent = buttonText;
    emptyBtn.dataset.mode = kind;
  }

  function render() {
    deleteAllBtn.disabled = !articles.length;
    const items = filtered();
    const total = items.length;
    const totalPages = Math.max(1, Math.ceil(total / PER_PAGE));
    state.page = Math.min(state.page, totalPages);

    const startIndex = (state.page - 1) * PER_PAGE;
    const pageItems = items.slice(startIndex, startIndex + PER_PAGE);

    titleEl.textContent = SORT_LABEL[state.sort];
    totalEl.textContent = `共 ${total} 篇`;

    if (!articles.length) {
      setEmpty('blank', '还没有文章', '写下第一篇，记录此刻的想法', '写第一篇文章');
      pagerEl.innerHTML = '';
      rangeEl.textContent = '显示 0-0 篇，共 0 篇';
      return;
    }

    if (!total) {
      setEmpty('filter', '没有找到相关文章', '换个关键词，或者切回“全部文章”看看', '重置筛选');
      pagerEl.innerHTML = '';
      rangeEl.textContent = '显示 0-0 篇，共 0 篇';
      return;
    }

    emptyEl.hidden = true;
    listEl.hidden = false;
    listEl.innerHTML = pageItems.map((item) => rowTemplate(item)).join('');
    rangeEl.textContent = `显示 ${startIndex + 1}-${startIndex + pageItems.length} 篇，共 ${total} 篇`;
    paintPager(totalPages);
  }

  async function loadArticles() {
    try {
      await window.BlogDB.ready();
      articles = await window.BlogDB.list();
      renderCategories();
      renderTags();
      render();
      if (!visibilityModal.hidden) renderVisibilityModal();
    } catch (error) {
      setEmpty('error', '读取文章失败', error.message || '请刷新页面重试', '重新加载');
      totalEl.textContent = '共 0 篇';
      pagerEl.innerHTML = '';
      rangeEl.textContent = '显示 0-0 篇，共 0 篇';
    }
  }

  // 编辑页在新标签页打开，回到列表时同步一次最新数据。
  let lastArticleRefresh = 0;
  async function refreshArticlesOnReturn() {
    const now = Date.now();
    if (now - lastArticleRefresh < 500) return;
    lastArticleRefresh = now;
    await loadArticles();
  }

  /* ---------------- 分类编辑 ---------------- */
  function showCategoryError(message = '') {
    categoryError.textContent = message;
    categoryError.hidden = !message;
  }

  function categoryUsage() {
    return articles.reduce((map, item) => {
      map[item.cat] = (map[item.cat] || 0) + 1;
      return map;
    }, {});
  }

  function renderCategoryManager() {
    const categories = Util.getCategories();
    const usage = categoryUsage();
    categoryList.innerHTML = categories.map((category) => {
      const used = usage[category.id] || 0;
      const title = used ? `这个分类下还有 ${used} 篇文章，暂不能删除` : '删除分类';
      return `
        <div class="category-tile${used ? ' is-used' : ''}" data-category-id="${Util.escapeHtml(category.id)}" title="${used ? `有 ${used} 篇文章使用` : '暂无文章使用'}">
          <button class="category-name" type="button" data-rename-category="${Util.escapeHtml(category.id)}" title="点击文字可重命名分类">
            <span>${Util.escapeHtml(category.label)}</span>
            <svg class="icon category-edit-icon" aria-hidden="true"><use href="#i-pen"/></svg>
          </button>
          <button class="category-tile-close" type="button" data-delete-category="${Util.escapeHtml(category.id)}" title="${title}" aria-label="删除分类：${Util.escapeHtml(category.label)}" ${used || categories.length <= 1 ? 'disabled' : ''}>
            <svg class="icon"><use href="#i-close"/></svg>
          </button>
        </div>`;
    }).join('');
    categoryTotal.textContent = `共 ${categories.length} 个`;
  }

  function openCategoryModal() {
    showCategoryError();
    renderCategoryManager();
    categoryModal.hidden = false;
    document.body.style.overflow = 'hidden';
    categoryModal.querySelector('.modal-close')?.focus();
  }

  function closeCategoryModal() {
    categoryModal.hidden = true;
    document.body.style.overflow = '';
    categoryFilterBtn.focus();
  }

  function syncCategoryViews() {
    renderCategoryManager();
    syncAllCategories();
    render();
  }

  function updateCategoryAddState() {
    const disabled = !categoryInput.value.trim();
    categoryAddBtn.disabled = disabled;
    categoryAddBtn.setAttribute('aria-disabled', String(disabled));
  }

  function detectCategoryChange(event) {
    if (event.key === 'zjian.categories' && event.newValue !== event.oldValue) {
      syncCategoryViews();
    }
  }

  function loadCategoriesFromStorage() {
    try {
      const stored = JSON.parse(localStorage.getItem('zjian.categories') || 'null');
      if (Array.isArray(stored) && stored.length) {
        Util.applyCategories(stored);
      }
    } catch (error) {
      // 本地分类数据损坏时保留当前内存中的分类。
    }
    if (!categoryModal.hidden) syncCategoryViews();
    else {
      syncAllCategories();
      render();
    }
  }

  function startCategoryRename(id) {
    const tile = categoryList.querySelector(`[data-category-id="${CSS.escape(id)}"]`);
    const category = Util.getCategories().find((item) => item.id === id);
    if (!tile || !category || tile.classList.contains('is-editing')) return;

    const nameButton = tile.querySelector('.category-name');
    const closeButton = tile.querySelector('.category-tile-close');
    const input = document.createElement('input');
    input.className = 'category-rename-input';
    input.type = 'text';
    input.maxLength = 16;
    input.value = category.label;
    input.setAttribute('aria-label', '新的分类名称');
    tile.classList.add('is-editing');
    tile.insertBefore(input, nameButton);
    nameButton.hidden = true;
    if (closeButton) closeButton.hidden = true;

    let finished = false;
    const finish = (save) => {
      if (finished) return;
      finished = true;
      if (!save) {
        input.remove();
        nameButton.hidden = false;
        if (closeButton) closeButton.hidden = false;
        tile.classList.remove('is-editing');
        return;
      }
      try {
        Util.renameCategory(id, input.value);
        showCategoryError();
        syncCategoryViews();
        toast('分类名称已更新');
      } catch (error) {
        finished = false;
        showCategoryError(error.message);
        input.focus();
        input.select();
      }
    };

    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        finish(true);
      } else if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        finish(false);
      }
    });
    input.addEventListener('blur', () => finish(false));
    input.focus();
    input.select();
  }

  /* ---------------- 标签编辑 ---------------- */
  function showTagError(message = '') {
    tagError.textContent = message;
    tagError.hidden = !message;
  }

  function tagUsage() {
    return articles.reduce((map, item) => {
      (item.tags || []).forEach((tag) => { map[tag] = (map[tag] || 0) + 1; });
      return map;
    }, {});
  }

  function renderTagManager() {
    const tags = Util.getTags();
    const usage = tagUsage();
    tagList.innerHTML = tags.map((tag) => {
      const used = usage[tag] || 0;
      return `
        <div class="category-tile${used ? ' is-used' : ''}" data-tag-name="${Util.escapeHtml(tag)}">
          <span class="category-name tag-name" title="${used ? `有 ${used} 篇文章使用` : '暂无文章使用'}">${Util.escapeHtml(tag)}</span>
          <button class="category-tile-close" type="button" data-delete-tag="${Util.escapeHtml(tag)}" title="${used ? `这个标签下还有 ${used} 篇文章，暂不能删除` : '删除标签'}" aria-label="删除标签：${Util.escapeHtml(tag)}" ${used ? 'disabled' : ''}>
            <svg class="icon"><use href="#i-close"/></svg>
          </button>
        </div>`;
    }).join('');
    tagTotal.textContent = `共 ${tags.length} 个`;
  }

  function openTagModal() {
    showTagError();
    renderTagManager();
    tagModal.hidden = false;
    document.body.style.overflow = 'hidden';
    tagModal.querySelector('.modal-close')?.focus();
  }

  function closeTagModal() {
    tagModal.hidden = true;
    document.body.style.overflow = '';
    tagFilterBtn.focus();
  }

  function updateTagAddState() {
    const disabled = !tagInput.value.trim();
    tagAddBtn.disabled = disabled;
    tagAddBtn.setAttribute('aria-disabled', String(disabled));
  }

  function syncTagViews() {
    if (!tagModal.hidden) renderTagManager();
    renderTags();
    render();
  }

  function loadTagsFromStorage() {
    try {
      const stored = JSON.parse(localStorage.getItem('zjian.tags') || 'null');
      if (Array.isArray(stored) && stored.length) {
        const incoming = stored.map((tag) => String(tag || '').trim()).filter(Boolean);
        if (JSON.stringify(incoming) !== JSON.stringify(Util.getTags())) {
          Util.applyTags(incoming);
        }
      }
    } catch (error) {
      // 本地标签数据损坏时保留当前内存中的标签。
    }
    if (!tagModal.hidden) renderTagManager();
    renderTags();
    render();
  }

  /* ---------------- 备份与恢复 ---------------- */
  const EXPORT_PAGE_SIZE = 80;

  function formatBytes(bytes) {
    const value = Math.max(0, Number(bytes) || 0);
    if (value < 1024) return `${value} B`;
    const units = ['KB', 'MB', 'GB', 'TB'];
    let size = value / 1024;
    let index = 0;
    while (size >= 1024 && index < units.length - 1) {
      size /= 1024;
      index += 1;
    }
    return `${size >= 10 ? size.toFixed(0) : size.toFixed(1)} ${units[index]}`;
  }

  function exportMatches(item) {
    const query = exportState.q.trim().toLowerCase();
    if (!query) return true;
    return [item.title, item.summary, (item.tags || []).join(' '), Util.categoryLabel(item.cat)]
      .join(' ')
      .toLowerCase()
      .includes(query);
  }

  function exportVisibleItems() {
    return exportState.items.filter((item) => exportMatches(item));
  }

  function exportItemImageCount(item) {
    return Util.localImageIds(item.body).filter((id) => exportState.imageSizes.has(id)).length;
  }

  function selectedExportTotals() {
    const selectedItems = exportState.items.filter((item) => exportState.selected.has(item.id));
    const imageIds = new Set();
    let textBytes = 0;
    let imageBytes = 0;
    selectedItems.forEach((item) => {
      Util.localImageIds(item.body).forEach((id) => {
        if (!exportState.imageSizes.has(id) || imageIds.has(id)) return;
        imageIds.add(id);
        imageBytes += exportState.imageSizes.get(id) || 0;
      });
      // 正文按 UTF-8 字节数粗估，图片另按 data URL 的 Base64 体积放大。
      textBytes += new TextEncoder().encode(item.body || '').length;
    });
    return {
      articles: selectedItems.length,
      images: imageIds.size,
      bytes: Math.round(textBytes + imageBytes * 1.34)
    };
  }

  function updateExportFooter() {
    if (!exportSelection || !exportImageCount) return;
    const totals = selectedExportTotals();
    const splitHint = totals.bytes > 300 * 1024 * 1024 ? ' · 将分片导出' : '';
    exportSelection.textContent = `已选 ${totals.articles} 篇 · 约 ${formatBytes(totals.bytes)}${splitHint}`;
    exportImageCount.textContent = `含 ${totals.images} 张本地图片`;
    exportBackupBtn.disabled = exportState.exporting || totals.articles === 0;
    exportBackupBtn.setAttribute('aria-disabled', String(exportBackupBtn.disabled));
    if (!exportState.exporting) {
      exportBackupText.textContent = totals.articles ? `导出所选（${totals.articles}）` : '导出所选文章';
    }
  }

  function renderExportList() {
    if (!exportList) return;
    const visible = exportVisibleItems();
    const selectedVisible = visible.filter((item) => exportState.selected.has(item.id)).length;
    if (!exportState.items.length) {
      exportList.innerHTML = '<p class="export-empty">还没有文章，先写一篇再来备份吧。</p>';
      exportSelectAll.textContent = '全选';
      exportClear.disabled = !exportState.selected.size;
      updateExportFooter();
      return;
    }
    if (!visible.length) {
      exportList.innerHTML = '<p class="export-empty">没有匹配的文章，换个关键词试试。</p>';
      exportSelectAll.textContent = '全选';
      exportClear.disabled = !exportState.selected.size;
      updateExportFooter();
      return;
    }

    const shown = visible.slice(0, exportState.limit);
    const rows = shown.map((item) => {
      const checked = exportState.selected.has(item.id);
      const imageCount = exportItemImageCount(item);
      return `
        <label class="export-item${checked ? ' is-selected' : ''}">
          <input type="checkbox" data-export-id="${Util.escapeHtml(item.id)}" ${checked ? 'checked' : ''}>
          <span class="export-item-main">
            <span class="export-item-title">${Util.escapeHtml(item.title)}</span>
            <span class="export-item-meta">${Util.escapeHtml(Util.categoryLabel(item.cat))} · ${Util.formatListDate(item.createdAt)}${imageCount ? ` · ${imageCount} 张图片` : ''}</span>
          </span>
        </label>`;
    });
    if (visible.length > shown.length) {
      rows.push(`<button class="export-more" type="button" data-export-more>再显示 ${Math.min(EXPORT_PAGE_SIZE, visible.length - shown.length)} 篇（剩余 ${visible.length - shown.length} 篇）</button>`);
    }
    exportList.innerHTML = rows.join('');
    exportSelectAll.textContent = selectedVisible === visible.length ? '取消全选' : '全选';
    exportClear.disabled = !exportState.selected.size;
    updateExportFooter();
  }

  async function refreshBackupStats() {
    if (!backupStats) return;
    backupStats.textContent = '正在统计…';
    try {
      await window.BlogDB.ready();
      const [items, imageMeta] = await Promise.all([
        window.BlogDB.list(),
        window.BlogDB.listImageMeta()
      ]);
      exportState.items = items;
      exportState.imageSizes = new Map(imageMeta.map((image) => [image.id, image.size]));
      const ids = new Set(items.map((item) => item.id));
      Array.from(exportState.selected).forEach((id) => {
        if (!ids.has(id)) exportState.selected.delete(id);
      });
      backupStats.textContent = `本地共 ${items.length} 篇文章 · ${imageMeta.length} 张图片`;
      renderExportList();
    } catch (error) {
      backupStats.textContent = '暂时无法统计';
      exportList.innerHTML = '<p class="export-empty">读取文章失败，请关掉窗口后重试。</p>';
      updateExportFooter();
    }
  }

  function openBackup() {
    backupModal.hidden = false;
    document.body.style.overflow = 'hidden';
    refreshBackupStats();
    backupModal.querySelector('.modal-close')?.focus();
  }

  function closeBackup() {
    backupModal.hidden = true;
    document.body.style.overflow = '';
    backupBtn.focus();
  }

  function backupFileName(count = 0) {
    const now = new Date();
    const day = `${now.getFullYear()}${Util.pad2(now.getMonth() + 1)}${Util.pad2(now.getDate())}`;
    const time = `${Util.pad2(now.getHours())}${Util.pad2(now.getMinutes())}`;
    return `zjian-backup-${day}-${time}${count ? `-${count}篇` : ''}.json`;
  }

  function backupPartFileName(count, index, total) {
    const base = backupFileName(count);
    return base.replace(/\.json$/, `-part${index}of${total}.json`);
  }

  async function saveBlobToDirectory(directoryHandle, filename, blob) {
    const fileHandle = await directoryHandle.getFileHandle(filename, { create: true });
    const writable = await fileHandle.createWritable();
    await writable.write(blob);
    await writable.close();
  }

  function downloadBlob(filename, blob) {
    const link = document.createElement('a');
    const objectUrl = URL.createObjectURL(blob);
    link.href = objectUrl;
    link.download = filename;
    link.click();
    // 大文件下载可能持续较久，过早释放 Blob URL 会中断下载。
    setTimeout(() => URL.revokeObjectURL(objectUrl), 60000);
  }

  async function downloadBackup() {
    if (exportState.exporting) return;
    const selectedIds = exportState.items
      .filter((item) => exportState.selected.has(item.id))
      .map((item) => item.id);
    if (!selectedIds.length) {
      toast('请先勾选要导出的文章');
      return;
    }

    exportState.exporting = true;
    exportBackupText.textContent = '正在打包…';
    updateExportFooter();

    try {
      const estimatedBytes = selectedExportTotals().bytes;
      const shouldSplit = estimatedBytes > 300 * 1024 * 1024;
      let directoryHandle = null;

      if (shouldSplit && typeof window.showDirectoryPicker === 'function') {
        try {
          directoryHandle = await window.showDirectoryPicker({
            id: 'zjian-blog-backups',
            mode: 'readwrite'
          });
        } catch (error) {
          if (error?.name === 'AbortError') return;
          // 某些环境（例如 file:// 页面）可能禁用目录选择，退回普通下载。
          directoryHandle = null;
          const confirmed = window.confirm('无法直接保存到文件夹，将分成多个 JSON 文件下载。浏览器可能询问是否允许下载多个文件，请选择允许。');
          if (!confirmed) return;
        }
      } else if (shouldSplit) {
        const confirmed = window.confirm('备份过大，将分成多个 JSON 文件下载。浏览器可能询问是否允许下载多个文件，请选择允许。');
        if (!confirmed) return;
      }

      await window.BlogDB.ready();
      let exportedArticles = 0;
      let exportedImages = 0;
      const exportedImageIds = new Set();
      let partTotal = 0;

      // 大备份逐片读取、逐片写出，避免把所有图片的 data URL 同时挤进内存。
      for await (const part of window.BlogDB.exportBackupParts(selectedIds, { maxPartBytes: 256 * 1024 * 1024 })) {
        partTotal = part.total;
        exportedArticles += part.payload.articles.length;
        part.payload.images.forEach((image) => exportedImageIds.add(image.id));
        exportedImages = exportedImageIds.size;
        exportBackupText.textContent = `正在导出 ${part.index}/${part.total}…`;

        const filename = backupPartFileName(part.payload.articles.length, part.index, part.total);
        if (directoryHandle) {
          await saveBlobToDirectory(directoryHandle, filename, part.blob);
        } else {
          downloadBlob(filename, part.blob);
          // 给浏览器一点时间开始下载，降低连续触发下载被拦截的概率。
          await new Promise((resolve) => setTimeout(resolve, 1200));
        }
      }

      if (!partTotal) {
        toast('选中的文章已经不存在，请刷新后重试');
        return;
      }

      const savedTo = directoryHandle ? `已保存到所选文件夹（${partTotal} 个文件）` : `已分成 ${partTotal} 个文件下载`;
      toast(`${savedTo}：${exportedArticles} 篇文章、${exportedImages} 张图片`);
    } catch (error) {
      toast(error.message || '备份导出失败');
    } finally {
      exportState.exporting = false;
      updateExportFooter();
    }
  }

  async function importBackupFiles(files) {
    const selectedFiles = Array.from(files || []).filter(Boolean);
    if (!selectedFiles.length) return;

    const sorter = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
    selectedFiles.sort((a, b) => sorter.compare(a.name, b.name));
    backupFileLabel.classList.add('is-busy');
    backupFileText.textContent = '正在导入…';

    try {
      const mode = document.querySelector('input[name="importMode"]:checked')?.value || 'merge';
      if (mode === 'replace' && !window.confirm('覆盖恢复会清空当前所有文章和本地图片，且无法撤销。确定继续吗？')) {
        return;
      }

      let imported = 0;
      let images = 0;
      let skipped = 0;

      await window.BlogDB.ready();
      for (let index = 0; index < selectedFiles.length; index += 1) {
        const file = selectedFiles[index];
        backupFileText.textContent = `正在导入 ${index + 1}/${selectedFiles.length}…`;

        let data = null;
        try {
          data = JSON.parse(await file.text());
        } catch (error) {
          throw new Error(`${file.name} 不是有效的 JSON 备份`);
        }
        if (!data || !Array.isArray(data.articles)) {
          throw new Error(`${file.name} 不是字间博客的备份`);
        }

        // 覆盖恢复只在第一个分片清空，后续分片合并进来，避免后面的分片把前面的结果清掉。
        const partMode = index === 0 ? mode : 'merge';
        const result = await window.BlogDB.importBackup(data, partMode);
        imported += result.imported;
        images += result.images;
        skipped += result.skipped;
      }

      const skippedText = skipped ? `，跳过 ${skipped} 篇同 ID 文章` : '';
      const fileText = selectedFiles.length > 1 ? `（${selectedFiles.length} 个文件）` : '';
      toast(`导入完成${fileText}：${imported} 篇文章、${images} 张图片${skippedText}`);
      if (imported) {
        state.sort = 'latest';
        renderSort();
        state.page = 1;
      }
      closeBackup();
      await loadArticles();
    } catch (error) {
      toast(error.message || '导入失败，请检查备份文件');
    } finally {
      backupFileLabel.classList.remove('is-busy');
      backupFileText.textContent = '选择备份文件';
      importFile.value = '';
    }
  }

  /* ---------------- 图片检查 ---------------- */
  function setImageCheckProgress(percent, label = '') {
    const value = Math.max(0, Math.min(100, Math.round(Number(percent) || 0)));
    imageCheckProgressBar.style.width = `${value}%`;
    imageCheckPercent.textContent = `${value}%`;
    imageCheckProgress.setAttribute('aria-valuenow', String(value));
    if (label) imageCheckProgressText.textContent = label;
  }

  function disconnectImageCheckObserver() {
    if (imageCheckState.thumbObserver) {
      imageCheckState.thumbObserver.disconnect();
      imageCheckState.thumbObserver = null;
    }
  }

  function revokeImageCheckThumbUrls() {
    imageCheckState.thumbUrls.forEach((url) => URL.revokeObjectURL(url));
    imageCheckState.thumbUrls.clear();
  }

  function collectDraftImageUsage() {
    const ids = new Set();
    let count = 0;
    for (let index = 0; index < localStorage.length; index += 1) {
      const key = localStorage.key(index);
      if (!key?.startsWith('zjian.edit.draft.')) continue;
      count += 1;
      try {
        const draft = JSON.parse(localStorage.getItem(key) || 'null');
        Util.localImageIds(draft?.body || '').forEach((id) => ids.add(id));
      } catch (error) {
        // 损坏的草稿不参与引用判断。
      }
    }
    return { ids, count };
  }

  function updateImageCheckControls() {
    const orphans = imageCheckState.orphans;
    const allSelected = orphans.length > 0 && imageCheckState.selected.size === orphans.length;
    imageCheckSelectAll.disabled = imageCheckState.scanning || !orphans.length;
    imageCheckSelectAll.textContent = allSelected ? '取消全选' : '全选';
    imageCheckDeleteBtn.disabled = imageCheckState.scanning || imageCheckState.deleting || !imageCheckState.selected.size;
    imageCheckDeleteText.textContent = allSelected
      ? `删除全部图片（${imageCheckState.selected.size}）`
      : `删除选中图片（${imageCheckState.selected.size}）`;

    if (imageCheckState.scanning) imageCheckSelection.textContent = '正在检查图片引用…';
    else if (!orphans.length) imageCheckSelection.textContent = '没有需要清理的图片';
    else imageCheckSelection.textContent = `已选 ${imageCheckState.selected.size} / ${orphans.length} 张`;
  }

  function imageCheckItemTemplate(image) {
    const checked = imageCheckState.selected.has(image.id);
    const path = `blog-image/${encodeURIComponent(image.id)}`;
    const type = String(image.type || '').replace(/^image\//, '').toUpperCase() || '图片';
    const created = image.createdAt ? Util.formatListDate(image.createdAt) : '时间未知';
    return `
      <label class="image-check-item${checked ? ' is-selected' : ''}">
        <input type="checkbox" data-check-image-id="${Util.escapeHtml(image.id)}" ${checked ? 'checked' : ''} aria-label="选择图片 ${Util.escapeHtml(path)}">
        <span class="image-check-thumb" data-image-id="${Util.escapeHtml(image.id)}">
          <span class="image-check-thumb-empty">预览</span>
          <img alt="">
        </span>
        <span class="image-check-item-main">
          <span class="image-check-item-name">${Util.escapeHtml(image.name || path)}</span>
          <code class="image-check-item-path">${Util.escapeHtml(path)}</code>
          <span class="image-check-item-meta">${Util.escapeHtml(formatBytes(image.size))} · ${Util.escapeHtml(type)} · ${Util.escapeHtml(created)}</span>
        </span>
      </label>`;
  }

  async function loadImageCheckThumb(node, token) {
    if (!node || node.classList.contains('has-image') || node.classList.contains('is-missing')) return;
    const id = node.dataset.imageId;
    if (!id) return;
    node.dataset.loading = '1';
    try {
      const image = await window.BlogDB.getImage(id);
      if (token !== imageCheckState.scanToken || !node.isConnected) return;
      if (!image?.blob) {
        node.classList.add('is-missing');
        const label = node.querySelector('.image-check-thumb-empty');
        if (label) label.textContent = '缺失';
        return;
      }
      let url = imageCheckState.thumbUrls.get(id);
      if (!url) {
        url = URL.createObjectURL(image.blob);
        imageCheckState.thumbUrls.set(id, url);
      }
      const img = node.querySelector('img');
      if (!img) return;
      img.src = url;
      img.alt = image.name || '未使用图片';
      node.classList.add('has-image');
    } catch (error) {
      if (token !== imageCheckState.scanToken || !node.isConnected) return;
      node.classList.add('is-missing');
      const label = node.querySelector('.image-check-thumb-empty');
      if (label) label.textContent = '缺失';
    } finally {
      delete node.dataset.loading;
    }
  }

  function setupImageCheckThumbnails() {
    disconnectImageCheckObserver();
    const nodes = Array.from(imageCheckList.querySelectorAll('[data-image-id]'));
    if (!nodes.length) return;
    const token = imageCheckState.scanToken;
    if (typeof IntersectionObserver !== 'function') {
      nodes.forEach((node) => loadImageCheckThumb(node, token));
      return;
    }

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        observer.unobserve(entry.target);
        loadImageCheckThumb(entry.target, token);
      });
    }, { root: imageCheckList, rootMargin: '120px' });
    imageCheckState.thumbObserver = observer;
    nodes.forEach((node) => observer.observe(node));
  }

  function renderImageCheckList() {
    disconnectImageCheckObserver();
    if (!imageCheckState.orphans.length) {
      const text = imageCheckState.images.length
        ? '检查完成，数据库里的图片都仍在使用中。'
        : '数据库里还没有本地图片。';
      imageCheckList.innerHTML = `<div class="image-check-empty"><p>${text}</p></div>`;
      updateImageCheckControls();
      return;
    }

    imageCheckList.innerHTML = imageCheckState.orphans.map(imageCheckItemTemplate).join('');
    setupImageCheckThumbnails();
    updateImageCheckControls();
  }

  async function startImageCheck() {
    const token = imageCheckState.scanToken + 1;
    imageCheckState.scanToken = token;
    imageCheckState.scanning = true;
    imageCheckState.deleting = false;
    imageCheckState.images = [];
    imageCheckState.orphans = [];
    imageCheckState.selected.clear();
    disconnectImageCheckObserver();
    revokeImageCheckThumbUrls();

    imageCheckTotal.textContent = '0';
    imageCheckUsed.textContent = '0';
    imageCheckOrphan.textContent = '0';
    imageCheckFootHint.textContent = '正在扫描图片引用，请稍候…';
    imageCheckList.innerHTML = '<div class="image-check-empty"><span class="image-check-spinner"></span><p>正在读取图片数据库…</p></div>';
    setImageCheckProgress(0, '正在读取文章和图片…');
    updateImageCheckControls();

    try {
      await window.BlogDB.ready();
      const [items, images] = await Promise.all([
        window.BlogDB.list(),
        window.BlogDB.listImageMeta()
      ]);
      if (token !== imageCheckState.scanToken) return;

      const used = new Set();
      items.forEach((article) => {
        Util.localImageIds(article.body).forEach((id) => used.add(id));
      });
      const drafts = collectDraftImageUsage();
      drafts.ids.forEach((id) => used.add(id));

      imageCheckState.images = images;
      imageCheckTotal.textContent = String(images.length);
      const orphans = [];
      const chunkSize = Math.max(1, Math.ceil(images.length / 50));

      if (!images.length) {
        setImageCheckProgress(100, '检查完成：数据库里还没有本地图片');
      }

      for (let index = 0; index < images.length; index += chunkSize) {
        if (token !== imageCheckState.scanToken) return;
        images.slice(index, index + chunkSize).forEach((image) => {
          if (!used.has(image.id)) orphans.push(image);
        });
        const scanned = Math.min(images.length, index + chunkSize);
        imageCheckOrphan.textContent = String(orphans.length);
        setImageCheckProgress(
          8 + (92 * scanned) / images.length,
          `正在检查第 ${scanned} / ${images.length} 张图片…`
        );
        await new Promise((resolve) => setTimeout(resolve, 0));
      }
      if (token !== imageCheckState.scanToken) return;

      orphans.sort((a, b) => (new Date(b.createdAt) - new Date(a.createdAt)) || String(a.name).localeCompare(String(b.name)));
      imageCheckState.orphans = orphans;
      imageCheckState.selected = new Set(orphans.map((image) => image.id));
      imageCheckState.scanning = false;
      imageCheckUsed.textContent = String(images.length - orphans.length);
      imageCheckOrphan.textContent = String(orphans.length);
      setImageCheckProgress(
        100,
        !images.length
          ? '检查完成：数据库里还没有本地图片'
          : (orphans.length ? `检查完成：发现 ${orphans.length} 张未被引用的图片` : '检查完成：所有图片都仍在使用中')
      );
      const orphanBytes = orphans.reduce((total, image) => total + (Number(image.size) || 0), 0);
      imageCheckFootHint.textContent = `已检查 ${items.length} 篇文章、${drafts.count} 份草稿；未引用图片约 ${formatBytes(orphanBytes)}。`;
      renderImageCheckList();
    } catch (error) {
      if (token !== imageCheckState.scanToken) return;
      imageCheckState.scanning = false;
      setImageCheckProgress(0, '图片检查失败');
      imageCheckList.innerHTML = `<div class="image-check-empty"><p>${Util.escapeHtml(error.message || '读取图片失败，请重试')}</p></div>`;
      imageCheckFootHint.textContent = '检查失败，请关闭窗口后重新打开。';
      updateImageCheckControls();
    }
  }

  function openImageCheck() {
    imageCheckModal.hidden = false;
    document.body.style.overflow = 'hidden';
    imageCheckModal.querySelector('.modal-close')?.focus();
    startImageCheck();
  }

  function closeImageCheck() {
    if (imageCheckState.deleting) return;
    imageCheckState.scanToken += 1;
    imageCheckState.scanning = false;
    imageDeleteModal.hidden = true;
    imageCheckState.pendingDeleteIds = [];
    disconnectImageCheckObserver();
    revokeImageCheckThumbUrls();
    imageCheckModal.hidden = true;
    document.body.style.overflow = '';
    imageCheckBtn.focus();
  }

  /* ---------------- 可见范围 ---------------- */
  function visibilityStats(rows = articles) {
    const stats = { public: 0, private: 0, keep: 0, temp: 0, keepRows: [] };
    rows.forEach((item) => {
      if (item.isDraft === true) return;
      const visibility = Util.normalizeVisibility(item.visibility);
      if (visibility === 'public') {
        stats.public += 1;
      } else if (visibility === 'keep_private') {
        stats.keepRows.push(item);
        if (item.temporaryPublic === true) stats.temp += 1;
        else stats.keep += 1;
      } else {
        stats.private += 1;
      }
    });
    stats.keepRows.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    return stats;
  }

  function renderVisibilityModal() {
    if (!visibilityModal) return;
    const stats = visibilityStats();
    const keepTotal = stats.keep + stats.temp;
    visibilityPublicCount.textContent = stats.public;
    visibilityPrivateCount.textContent = stats.private;
    visibilityKeepCount.textContent = stats.keep;
    visibilityTempCount.textContent = stats.temp;
    visibilityHint.textContent = stats.keep
      ? `把 ${stats.keep} 篇“保持私密”文章切换为“暂时公开”。`
      : (stats.temp ? '当前没有待切换的“保持私密”文章。' : '还没有“保持私密”文章；可在编辑器里选择这个范围。');
    visibilityMakePublicBtn.disabled = visibilityBusy || stats.keep === 0;
    visibilityRestoreBtn.disabled = visibilityBusy || stats.temp === 0;
    visibilityMakePublicText.textContent = visibilityBusy
      ? '正在切换…'
      : (stats.keep ? `全部设为暂时公开（${stats.keep} 篇）` : '全部设为暂时公开');
    visibilityRestoreText.textContent = visibilityBusy
      ? '正在切换…'
      : (stats.temp ? `全部恢复为保持私密（${stats.temp} 篇）` : '全部恢复为保持私密');
    visibilityListCount.textContent = `共 ${keepTotal} 篇`;
    const publishedCount = articles.filter((item) => item.isDraft !== true).length;
    visibilityFootHint.textContent = `共 ${publishedCount} 篇已发布文章；草稿不计入可见范围。`;

    if (!keepTotal) {
      visibilityList.innerHTML = '<p class="visibility-empty">还没有“保持私密”文章。编辑文章时选择“保持私密”即可加入这里。</p>';
      return;
    }
    const shown = stats.keepRows.slice(0, 80);
    visibilityList.innerHTML = shown.map((item) => {
      const temporary = item.temporaryPublic === true;
      return `<div class="visibility-item"><span class="visibility-item-title">${Util.escapeHtml(item.title)}</span><span class="visibility-badge ${temporary ? 'is-temporary-public' : 'is-keep-private'}">${temporary ? '暂时公开' : '保持私密'}</span></div>`;
    }).join('') + (stats.keepRows.length > shown.length
      ? `<p class="visibility-empty">还有 ${stats.keepRows.length - shown.length} 篇未显示</p>`
      : '');
  }

  function openVisibilityModal() {
    visibilityModal.hidden = false;
    document.body.style.overflow = 'hidden';
    renderVisibilityModal();
    visibilityModal.querySelector('.modal-close')?.focus();
  }

  function closeVisibilityModal() {
    visibilityModal.hidden = true;
    document.body.style.overflow = '';
    visibilityBtn.focus();
  }

  async function applyKeepPrivateTemporary(active) {
    if (visibilityBusy) return;
    visibilityBusy = true;
    renderVisibilityModal();
    try {
      const changed = await window.BlogDB.setKeepPrivateTemporaryPublic(active);
      await loadArticles();
      toast(changed
        ? `已把 ${changed} 篇文章切换为${active ? '暂时公开' : '保持私密'}`
        : '没有需要切换的文章');
    } catch (error) {
      toast(error.message || '切换失败，请重试');
    } finally {
      visibilityBusy = false;
      if (!visibilityModal.hidden) renderVisibilityModal();
    }
  }

  function openImageDeleteConfirm() {
    if (imageCheckState.scanning || imageCheckState.deleting) return;
    const targets = imageCheckState.orphans.filter((image) => imageCheckState.selected.has(image.id));
    if (!targets.length) {
      toast('请先选择要删除的图片');
      return;
    }
    imageCheckState.pendingDeleteIds = targets.map((image) => image.id);
    const bytes = targets.reduce((total, image) => total + (Number(image.size) || 0), 0);
    imageDeleteSummary.textContent = `${targets.length} 张图片，约 ${formatBytes(bytes)}`;
    confirmImageDeleteBtn.disabled = false;
    confirmImageDeleteBtn.innerHTML = '<svg class="icon"><use href="#i-trash"/></svg>确认删除';
    imageDeleteModal.hidden = false;
    imageDeleteModal.querySelector('.delete-cancel')?.focus();
  }

  function closeImageDeleteConfirm(restoreFocus = true) {
    if (imageCheckState.deleting) return;
    imageDeleteModal.hidden = true;
    imageCheckState.pendingDeleteIds = [];
    if (restoreFocus) imageCheckDeleteBtn.focus();
  }

  async function confirmDeleteUnusedImages() {
    if (imageCheckState.deleting) return;
    const ids = imageCheckState.pendingDeleteIds.slice();
    if (!ids.length) return;

    imageCheckState.deleting = true;
    confirmImageDeleteBtn.disabled = true;
    confirmImageDeleteBtn.textContent = '正在删除…';
    try {
      const deleted = await window.BlogDB.cleanupImages(ids);
      imageCheckState.deleting = false;
      closeImageDeleteConfirm(false);
      toast(deleted ? `已删除 ${deleted} 张未使用的图片` : '没有图片被删除，可能已经不再处于未引用状态');
      if (!imageCheckModal.hidden) await startImageCheck();
    } catch (error) {
      imageCheckState.deleting = false;
      confirmImageDeleteBtn.disabled = false;
      confirmImageDeleteBtn.innerHTML = '<svg class="icon"><use href="#i-trash"/></svg>确认删除';
      toast(error.message || '删除图片失败，请重试');
    }
  }

  /* ---------------- 删除文章 ---------------- */
  function openDelete(id, trigger) {
    const article = articles.find((item) => item.id === id);
    if (!article) {
      toast('文章不存在或已被删除');
      return;
    }

    pendingDeleteId = id;
    deleteTrigger = trigger;
    deleteArticleName.textContent = `《${article.title}》`;
    confirmDeleteBtn.disabled = false;
    confirmDeleteBtn.innerHTML = '<svg class="icon"><use href="#i-trash"/></svg>确认删除';
    deleteModal.hidden = false;
    document.body.style.overflow = 'hidden';
    deleteModal.querySelector('.delete-cancel')?.focus();
  }

  function closeDelete() {
    if (deleting) return;
    deleteModal.hidden = true;
    document.body.style.overflow = '';
    pendingDeleteId = null;
    const trigger = deleteTrigger;
    deleteTrigger = null;
    if (trigger?.isConnected) trigger.focus();
  }

  async function confirmDeleteArticle() {
    if (!pendingDeleteId || deleting) return;

    const id = pendingDeleteId;
    deleting = true;
    confirmDeleteBtn.disabled = true;
    confirmDeleteBtn.textContent = '正在删除…';

    try {
      await window.BlogDB.ready();
      const stored = await window.BlogDB.get(id);
      const usedImages = Util.localImageIds(stored?.body || '');
      await window.BlogDB.remove(id);
      await window.BlogDB.cleanupImages(usedImages).catch(() => 0);
      localStorage.removeItem(`zjian.edit.draft.${id}`);

      articles = articles.filter((item) => item.id !== id);
      renderCategories();
      renderTags();
      render();
      deleting = false;
      closeDelete();
      toast('文章已删除');
    } catch (error) {
      deleting = false;
      confirmDeleteBtn.disabled = false;
      confirmDeleteBtn.innerHTML = '<svg class="icon"><use href="#i-trash"/></svg>确认删除';
      toast(error.message || '删除失败，请重试');
    }
  }

  function openDeleteAll() {
    if (!articles.length) {
      toast('当前没有文章可删除');
      return;
    }

    deleteAllSummary.textContent = `当前共 ${articles.length} 篇文章，本地图片和编辑草稿会一并删除。`;
    confirmDeleteAllBtn.disabled = false;
    confirmDeleteAllBtn.innerHTML = '<svg class="icon"><use href="#i-trash"/></svg>确认全部删除';
    deleteAllModal.hidden = false;
    document.body.style.overflow = 'hidden';
    deleteAllModal.querySelector('.delete-cancel')?.focus();

    window.BlogDB.countImages().then((count) => {
      if (deleteAllModal.hidden) return;
      deleteAllSummary.textContent = `当前共 ${articles.length} 篇文章、${count} 张本地图片，删除后无法恢复。`;
    }).catch(() => {});
  }

  function closeDeleteAll() {
    if (deletingAll) return;
    deleteAllModal.hidden = true;
    document.body.style.overflow = '';
    if (deleteAllBtn.disabled) emptyBtn.focus();
    else deleteAllBtn.focus();
  }

  async function confirmDeleteAllArticles() {
    if (deletingAll) return;

    deletingAll = true;
    confirmDeleteAllBtn.disabled = true;
    confirmDeleteAllBtn.textContent = '正在删除…';

    try {
      await window.BlogDB.ready();
      await window.BlogDB.removeAll();

      const draftKeys = [];
      for (let index = 0; index < localStorage.length; index += 1) {
        const key = localStorage.key(index);
        if (key?.startsWith('zjian.edit.draft.')) draftKeys.push(key);
      }
      draftKeys.forEach((key) => localStorage.removeItem(key));

      articles = [];
      exportState.items = [];
      exportState.selected.clear();
      exportState.imageSizes = new Map();
      state.cat = 'all';
      state.tag = '';
      state.q = '';
      state.page = 1;
      searchInput.value = '';

      renderCategories();
      renderTags();
      render();
      deletingAll = false;
      closeDeleteAll();
      toast('全部文章已删除');
    } catch (error) {
      deletingAll = false;
      confirmDeleteAllBtn.disabled = false;
      confirmDeleteAllBtn.innerHTML = '<svg class="icon"><use href="#i-trash"/></svg>确认全部删除';
      toast(error.message || '删除全部文章失败，请重试');
    }
  }

  const pinning = new Set();

  async function togglePin(button) {
    const id = button.dataset.pinId;
    if (!id || pinning.has(id)) return;
    const item = articles.find((row) => row.id === id);
    if (!item) return;

    const nextPinned = !item.pinnedAt;
    pinning.add(id);
    button.disabled = true;

    try {
      await window.BlogDB.ready();
      const saved = await window.BlogDB.setPinned(id, nextPinned);
      const index = articles.findIndex((row) => row.id === id);
      if (index >= 0) articles[index] = { ...articles[index], ...saved };
      state.page = 1;
      render();
      [...listEl.querySelectorAll('[data-pin-id]')]
        .find((element) => element.dataset.pinId === id)?.focus();
      toast(nextPinned ? '文章已置顶' : '已取消置顶，文章排在非置顶文章首位');
    } catch (error) {
      button.disabled = false;
      toast(error.message || '操作失败，请重试');
    } finally {
      pinning.delete(id);
    }
  }

  /* ---------------- 事件 ---------------- */
  listEl.addEventListener('click', (event) => {
    if (event.target.closest('a')) return;
    const pinButton = event.target.closest('[data-pin-id]');
    if (pinButton) {
      event.preventDefault();
      togglePin(pinButton);
      return;
    }
    const deleteButton = event.target.closest('[data-delete-id]');
    if (deleteButton) {
      event.preventDefault();
      openDelete(deleteButton.dataset.deleteId, deleteButton);
      return;
    }

    // 点击行内空白区域（分类、日期等）时，也把文章放到新标签页打开。
    const row = event.target.closest('.row');
    if (!row || event.target.closest('button') || window.getSelection()?.toString()) return;
    const articleLink = row.querySelector('.row-main');
    if (articleLink) window.open(articleLink.href, '_blank', 'noopener');
  });

  categoryFilterBtn.addEventListener('click', () => {
    if (categoryMenu.hidden) openCategoryMenu();
    else closeCategoryMenu();
  });
  categoryMenu.addEventListener('click', (event) => {
    if (event.target.closest('[data-category-edit]')) {
      closeCategoryMenu();
      openCategoryModal();
      return;
    }
    const item = event.target.closest('[data-cat]');
    if (item) selectCategory(item.dataset.cat);
  });
  document.addEventListener('click', (event) => {
    if (!categoryFilter.contains(event.target)) closeCategoryMenu();
  });
  categoryMenu.addEventListener('keydown', (event) => {
    const items = [...categoryMenu.querySelectorAll('button')];
    const index = items.indexOf(document.activeElement);
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      items[(index + step + items.length) % items.length]?.focus();
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      items[event.key === 'Home' ? 0 : items.length - 1]?.focus();
    }
  });
  tagFilterBtn.addEventListener('click', () => {
    if (tagMenu.hidden) {
      closeCategoryMenu();
      openTagMenu();
    } else closeTagMenu();
  });
  tagMenu.addEventListener('click', (event) => {
    if (event.target.closest('[data-tag-edit]')) {
      closeTagMenu();
      openTagModal();
      return;
    }
    const item = event.target.closest('[data-tag]');
    if (item) selectTag(item.dataset.tag || '');
  });
  tagMenu.addEventListener('keydown', (event) => {
    const items = [...tagMenu.querySelectorAll('button')];
    const index = items.indexOf(document.activeElement);
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      items[(index + step + items.length) % items.length]?.focus();
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      items[event.key === 'Home' ? 0 : items.length - 1]?.focus();
    }
  });
  document.addEventListener('click', (event) => {
    if (!tagFilter.contains(event.target)) closeTagMenu();
  });
  tagForm.addEventListener('submit', (event) => {
    event.preventDefault();
    try {
      Util.addTag(tagInput.value);
      tagInput.value = '';
      updateTagAddState();
      showTagError();
      renderTagManager();
      syncTagViews();
      toast('标签已添加');
      tagInput.focus();
    } catch (error) {
      showTagError(error.message);
      tagInput.focus();
    }
  });
  tagInput.addEventListener('input', () => {
    showTagError();
    updateTagAddState();
  });
  tagList.addEventListener('click', (event) => {
    const button = event.target.closest('[data-delete-tag]');
    if (!button) return;
    try {
      const wasSelected = state.tag === button.dataset.deleteTag;
      Util.deleteTag(button.dataset.deleteTag);
      if (wasSelected) state.tag = '';
      showTagError();
      renderTagManager();
      syncTagViews();
      toast('标签已删除');
    } catch (error) {
      showTagError(error.message);
    }
  });
  tagModal.querySelectorAll('[data-close-tag]').forEach((element) => {
    element.addEventListener('click', closeTagModal);
  });
  updateTagAddState();
  categoryForm.addEventListener('submit', (event) => {
    event.preventDefault();
    try {
      const category = Util.addCategory(categoryInput.value);
      categoryInput.value = '';
      updateCategoryAddState();
      showCategoryError();
      syncCategoryViews();
      toast(`已添加分类「${category.label}」`);
      categoryInput.focus();
    } catch (error) {
      showCategoryError(error.message);
      categoryInput.focus();
    }
  });
  categoryInput.addEventListener('input', () => {
    showCategoryError();
    updateCategoryAddState();
  });
  categoryList.addEventListener('click', (event) => {
    const renameButton = event.target.closest('[data-rename-category]');
    if (renameButton) {
      startCategoryRename(renameButton.dataset.renameCategory);
      return;
    }
    const button = event.target.closest('[data-delete-category]');
    if (!button) return;
    const category = Util.getCategories().find((item) => item.id === button.dataset.deleteCategory);
    if (!category) return;
    try {
      Util.deleteCategory(category.id);
      syncCategoryViews();
      toast(`已删除分类「${category.label}」`);
    } catch (error) {
      showCategoryError(error.message);
    }
  });
  categoryModal.querySelectorAll('[data-close-category]').forEach((element) => {
    element.addEventListener('click', closeCategoryModal);
  });
  updateCategoryAddState();

  sortFilterBtn.addEventListener('click', () => {
    if (sortMenu.hidden) openSortMenu();
    else closeSortMenu();
  });
  sortMenu.addEventListener('click', (event) => {
    const item = event.target.closest('[data-sort]');
    if (item) selectSort(item.dataset.sort);
  });
  sortMenu.addEventListener('keydown', (event) => {
    const items = [...sortMenu.querySelectorAll('button')];
    const index = items.indexOf(document.activeElement);
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      items[(index + step + items.length) % items.length]?.focus();
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      items[event.key === 'Home' ? 0 : items.length - 1]?.focus();
    }
  });
  document.addEventListener('click', (event) => {
    if (!sortFilter.contains(event.target)) closeSortMenu();
  });

  searchInput.addEventListener('input', () => {
    state.q = searchInput.value;
    state.page = 1;
    render();
  });

  pagerEl.addEventListener('click', (event) => {
    const pageBtn = event.target.closest('button[data-page]');
    const nextBtn = event.target.closest('button[data-next]');

    if (pageBtn) {
      state.page = Number(pageBtn.dataset.page);
    } else if (nextBtn && !nextBtn.disabled) {
      state.page += 1;
    } else {
      return;
    }

    render();
    document.querySelector('.panel').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  emptyBtn.addEventListener('click', () => {
    const mode = emptyBtn.dataset.mode;
    if (mode === 'blank') {
      window.open('edit.html', '_blank', 'noopener');
      return;
    }
    if (mode === 'error') {
      window.location.reload();
      return;
    }

    state.cat = 'all';
    state.tag = '';
    state.q = '';
    state.page = 1;
    searchInput.value = '';
    renderCategories();
    renderTags();
    render();
    searchInput.focus();
  });

  backupBtn.addEventListener('click', openBackup);
  deleteAllBtn.addEventListener('click', openDeleteAll);
  visibilityBtn.addEventListener('click', openVisibilityModal);
  imageCheckBtn.addEventListener('click', openImageCheck);
  exportBackupBtn.addEventListener('click', downloadBackup);
  exportSearch.addEventListener('input', () => {
    exportState.q = exportSearch.value;
    exportState.limit = 80;
    renderExportList();
  });
  exportSelectAll.addEventListener('click', () => {
    const visible = exportVisibleItems();
    const allSelected = visible.length && visible.every((item) => exportState.selected.has(item.id));
    visible.forEach((item) => {
      if (allSelected) exportState.selected.delete(item.id);
      else exportState.selected.add(item.id);
    });
    renderExportList();
  });
  exportClear.addEventListener('click', () => {
    exportState.selected.clear();
    renderExportList();
  });
  exportList.addEventListener('change', (event) => {
    const input = event.target.closest('input[data-export-id]');
    if (!input) return;
    if (input.checked) exportState.selected.add(input.dataset.exportId);
    else exportState.selected.delete(input.dataset.exportId);
    input.closest('.export-item')?.classList.toggle('is-selected', input.checked);
    const visible = exportVisibleItems();
    const selectedVisible = visible.filter((item) => exportState.selected.has(item.id)).length;
    exportSelectAll.textContent = selectedVisible === visible.length ? '取消全选' : '全选';
    exportClear.disabled = !exportState.selected.size;
    updateExportFooter();
  });
  exportList.addEventListener('click', (event) => {
    if (!event.target.closest('[data-export-more]')) return;
    exportState.limit += 80;
    renderExportList();
  });
  importFile.addEventListener('change', () => importBackupFiles(importFile.files));
  backupModal.querySelectorAll('[data-close-backup]').forEach((element) => {
    element.addEventListener('click', closeBackup);
  });
  deleteModal.querySelectorAll('[data-close-delete]').forEach((element) => {
    element.addEventListener('click', closeDelete);
  });
  confirmDeleteBtn.addEventListener('click', confirmDeleteArticle);
  deleteAllModal.querySelectorAll('[data-close-delete-all]').forEach((element) => {
    element.addEventListener('click', closeDeleteAll);
  });
  confirmDeleteAllBtn.addEventListener('click', confirmDeleteAllArticles);
  imageCheckSelectAll.addEventListener('click', () => {
    const selectAll = imageCheckState.selected.size !== imageCheckState.orphans.length;
    imageCheckState.selected.clear();
    if (selectAll) imageCheckState.orphans.forEach((image) => imageCheckState.selected.add(image.id));
    imageCheckList.querySelectorAll('input[data-check-image-id]').forEach((input) => {
      const checked = imageCheckState.selected.has(input.dataset.checkImageId);
      input.checked = checked;
      input.closest('.image-check-item')?.classList.toggle('is-selected', checked);
    });
    updateImageCheckControls();
  });
  imageCheckDeleteBtn.addEventListener('click', openImageDeleteConfirm);
  imageCheckList.addEventListener('change', (event) => {
    const input = event.target.closest('input[data-check-image-id]');
    if (!input) return;
    if (input.checked) imageCheckState.selected.add(input.dataset.checkImageId);
    else imageCheckState.selected.delete(input.dataset.checkImageId);
    input.closest('.image-check-item')?.classList.toggle('is-selected', input.checked);
    updateImageCheckControls();
  });
  imageCheckModal.querySelectorAll('[data-close-image-check]').forEach((element) => {
    element.addEventListener('click', closeImageCheck);
  });
  visibilityModal.querySelectorAll('[data-close-visibility]').forEach((element) => {
    element.addEventListener('click', closeVisibilityModal);
  });
  visibilityMakePublicBtn.addEventListener('click', () => applyKeepPrivateTemporary(true));
  visibilityRestoreBtn.addEventListener('click', () => applyKeepPrivateTemporary(false));
  imageDeleteModal.querySelectorAll('[data-close-image-delete]').forEach((element) => {
    element.addEventListener('click', () => closeImageDeleteConfirm());
  });
  confirmImageDeleteBtn.addEventListener('click', confirmDeleteUnusedImages);
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (!categoryMenu.hidden) {
      closeCategoryMenu();
      categoryFilterBtn.focus();
    } else if (!tagMenu.hidden) {
      closeTagMenu();
      tagFilterBtn.focus();
    } else if (!sortMenu.hidden) {
      closeSortMenu();
      sortFilterBtn.focus();
    } else if (!tagModal.hidden) closeTagModal();
    else if (!categoryModal.hidden) closeCategoryModal();
    else if (!imageDeleteModal.hidden) closeImageDeleteConfirm();
    else if (!imageCheckModal.hidden) closeImageCheck();
    else if (!visibilityModal.hidden) closeVisibilityModal();
    else if (!deleteAllModal.hidden) closeDeleteAll();
    else if (!deleteModal.hidden) closeDelete();
    else if (!backupModal.hidden) closeBackup();
  });
  window.addEventListener('storage', detectCategoryChange);
  window.addEventListener('storage', (event) => {
    if (event.key === 'zjian.tags' && event.newValue !== event.oldValue) loadTagsFromStorage();
  });
  window.addEventListener('focus', loadCategoriesFromStorage);
  window.addEventListener('focus', loadTagsFromStorage);
  window.addEventListener('focus', refreshArticlesOnReturn);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) refreshArticlesOnReturn();
  });
  window.addEventListener('pageshow', loadCategoriesFromStorage);
  window.addEventListener('pageshow', loadTagsFromStorage);

  /* ---------------- 初始化 ---------------- */
  const params = new URLSearchParams(window.location.search);
  if (params.get('deleted') === '1') toast('文章已删除');
  if (params.get('saved') === '1') toast('文章已保存');

  renderSort();
  renderCategories();
  renderTags();
  loadArticles();
})();
