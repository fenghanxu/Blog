/* ============================================================
   简历渲染器
   - resume.html（浏览页）与 resume-edit.html（编辑页预览）共用
   - 结构、字号、配色、分栏比例按 Word 简历还原
   ============================================================ */
(() => {
  'use strict';

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeImage(value) {
    const src = String(value == null ? '' : value).trim();
    if (!src) return '';
    if (/^data:image\/(png|jpe?g|gif|webp|svg\+xml);base64,[a-z0-9+/=\s]+$/i.test(src)) return src;
    if (/^assets\/images\/resume\/[A-Za-z0-9._-]+$/.test(src)) return src;
    if (/^https?:\/\/[^\s"'<>]+$/i.test(src)) return src;
    return '';
  }

  /* 括号里的内容在 Word 里是红色强调文字 */
  function accentParentheses(escaped) {
    return escaped.replace(/([（(][^()（）]*[)）])/g, '<span class="accent">$1</span>');
  }

  function decorateLine(value) {
    const raw = String(value == null ? '' : value);
    const escaped = escapeHtml(raw);
    if (/^(工作描述|项目内容)\s*[：:]/.test(raw)) return accentParentheses(escaped);
    return escaped;
  }

  function decorateProjectName(value) {
    return accentParentheses(escapeHtml(value));
  }

  function imgTag(src, className, alt) {
    const safe = safeImage(src);
    if (!safe) return '';
    return '<img class="' + className + '" src="' + escapeHtml(safe) + '" alt="' + escapeHtml(alt || '') + '" loading="lazy">';
  }

  /* 蓝色横线（Word 里的直接连接符），封面/技能标题前还带一颗棕色小菱形 */
  function sectionLine(withDiamond) {
    return (
      '<span class="section-line-wrap">' +
        (withDiamond ? '<span class="section-diamond" aria-hidden="true"></span>' : '') +
        '<span class="section-line" aria-hidden="true"></span>' +
      '</span>'
    );
  }

  function sectionHead(title, extraClass, withDiamond) {
    return (
      '<div class="section-head-row ' + extraClass + '">' +
        '<h2 class="section-title">' + escapeHtml(title) + '</h2>' +
        '<div class="section-head-fill">' + sectionLine(withDiamond) + '</div>' +
      '</div>'
    );
  }

  function workHead() {
    return (
      '<div class="section-head-row works-head">' +
        '<h2 class="section-title">' +
          '<span class="section-title-text">工作经验' +
            '<img class="work-title-icon" src="assets/images/resume/icon-work.png" alt="">' +
          '</span>' +
        '</h2>' +
        '<div class="section-head-fill">' + sectionLine(false) + '</div>' +
      '</div>'
    );
  }

  function renderBasics(basics) {
    const name = basics.name || '姓名';
    const nameLength = Array.from(name).length;
    const nameSize = nameLength > 4 ? Math.max(20, Math.floor((36 * 4) / nameLength)) : 36;
    const intent = basics.intent
      ? '<p class="resume-intent"><span class="intent-label">求职意向：</span><strong class="intent-value">' + escapeHtml(basics.intent) + '</strong></p>'
      : '';
    const facts = [
      { icon: 'assets/images/resume/icon-exp.png', text: basics.experience, strong: false },
      { icon: 'assets/images/resume/icon-location.png', text: basics.location, strong: false },
      { icon: 'assets/images/resume/icon-phone.png', text: basics.phone, strong: true },
      { icon: 'assets/images/resume/icon-email.png', text: basics.email, strong: true }
    ].filter((item) => item.text);
    const photo = imgTag(basics.photo, 'resume-photo', name + ' 个人照片');

    return (
      '<header class="resume-header">' +
        '<div class="resume-banner">' +
          '<h1 class="resume-name"' + (nameSize < 36 ? ' style="font-size:' + nameSize + 'pt"' : '') + '>' + escapeHtml(name) + '</h1>' +
          intent +
        '</div>' +
        '<div class="resume-facts">' +
          '<span class="grid-line grid-v" style="left:35.84mm" aria-hidden="true"></span>' +
          '<span class="grid-line grid-v" style="left:84.56mm" aria-hidden="true"></span>' +
          '<span class="grid-line grid-h" style="top:33.333%" aria-hidden="true"></span>' +
          '<span class="grid-line grid-h" style="top:66.667%" aria-hidden="true"></span>' +
          facts.map((item, index) => (
            '<div class="fact" style="grid-area:' + (Math.floor(index / 2) + 1) + '/' + (index % 2 + 1) + '">' +
              imgTag(item.icon, 'fact-icon', '') +
              (item.strong
                ? '<strong class="fact-text is-strong">' + escapeHtml(item.text) + '</strong>'
                : '<span class="fact-text">' + escapeHtml(item.text) + '</span>') +
            '</div>'
          )).join('') +
          (photo ? '<div class="fact-photo">' + photo + '</div>' : '') +
        '</div>' +
      '</header>'
    );
  }

  function renderEducation(education) {
    const rows = education.map((item) => (
      '<div class="edu-row">' +
        '<div class="edu-date">' + escapeHtml(item.date) + '</div>' +
        '<div class="edu-school">' + escapeHtml(item.school) + '</div>' +
        '<div class="edu-major">' + escapeHtml(item.major) + '</div>' +
      '</div>'
    )).join('');

    return (
      '<section class="resume-section edu-section" data-section="education">' +
        sectionHead('教育背景', 'edu-head', true) +
        rows +
      '</section>'
    );
  }

  function renderSkills(skills) {
    const badges = (skills.badges || []).map((badge) => (
      '<div class="badge">' +
        imgTag(badge.image, 'badge-img', badge.label) +
        (badge.label ? '<span class="badge-label">' + escapeHtml(badge.label) + '</span>' : '') +
      '</div>'
    )).join('');

    const lines = (skills.lines || []).filter((line) => String(line).trim()).map((line) => (
      '<p class="skill-line">' + escapeHtml(line) + '</p>'
    )).join('');

    return (
      '<section class="resume-section skills-section" data-section="skills">' +
        sectionHead('技术技能', 'skills-head', true) +
        '<div class="skills-row">' +
          '<div class="skills-side">' + badges + '</div>' +
          '<div class="skills-main">' + lines + '</div>' +
        '</div>' +
      '</section>'
    );
  }

  function renderWork(work, index) {
    const projects = (work.projects || []).filter((project) => project && (project.name || project.icon)).map((project) => (
      '<span class="project-item">' +
        '<span class="project-name">' + decorateProjectName(project.name) + '</span>' +
        imgTag(project.icon, 'project-icon', project.name) +
      '</span>'
    )).join('');

    const projectLine = projects
      ? '<p class="project-line"><span class="project-label">经历项目：</span>' + projects + '</p>'
      : '';

    const paragraphs = (work.paragraphs || []).filter((line) => String(line).trim()).map((line) => (
      '<p class="work-paragraph">' + decorateLine(line) + '</p>'
    )).join('');

    /* 左侧栏 4 张图竖向依次排布：主图标 → 配图 1 → 配图 2 → 配图 3，缺图自动跳过 */
    const media = [
      imgTag(work.logo, 'work-logo', (work.company || '') + ' 项目图标'),
      imgTag(work.photo, 'work-photo', (work.company || '') + ' 项目图片 1'),
      imgTag(work.photo2, 'work-photo', (work.company || '') + ' 项目图片 2'),
      imgTag(work.photo3, 'work-photo', (work.company || '') + ' 项目图片 3')
    ].join('');

    return (
      '<article class="work" data-work-index="' + index + '">' +
        workHead() +
        '<div class="work-row work-title-row">' +
          '<div class="work-date">' + escapeHtml(work.date) + '</div>' +
          '<div class="work-company">' + escapeHtml(work.company) + '</div>' +
        '</div>' +
        '<div class="work-row work-detail-row">' +
          '<div class="work-media">' + media + '</div>' +
          '<div class="work-content">' + projectLine + paragraphs + '</div>' +
        '</div>' +
      '</article>'
    );
  }

  function renderWorks(works) {
    const list = (works || []).map(renderWork).join('');
    return (
      '<section class="resume-section works-section" data-section="works">' +
        '<div class="works-list">' + list + '</div>' +
      '</section>'
    );
  }

  function buildHtml(data) {
    const source = data && typeof data === 'object' ? data : {};
    const basics = source.basics && typeof source.basics === 'object' ? source.basics : {};
    return (
      renderBasics(basics) +
      renderEducation(Array.isArray(source.education) ? source.education : []) +
      renderSkills(source.skills && typeof source.skills === 'object' ? source.skills : {}) +
      renderWorks(Array.isArray(source.works) ? source.works : [])
    );
  }

  function render(root, data) {
    if (!root) return;
    root.innerHTML = buildHtml(data);
  }

  window.ResumeRender = {
    buildHtml: buildHtml,
    render: render,
    safeImage: safeImage
  };
})();
