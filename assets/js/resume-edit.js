/* ============================================================
   resume-edit.html 简历编辑页
   - 左侧表单编辑 draft，右侧 A4 实时预览
   - 保存后写入 localStorage（ResumeStore），展示页读取同一份数据
   ============================================================ */
(() => {
  'use strict';

  const Store = window.ResumeStore;
  const Render = window.ResumeRender;
  const Paginate = window.ResumePaginate;
  if (!Store || !Render || !Paginate) return;

  const $ = (selector, root) => (root || document).querySelector(selector);
  const panel = $('#editPanel');
  const basicSection = $('#basicSection');
  const eduSection = $('#eduSection');
  const skillsSection = $('#skillsSection');
  const worksSection = $('#worksSection');
  const previewPaper = $('#previewPaper');
  const previewFit = $('#previewFit');
  const viewport = $('#previewViewport');
  const previewHint = $('#previewHint');
  const previewZoom = $('#previewZoom');
  const saveStatus = $('#saveStatus');
  const saveStatusText = $('#saveStatusText');
  const saveBtn = $('#saveBtn');
  const saveBtnBottom = $('#saveBtnBottom');
  const saveViewBtn = $('#saveViewBtn');
  const resetBtn = $('#resetBtn');
  const exportBtn = $('#exportBtn');
  const importInput = $('#importInput');
  const imagePicker = $('#imagePicker');
  const toastEl = $('#editToast');
  const confirmModal = $('#confirmModal');
  const confirmTitle = $('#confirmTitle');
  const confirmText = $('#confirmText');
  const confirmOk = $('#confirmOk');
  const confirmCancel = $('#confirmCancel');

  let draft = Store.load();
  let baseline = clone(draft);
  let openWorks = new Set([0]);
  let pendingImagePath = '';
  let photoDropDepth = 0;
  let toastTimer = 0;
  let previewFrame = 0;
  let previewBusy = false;
  let previewPending = false;
  let confirmResolve = null;

  /* ---------- 基础工具 ---------- */
  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getPath(obj, path) {
    const parts = String(path).split('.');
    let cur = obj;
    for (let i = 0; i < parts.length; i++) {
      if (cur == null) return undefined;
      cur = cur[parts[i]];
    }
    return cur;
  }

  function setPath(obj, path, value) {
    const parts = String(path).split('.');
    let cur = obj;
    for (let i = 0; i < parts.length - 1; i++) {
      cur = cur[parts[i]];
      if (cur == null) return;
    }
    cur[parts[parts.length - 1]] = value;
  }

  function showToast(message, tone) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.toggle('is-error', tone === 'error');
    toastEl.hidden = false;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => { toastEl.hidden = true; }, 2800);
  }

  /* ---------- 确认弹窗 ---------- */
  function confirmDialog(options) {
    return new Promise((resolve) => {
      confirmResolve = resolve;
      confirmTitle.textContent = options.title || '确认操作';
      confirmText.textContent = options.text || '';
      confirmOk.textContent = options.okText || '确认';
      confirmOk.classList.toggle('is-danger', options.danger !== false);
      confirmModal.hidden = false;
      window.setTimeout(() => confirmOk.focus(), 30);
    });
  }

  function closeConfirm(result) {
    if (confirmModal.hidden) return;
    confirmModal.hidden = true;
    const resolve = confirmResolve;
    confirmResolve = null;
    if (resolve) resolve(result);
  }

  confirmOk.addEventListener('click', () => closeConfirm(true));
  confirmCancel.addEventListener('click', () => closeConfirm(false));
  confirmModal.addEventListener('click', (event) => {
    if (event.target && event.target.dataset && event.target.dataset.confirm === 'cancel') closeConfirm(false);
  });

  /* ---------- 模板片段 ---------- */
  function secHead(num, title, desc, extra) {
    return (
      '<header class="sec-head">' +
        '<span class="sec-num">' + num + '</span>' +
        '<div class="sec-copy"><h2>' + title + '</h2><p>' + desc + '</p></div>' +
        (extra ? '<div class="sec-extra">' + extra + '</div>' : '') +
      '</header>'
    );
  }

  function fieldHtml(label, bind, value, placeholder) {
    return (
      '<label class="field"><span class="field-label">' + label + '</span>' +
        '<input type="text" data-bind="' + bind + '" value="' + esc(value) + '" placeholder="' + esc(placeholder || '') + '" autocomplete="off" spellcheck="false">' +
      '</label>'
    );
  }

  function thumbHtml(src, sizeClass, emptyText) {
    const safe = Render.safeImage(src);
    return (
      '<div class="thumb ' + sizeClass + '">' +
        (safe
          ? '<img src="' + esc(safe) + '" alt="">'
          : '<span class="thumb-empty">' + esc(emptyText || '无图') + '</span>') +
      '</div>'
    );
  }

  /* ---------- 基本信息 ---------- */
  function photoField() {
    const safe = Render.safeImage(draft.basics.photo);
    const uploadIcon =
      '<svg viewBox="0 0 24 24" aria-hidden="true">' +
        '<path d="M12 16V5"/><path d="m7.6 9.4 4.4-4.4 4.4 4.4"/>' +
        '<path d="M5 15.5v2.2A1.3 1.3 0 0 0 6.3 19h11.4a1.3 1.3 0 0 0 1.3-1.3v-2.2"/>' +
      '</svg>';
    return (
      '<div class="photo-edit">' +
        '<span class="field-label">个人照片<em>显示在简历顶部信息栏最右侧，可点击上传或拖拽图片</em></span>' +
        '<div class="photo-edit-row">' +
          '<button class="photo-drop' + (safe ? ' has-image' : '') + '" type="button" data-action="pick-image" data-path="basics.photo" aria-label="' + (safe ? '更换个人照片' : '上传个人照片') + '" title="' + (safe ? '点击更换照片' : '点击上传照片') + '">' +
            (safe
              ? '<img class="photo-preview" src="' + esc(safe) + '" alt="个人照片预览">' +
                '<span class="photo-drop-mask">点击更换</span>'
              : '<span class="photo-drop-icon" aria-hidden="true">' + uploadIcon + '</span>' +
                '<span class="photo-drop-hint">点击上传照片</span>' +
                '<span class="photo-drop-sub">或直接拖拽</span>') +
          '</button>' +
          '<div class="photo-edit-side">' +
            '<div class="photo-edit-actions">' +
              '<button class="mini-btn" type="button" data-action="pick-image" data-path="basics.photo">' + (safe ? '更换照片' : '选择图片') + '</button>' +
              (safe ? '<button class="mini-btn" type="button" data-action="clear-image" data-path="basics.photo">移除照片</button>' : '') +
            '</div>' +
            '<small class="photo-edit-note">支持 JPG / PNG / WebP，建议使用竖版证件照；照片会自动裁切为顶部右侧相框的比例。</small>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function renderBasic() {
    photoDropDepth = 0;
    const b = draft.basics;
    basicSection.innerHTML =
      '<section class="form-card">' +
        secHead('01', '基本信息', '显示在简历顶部的蓝色名片、联系方式与求职意向。') +
        '<div class="field-grid two">' +
          fieldHtml('姓名', 'basics.name', b.name, '如：冯汉栩') +
          fieldHtml('求职意向', 'basics.intent', b.intent, '如：iOS开发工程师') +
          fieldHtml('经验标签', 'basics.experience', b.experience, '如：10年开发经验') +
          fieldHtml('所在城市', 'basics.location', b.location, '如：广东佛山') +
          fieldHtml('手机号', 'basics.phone', b.phone, '如：159 899 54385') +
          fieldHtml('邮箱', 'basics.email', b.email, '如：name@example.com') +
        '</div>' +
        photoField() +
      '</section>';
  }

  /* ---------- 教育背景 ---------- */
  function renderEdu() {
    const items = draft.education || [];
    const cards = items.map((item, index) => (
      '<div class="entry-card">' +
        '<div class="entry-top">' +
          '<span class="entry-tag">教育经历 ' + (index + 1) + '</span>' +
          '<button class="mini-icon" type="button" data-action="del-edu" data-index="' + index + '" title="删除这条教育经历" aria-label="删除第 ' + (index + 1) + ' 条教育经历">×</button>' +
        '</div>' +
        '<div class="field-grid three">' +
          '<label class="field"><span class="field-label">时间</span><input type="text" data-bind="education.' + index + '.date" value="' + esc(item.date) + '" placeholder="2011.9-2014.6" autocomplete="off" spellcheck="false"></label>' +
          '<label class="field"><span class="field-label">学校</span><input type="text" data-bind="education.' + index + '.school" value="' + esc(item.school) + '" placeholder="学校名称" autocomplete="off" spellcheck="false"></label>' +
          '<label class="field"><span class="field-label">专业</span><input type="text" data-bind="education.' + index + '.major" value="' + esc(item.major) + '" placeholder="专业名称" autocomplete="off" spellcheck="false"></label>' +
        '</div>' +
      '</div>'
    )).join('');

    eduSection.innerHTML =
      '<section class="form-card">' +
        secHead('02', '教育背景', '对应简历中的“教育背景”一栏。',
          '<span class="count-pill">' + items.length + ' 条</span>' +
          '<button class="add-ghost" type="button" data-action="add-edu">+ 添加</button>') +
        (cards || '<div class="empty-hint">暂无教育经历，点击右上角“添加”。</div>') +
      '</section>';
  }

  /* ---------- 技术技能 ---------- */
  function renderSkills() {
    const skills = draft.skills;
    const badges = skills.badges.map((badge, index) => (
      '<div class="badge-edit-row">' +
        thumbHtml(badge.image, 'badge-thumb', '无图') +
        '<input type="text" data-bind="skills.badges.' + index + '.label" value="' + esc(badge.label) + '" placeholder="标签文字，如：代码规范" autocomplete="off" spellcheck="false">' +
        '<button class="mini-btn" type="button" data-action="pick-image" data-path="skills.badges.' + index + '.image">' + (badge.image ? '换图' : '选图') + '</button>' +
        (badge.image ? '<button class="mini-btn" type="button" data-action="clear-image" data-path="skills.badges.' + index + '.image">移除</button>' : '') +
        '<button class="mini-icon" type="button" data-action="del-badge" data-index="' + index + '" title="删除标签" aria-label="删除标签">×</button>' +
      '</div>'
    )).join('');

    skillsSection.innerHTML =
      '<section class="form-card">' +
        secHead('03', '技术技能', '左栏二维码标签与右侧技能条目，对应 Word 中“技术技能”整块内容。',
          '<span class="count-pill">' + skills.lines.length + ' 条</span>') +
        '<div class="sub-label"><span>二维码 / 文字标签<em>显示在技术技能左栏</em></span>' +
          '<button class="add-inline" type="button" data-action="add-badge">+ 添加标签</button></div>' +
        '<div class="badge-edit-list">' + (badges || '<div class="empty-hint">还没有标签，点击“添加标签”。</div>') + '</div>' +
        '<div class="skills-divider"></div>' +
        '<label class="field"><span class="field-label">技能条目<em>每行一条，按 Word 段落顺序显示</em></span>' +
          '<textarea data-bind="skills.lines" data-kind="lines" rows="14" spellcheck="false" placeholder="每行一条技能描述…">' + esc(skills.lines.join('\n')) + '</textarea>' +
        '</label>' +
      '</section>';
  }

  /* ---------- 工作经验 ---------- */
  function workSummary(work) {
    const paragraphs = (work.paragraphs || []).filter((line) => String(line).trim()).length;
    const projects = (work.projects || []).filter((project) => project.name || project.icon).length;
    return [work.date || '时间未填', paragraphs + ' 段正文', projects + ' 个项目'].join(' · ');
  }

  function projectRow(workIndex, project, projectIndex) {
    return (
      '<div class="project-edit-row">' +
        thumbHtml(project.icon, 'xs', '无图') +
        '<input type="text" data-bind="works.' + workIndex + '.projects.' + projectIndex + '.name" value="' + esc(project.name) + '" placeholder="项目名称" autocomplete="off" spellcheck="false">' +
        '<button class="mini-btn" type="button" data-action="pick-image" data-path="works.' + workIndex + '.projects.' + projectIndex + '.icon">' + (project.icon ? '换图' : '选图') + '</button>' +
        '<button class="mini-icon" type="button" data-action="del-project" data-work="' + workIndex + '" data-index="' + projectIndex + '" title="删除项目" aria-label="删除项目">×</button>' +
      '</div>'
    );
  }

  function mediaField(label, hint, path, src, emptyText) {
    const hasImage = !!Render.safeImage(src);
    return (
      '<div class="media-field">' +
        '<span class="field-label">' + label + '<em>' + hint + '</em></span>' +
        '<div class="media-box">' +
          thumbHtml(src, 'lg', emptyText) +
          '<div class="media-btns">' +
            '<button class="mini-btn" type="button" data-action="pick-image" data-path="' + path + '">' + (hasImage ? '更换图片' : '上传图片') + '</button>' +
            (hasImage ? '<button class="mini-btn" type="button" data-action="clear-image" data-path="' + path + '">移除图片</button>' : '') +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function renderWorks() {
    const works = draft.works || [];
    const allOpen = works.length > 0 && works.every((item, index) => openWorks.has(index));

    const cards = works.map((work, index) => {
      const open = openWorks.has(index);
      const projects = work.projects || [];
      const paragraphs = work.paragraphs || [];
      const projectRows = projects.length
        ? projects.map((project, projectIndex) => projectRow(index, project, projectIndex)).join('')
        : '<div class="project-empty">还没有项目，点击“添加项目”。</div>';

      return (
        '<article class="work-card' + (open ? ' is-open' : '') + '" data-work="' + index + '">' +
          '<div class="work-card-head">' +
            '<button class="work-toggle" type="button" data-action="toggle-work" data-index="' + index + '" aria-expanded="' + (open ? 'true' : 'false') + '">' +
              '<span class="chev" aria-hidden="true">›</span>' +
              '<span class="work-head-main">' +
                '<strong>' + (esc(work.company) || '未填写公司') + '</strong>' +
                '<small data-work-summary="' + index + '">' + esc(workSummary(work)) + '</small>' +
              '</span>' +
            '</button>' +
            '<div class="work-head-actions">' +
              '<button class="mini-icon" type="button" data-action="move-work" data-index="' + index + '" data-dir="-1" title="上移"' + (index === 0 ? ' disabled' : '') + ' aria-label="上移">↑</button>' +
              '<button class="mini-icon" type="button" data-action="move-work" data-index="' + index + '" data-dir="1" title="下移"' + (index === works.length - 1 ? ' disabled' : '') + ' aria-label="下移">↓</button>' +
              '<button class="mini-icon" type="button" data-action="del-work" data-index="' + index + '" title="删除这段工作经历" aria-label="删除工作经历">×</button>' +
            '</div>' +
          '</div>' +
          '<div class="work-card-body"' + (open ? '' : ' hidden') + '>' +
            '<div class="field-grid two">' +
              '<label class="field"><span class="field-label">时间</span><input type="text" data-bind="works.' + index + '.date" value="' + esc(work.date) + '" placeholder="2022.6-2024.3" autocomplete="off" spellcheck="false"></label>' +
              '<label class="field"><span class="field-label">公司</span><input type="text" data-bind="works.' + index + '.company" value="' + esc(work.company) + '" placeholder="公司名称" autocomplete="off" spellcheck="false"></label>' +
            '</div>' +
            '<div class="media-edit-grid">' +
              mediaField('左侧主图标', '显示在时间下方', 'works.' + index + '.logo', work.logo, '暂无') +
              mediaField('左侧配图 1', '可选，竖排显示在主图标下方', 'works.' + index + '.photo', work.photo, '可选') +
              mediaField('左侧配图 2', '可选，竖排显示在配图 1 下方', 'works.' + index + '.photo2', work.photo2, '可选') +
              mediaField('左侧配图 3', '可选，竖排显示在配图 2 下方', 'works.' + index + '.photo3', work.photo3, '可选') +
            '</div>' +
            '<div class="sub-block">' +
              '<div class="sub-head"><span>经历项目<em>名称后括号内容会自动标红</em></span>' +
                '<button class="add-ghost" type="button" data-action="add-project" data-work="' + index + '">+ 添加项目</button></div>' +
              '<div class="project-edit-list">' + projectRows + '</div>' +
            '</div>' +
            '<label class="field"><span class="field-label">正文内容<em>每行一段；“工作描述：”“项目内容：”里的括号文字自动标红</em></span>' +
              '<textarea data-bind="works.' + index + '.paragraphs" data-kind="lines" rows="' + Math.min(18, Math.max(6, paragraphs.length + 1)) + '" spellcheck="false" placeholder="每行一段正文…">' + esc(paragraphs.join('\n')) + '</textarea>' +
            '</label>' +
          '</div>' +
        '</article>'
      );
    }).join('');

    worksSection.innerHTML =
      '<section class="form-card">' +
        secHead('04', '工作经验', '按 Word 顺序排列，每段包含时间、公司、左侧图标、经历项目与正文。',
          '<span class="count-pill">' + works.length + ' 段</span>' +
          '<button class="add-ghost subtle" type="button" data-action="toggle-all-works">' + (allOpen ? '全部收起' : '全部展开') + '</button>' +
          '<button class="add-ghost" type="button" data-action="add-work">+ 添加</button>') +
        (cards || '<div class="empty-hint">暂无工作经历，点击右上角“添加”。</div>') +
      '</section>';
  }

  /* ---------- 输入框自动高度 ---------- */
  function autoGrow(el) {
    if (!el || el.tagName !== 'TEXTAREA' || !el.offsetParent) return;
    el.style.height = 'auto';
    const next = Math.min(Math.max(el.scrollHeight + 2, 72), 880);
    el.style.height = next + 'px';
  }

  function autoGrowAll() {
    panel.querySelectorAll('textarea').forEach(autoGrow);
  }

  /* ---------- 预览、状态（与展示页相同的 A4 分页卡片） ---------- */
  function renderPreviewFallback() {
    if (!previewPaper) return;
    previewPaper.innerHTML =
      '<section class="resume-page">' +
        '<div class="resume-paper resume-page-paper">' + Render.buildHtml(draft) + '</div>' +
      '</section>';
  }

  function updatePreviewMeta(total) {
    if (previewHint) previewHint.textContent = 'A4 纸张 · 与展示页排版一致 · 共 ' + total + ' 页';
    if (previewPaper) previewPaper.dataset.pages = String(total);
  }

  function updatePreview() {
    previewPending = true;
    if (previewBusy) return;
    runPreview();
  }

  async function runPreview() {
    if (!previewPaper) return;
    previewBusy = true;
    while (previewPending) {
      previewPending = false;
      const scrollTop = viewport ? viewport.scrollTop : 0;
      const scrollLeft = viewport ? viewport.scrollLeft : 0;
      try {
        const total = await Paginate.render(previewPaper, draft);
        updatePreviewMeta(total);
      } catch (error) {
        if (window.console && console.error) console.error('简历预览分页失败，已降级为单页：', error);
        renderPreviewFallback();
      }
      if (viewport) {
        viewport.scrollTop = scrollTop;
        viewport.scrollLeft = scrollLeft;
      }
    }
    previewBusy = false;
    fitPreview();
  }

  function schedulePreview() {
    if (previewFrame) return;
    previewFrame = window.requestAnimationFrame(() => {
      previewFrame = 0;
      updatePreview();
    });
  }

  function fitPreview() {
    if (!viewport || !previewFit) return;
    const styles = window.getComputedStyle(viewport);
    const padding = (parseFloat(styles.paddingLeft) || 0) + (parseFloat(styles.paddingRight) || 0);
    const available = viewport.clientWidth - padding - 4;
    const scale = Math.max(0.25, Math.min(1, available / 794));
    const rounded = Math.round(scale * 100) / 100;
    previewFit.style.zoom = rounded < 1 ? String(rounded) : '';
    if (previewZoom) previewZoom.textContent = Math.round(rounded * 100) + '%';
  }

  function isDirty() {
    return JSON.stringify(Store.normalizeResume(draft)) !== JSON.stringify(baseline);
  }

  function syncStatus() {
    const dirty = isDirty();
    const hasSaved = Store.hasSaved();
    saveStatus.classList.remove('is-error');
    saveStatus.classList.toggle('is-dirty', dirty);
    saveStatus.classList.toggle('is-default', !dirty && !hasSaved);
    saveBtn.disabled = !dirty;
    saveBtnBottom.disabled = !dirty;
    if (dirty) {
      saveStatusText.textContent = '有未保存的修改';
    } else if (hasSaved) {
      const time = Store.formatUpdatedAt(Store.updatedAt());
      saveStatusText.textContent = time ? '已保存 · ' + time : '已保存';
    } else {
      saveStatusText.textContent = '当前为默认简历';
    }
  }

  function updateWorkSummary(index) {
    const card = worksSection.querySelector('.work-card[data-work="' + index + '"]');
    const work = draft.works[index];
    if (!card || !work) return;
    const title = card.querySelector('.work-head-main strong');
    if (title) title.textContent = work.company || '未填写公司';
    const summary = card.querySelector('[data-work-summary]');
    if (summary) summary.textContent = workSummary(work);
  }

  function updateToggleAllLabel() {
    const button = worksSection.querySelector('[data-action="toggle-all-works"]');
    if (!button) return;
    const works = draft.works || [];
    const allOpen = works.length > 0 && works.every((item, index) => openWorks.has(index));
    button.textContent = allOpen ? '全部收起' : '全部展开';
  }

  function renderAll() {
    renderBasic();
    renderEdu();
    renderSkills();
    renderWorks();
    autoGrowAll();
    updatePreview();
  }

  /* ---------- 保存 / 重置 / 导入导出 ---------- */
  function save() {
    const normalized = Store.normalizeResume(draft);
    if (JSON.stringify(normalized) === JSON.stringify(baseline)) {
      showToast('当前内容已是最新');
      return true;
    }
    try {
      const stored = Store.save(draft);
      draft = clone(stored);
      baseline = clone(stored);
      syncStatus();
      showToast('简历已保存，展示页已同步更新');
      return true;
    } catch (error) {
      saveStatus.classList.remove('is-dirty', 'is-default');
      saveStatus.classList.add('is-error');
      saveStatusText.textContent = '保存失败';
      showToast(error && error.message ? error.message : '保存失败，请稍后重试', 'error');
      return false;
    }
  }

  async function resetResume() {
    const ok = await confirmDialog({
      title: '恢复默认简历？',
      text: '将丢弃当前所有修改以及本机已保存的简历，恢复为 Word 简历的初始内容。此操作不可撤销。',
      okText: '恢复默认'
    });
    if (!ok) return;
    draft = Store.reset();
    baseline = clone(draft);
    openWorks = new Set([0]);
    renderAll();
    syncStatus();
    fitPreview();
    showToast('已恢复为默认简历');
  }

  function exportJson() {
    const data = Store.normalizeResume(draft);
    const payload = { version: 2, exportedAt: new Date().toISOString(), data: data };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = (data.basics.name || '个人') + '-简历备份.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('已导出 JSON 备份');
  }

  importInput.addEventListener('change', async () => {
    const file = importInput.files && importInput.files[0];
    importInput.value = '';
    if (!file) return;
    try {
      const rawText = await file.text();
      const parsed = JSON.parse(rawText);
      const source = parsed && typeof parsed === 'object' && parsed.data ? parsed.data : parsed;
      if (!source || typeof source !== 'object') throw new Error('invalid');
      const normalized = Store.normalizeResume(source);
      const usable = normalized.basics.name || normalized.education.length || normalized.skills.lines.length ||
        normalized.skills.badges.length || normalized.works.length;
      if (!usable) throw new Error('empty');
      draft = normalized;
      openWorks = new Set([0]);
      renderAll();
      syncStatus();
      fitPreview();
      showToast('已导入备份，点击“保存修改”后生效');
    } catch (error) {
      showToast('导入失败：请选择本页导出的 JSON 备份文件', 'error');
    }
  });

  /* ---------- 图片选择、拖拽与压缩 ---------- */
  function pickImage(path) {
    pendingImagePath = path || '';
    if (!pendingImagePath) return;
    imagePicker.value = '';
    imagePicker.click();
  }

  function maxSizeForPath(path) {
    if (path === 'basics.photo') return 800;
    /* 左侧栏的 3 张配图：works.N.photo / photo2 / photo3 */
    if (/photo\d*$/.test(path)) return 1200;
    if (/projects\.\d+\.icon$/.test(path)) return 320;
    if (/logo$/.test(path)) return 640;
    return 480;
  }

  function afterImageChange(path) {
    if (path === 'basics.photo') renderBasic();
    else if (path.indexOf('works.') === 0) renderWorks();
    else renderSkills();
    autoGrowAll();
    updatePreview();
    syncStatus();
  }

  async function applyImageFile(file, path) {
    if (!path) return;
    if (!file || !/^image\//.test(file.type || '')) {
      showToast('请选择图片文件（JPG / PNG / WebP / GIF）', 'error');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      showToast('图片不能超过 10MB', 'error');
      return;
    }
    try {
      const dataUrl = await resizeImageFile(file, maxSizeForPath(path));
      setPath(draft, path, dataUrl);
      afterImageChange(path);
      showToast('图片已更新，保存后生效');
    } catch (error) {
      showToast('图片处理失败，请换一张图片重试', 'error');
    }
  }

  function resizeImageFile(file, maxSize) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('read'));
      reader.onload = () => {
        const raw = typeof reader.result === 'string' ? reader.result : '';
        if (!raw) { reject(new Error('read')); return; }
        const image = new Image();
        image.onerror = () => reject(new Error('decode'));
        image.onload = () => {
          const width = image.naturalWidth || image.width;
          const height = image.naturalHeight || image.height;
          if (!width || !height) { reject(new Error('size')); return; }
          if (width <= maxSize && height <= maxSize && file.size <= 300 * 1024) {
            resolve(raw);
            return;
          }
          const scale = Math.min(1, maxSize / Math.max(width, height));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(width * scale));
          canvas.height = Math.max(1, Math.round(height * scale));
          const ctx = canvas.getContext('2d');
          if (!ctx) { reject(new Error('canvas')); return; }
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
          const isJpeg = file.type === 'image/jpeg' || file.type === 'image/webp';
          try {
            resolve(isJpeg ? canvas.toDataURL('image/jpeg', 0.86) : canvas.toDataURL('image/png'));
          } catch (error) {
            reject(error);
          }
        };
        image.src = raw;
      };
      reader.readAsDataURL(file);
    });
  }

  imagePicker.addEventListener('change', () => {
    const file = imagePicker.files && imagePicker.files[0];
    const path = pendingImagePath;
    pendingImagePath = '';
    if (!file || !path) return;
    applyImageFile(file, path);
  });

  /* ---------- 个人照片拖拽上传 ---------- */
  function hasDraggedFiles(event) {
    const data = event.dataTransfer;
    if (!data) return false;
    if (data.files && data.files.length) return true;
    const types = data.types;
    if (!types) return false;
    for (let i = 0; i < types.length; i++) {
      if (types[i] === 'Files') return true;
    }
    return false;
  }

  function photoDropZone(target) {
    return target && target.closest ? target.closest('.photo-drop') : null;
  }

  function resetPhotoDrop() {
    photoDropDepth = 0;
    basicSection.querySelectorAll('.photo-drop.is-dragover').forEach((el) => el.classList.remove('is-dragover'));
  }

  basicSection.addEventListener('dragenter', (event) => {
    const zone = photoDropZone(event.target);
    if (!zone || !hasDraggedFiles(event)) return;
    event.preventDefault();
    photoDropDepth += 1;
    zone.classList.add('is-dragover');
  });

  basicSection.addEventListener('dragover', (event) => {
    const zone = photoDropZone(event.target);
    if (!zone || !hasDraggedFiles(event)) return;
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
    zone.classList.add('is-dragover');
  });

  basicSection.addEventListener('dragleave', (event) => {
    const zone = photoDropZone(event.target);
    if (!zone) return;
    photoDropDepth = Math.max(0, photoDropDepth - 1);
    if (photoDropDepth <= 0) resetPhotoDrop();
  });

  basicSection.addEventListener('drop', (event) => {
    const zone = photoDropZone(event.target);
    if (!zone) return;
    event.preventDefault();
    resetPhotoDrop();
    const data = event.dataTransfer;
    const file = data && data.files && data.files[0];
    if (file) applyImageFile(file, zone.dataset.path || 'basics.photo');
  });

  /* ---------- 表单输入 ---------- */
  panel.addEventListener('input', (event) => {
    const el = event.target && event.target.closest ? event.target.closest('[data-bind]') : null;
    if (!el || !panel.contains(el)) return;
    const path = el.dataset.bind;
    const value = el.dataset.kind === 'lines' ? String(el.value).split('\n') : el.value;
    setPath(draft, path, value);
    if (el.tagName === 'TEXTAREA') autoGrow(el);
    if (path.indexOf('works.') === 0) updateWorkSummary(Number(path.split('.')[1]));
    syncStatus();
    schedulePreview();
  });

  /* ---------- 点击操作 ---------- */
  panel.addEventListener('click', async (event) => {
    const button = event.target && event.target.closest ? event.target.closest('[data-action]') : null;
    if (!button || !panel.contains(button) || button.disabled) return;
    const action = button.dataset.action;
    const index = Number(button.dataset.index);

    if (action === 'toggle-work') {
      const card = button.closest('.work-card');
      if (!card) return;
      const open = !openWorks.has(index);
      if (open) openWorks.add(index); else openWorks.delete(index);
      card.classList.toggle('is-open', open);
      const body = card.querySelector('.work-card-body');
      if (body) {
        body.hidden = !open;
        if (open) body.querySelectorAll('textarea').forEach(autoGrow);
      }
      button.setAttribute('aria-expanded', open ? 'true' : 'false');
      updateToggleAllLabel();
      return;
    }

    if (action === 'toggle-all-works') {
      const works = draft.works || [];
      const allOpen = works.length > 0 && works.every((item, i) => openWorks.has(i));
      openWorks = allOpen ? new Set() : new Set(works.map((item, i) => i));
      renderWorks();
      autoGrowAll();
      return;
    }

    if (action === 'move-work') {
      const direction = Number(button.dataset.dir);
      const target = index + direction;
      if (!draft.works[index] || !draft.works[target]) return;
      const openA = openWorks.has(index);
      const openB = openWorks.has(target);
      const temp = draft.works[index];
      draft.works[index] = draft.works[target];
      draft.works[target] = temp;
      openWorks.delete(index);
      openWorks.delete(target);
      if (openA) openWorks.add(target);
      if (openB) openWorks.add(index);
      renderWorks();
      autoGrowAll();
      syncStatus();
      updatePreview();
      return;
    }

    if (action === 'del-work') {
      const work = draft.works[index];
      if (!work) return;
      const ok = await confirmDialog({
        title: '删除这段工作经历？',
        text: '“' + (work.company || '未填写公司') + '”及其全部正文、项目图标会一并删除，保存后无法恢复。',
        okText: '删除'
      });
      if (!ok) return;
      draft.works.splice(index, 1);
      const nextOpen = new Set();
      openWorks.forEach((openIndex) => {
        if (openIndex < index) nextOpen.add(openIndex);
        else if (openIndex > index) nextOpen.add(openIndex - 1);
      });
      openWorks = nextOpen;
      if (!draft.works.length) openWorks = new Set();
      renderWorks();
      autoGrowAll();
      syncStatus();
      updatePreview();
      return;
    }

    if (action === 'add-work') {
      draft.works.push({ date: '', company: '新工作经历', logo: '', photo: '', photo2: '', photo3: '', projects: [], paragraphs: ['工作描述：'] });
      const newIndex = draft.works.length - 1;
      openWorks.add(newIndex);
      renderWorks();
      autoGrowAll();
      syncStatus();
      updatePreview();
      const card = worksSection.querySelector('.work-card[data-work="' + newIndex + '"]');
      if (card) {
        card.scrollIntoView({ behavior: 'smooth', block: 'center' });
        const input = card.querySelector('input[data-bind$=".company"]');
        if (input) { input.focus(); input.select(); }
      }
      return;
    }

    if (action === 'add-edu') {
      draft.education.push({ date: '', school: '', major: '' });
      renderEdu();
      syncStatus();
      updatePreview();
      const inputs = eduSection.querySelectorAll('.entry-card:last-child input');
      if (inputs[0]) inputs[0].focus();
      return;
    }

    if (action === 'del-edu') {
      const item = draft.education[index];
      if (!item) return;
      if (item.date || item.school || item.major) {
        const ok = await confirmDialog({ title: '删除这条教育经历？', text: item.school || '这条教育经历', okText: '删除' });
        if (!ok) return;
      }
      draft.education.splice(index, 1);
      renderEdu();
      syncStatus();
      updatePreview();
      return;
    }

    if (action === 'add-badge') {
      draft.skills.badges.push({ label: '', image: '' });
      renderSkills();
      syncStatus();
      updatePreview();
      const inputs = skillsSection.querySelectorAll('.badge-edit-row input');
      if (inputs.length) inputs[inputs.length - 1].focus();
      return;
    }

    if (action === 'del-badge') {
      const badge = draft.skills.badges[index];
      if (!badge) return;
      if (badge.label || badge.image) {
        const ok = await confirmDialog({ title: '删除这个标签？', text: badge.label || '这个标签及其图片', okText: '删除' });
        if (!ok) return;
      }
      draft.skills.badges.splice(index, 1);
      renderSkills();
      syncStatus();
      updatePreview();
      return;
    }

    if (action === 'add-project') {
      const workIndex = Number(button.dataset.work);
      const work = draft.works[workIndex];
      if (!work) return;
      openWorks.add(workIndex);
      work.projects.push({ name: '新项目', icon: '' });
      renderWorks();
      autoGrowAll();
      syncStatus();
      updatePreview();
      const input = worksSection.querySelector('input[data-bind="works.' + workIndex + '.projects.' + (work.projects.length - 1) + '.name"]');
      if (input) { input.focus(); input.select(); }
      return;
    }

    if (action === 'del-project') {
      const workIndex = Number(button.dataset.work);
      const work = draft.works[workIndex];
      if (!work) return;
      work.projects.splice(index, 1);
      renderWorks();
      autoGrowAll();
      syncStatus();
      updatePreview();
      return;
    }

    if (action === 'pick-image') {
      pickImage(button.dataset.path);
      return;
    }

    if (action === 'clear-image') {
      const path = button.dataset.path;
      if (!path) return;
      setPath(draft, path, '');
      if (path === 'basics.photo') renderBasic();
      else if (path.indexOf('works.') === 0) renderWorks();
      else renderSkills();
      autoGrowAll();
      syncStatus();
      updatePreview();
    }
  });

  /* ---------- 顶部按钮与快捷键 ---------- */
  saveBtn.addEventListener('click', save);
  saveBtnBottom.addEventListener('click', save);
  saveViewBtn.addEventListener('click', () => {
    if (!save()) return;
    window.location.href = 'resume.html?saved=1';
  });
  resetBtn.addEventListener('click', resetResume);
  exportBtn.addEventListener('click', exportJson);

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !confirmModal.hidden) {
      closeConfirm(false);
      return;
    }
    if ((event.metaKey || event.ctrlKey) && String(event.key).toLowerCase() === 's') {
      event.preventDefault();
      save();
    }
  });

  window.addEventListener('beforeunload', (event) => {
    if (!isDirty()) return;
    event.preventDefault();
    event.returnValue = '';
  });

  /* ---------- 初始化 ---------- */
  renderAll();
  syncStatus();
  fitPreview();

  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(() => fitPreview());
    observer.observe(viewport);
  }
  window.addEventListener('resize', fitPreview);
  window.addEventListener('load', () => {
    fitPreview();
    autoGrowAll();
  });
})();
