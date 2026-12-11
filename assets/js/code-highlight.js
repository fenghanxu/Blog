/* ============================================================
   代码高亮小工具
   - 依赖 assets/vendor/highlight.min.js（Dart 语法需额外加载 highlight-dart.min.js）
   - 返回的是已转义的 HTML，可以直接塞进 <code class="hljs"> 里
   ============================================================ */
(() => {
  'use strict';

  const PLAIN_LANGS = new Set(['', 'text', 'txt', 'plain', 'plaintext', 'none', 'output', 'raw']);
  const SHELL_LANGS = new Set(['bash', 'shell', 'sh', 'zsh', 'console']);
  const ALIASES = {
    js: 'javascript',
    jsx: 'javascript',
    ts: 'typescript',
    tsx: 'typescript',
    sh: 'bash',
    zsh: 'bash',
    console: 'bash',
    shell: 'bash',
    py: 'python',
    rb: 'ruby',
    rs: 'rust',
    yml: 'yaml',
    md: 'markdown',
    html: 'xml',
    htm: 'xml',
    svg: 'xml',
    vue: 'xml',
    kt: 'kotlin',
    kts: 'kotlin',
    cs: 'csharp',
    'c++': 'cpp',
    'c#': 'csharp',
    objc: 'objectivec',
    oc: 'objectivec',
    'objective-c': 'objectivec'
  };

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function normalizeLang(raw) {
    const key = String(raw || '').trim().toLowerCase();
    if (!key) return 'text';
    return ALIASES[key] || key;
  }

  // 有些文章的 Flutter 代码块标成了 bash（截图里那种），这里做一个很窄的纠正。
  function rescueLang(name, text) {
    if (!SHELL_LANGS.has(name)) return name;
    if (/import\s+['"]package:/.test(text) || /\bvoid\s+main\s*\(/.test(text) || /\bWidget\s+build\s*\(/.test(text)) {
      return 'dart';
    }
    return name;
  }

  /**
   * 把一段纯文本代码染色。
   * 语言不认识时先尝试自动识别，识别不出就原样转义输出。
   */
  function highlight(code, lang) {
    const text = String(code == null ? '' : code);
    const hljs = window.hljs;
    const name = rescueLang(normalizeLang(lang), text);
    if (!hljs || PLAIN_LANGS.has(name)) return escapeHtml(text);

    try {
      if (hljs.getLanguage(name)) {
        return hljs.highlight(text, { language: name, ignoreIllegals: true }).value;
      }
      if (text.trim().length >= 12) {
        const auto = hljs.highlightAuto(text);
        if (auto.language && auto.relevance >= 5) return auto.value;
      }
    } catch (error) {
      // 语法包异常时退回纯文本，别让代码块整体渲染失败。
    }
    return escapeHtml(text);
  }

  window.CodeHighlight = { highlight, escapeHtml, normalizeLang };
})();
