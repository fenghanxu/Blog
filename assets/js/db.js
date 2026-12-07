/* ============================================================
   数据层：IndexedDB 文章 / 图片增删改查与备份
   - 数据库：zjian-blog
   - 对象仓库：articles（文章）、images（本地图片）、meta（元信息）
   - 对外 API 统一挂载在 window.BlogDB
   ============================================================ */
(() => {
  'use strict';

  const DB_NAME = 'zjian-blog';
  const DB_VERSION = 3;
  const STORE = 'articles';
  const META_STORE = 'meta';
  const IMAGE_STORE = 'images';
  const Util = window.BlogUtil;

  let dbPromise = null;
  let readyPromise = null;

  function openDB() {
    if (dbPromise) return dbPromise;

    dbPromise = new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) {
        reject(new Error('当前浏览器不支持 IndexedDB'));
        return;
      }

      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE)) {
          const store = db.createObjectStore(STORE, { keyPath: 'id' });
          store.createIndex('createdAt', 'createdAt');
          store.createIndex('cat', 'cat');
        }
        if (!db.objectStoreNames.contains(META_STORE)) {
          db.createObjectStore(META_STORE, { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains(IMAGE_STORE)) {
          db.createObjectStore(IMAGE_STORE, { keyPath: 'id' });
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('打开数据库失败'));
      request.onblocked = () => reject(new Error('数据库被其他页面占用，请关闭其他标签页后重试'));
    });

    return dbPromise;
  }

  function requestResult(request) {
    return new Promise((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('数据库操作失败'));
    });
  }

  function transactionDone(transaction) {
    return new Promise((resolve, reject) => {
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error || new Error('数据库事务失败'));
      transaction.onabort = () => reject(transaction.error || new Error('数据库事务已取消'));
    });
  }

  const validCats = new Set(Util.CATEGORIES.map((item) => item.id));
  // 旧分类继续保留读取兼容，已有文章不会因分类列表更新而报错。
  const LEGACY_CATS = new Set(['frontend', 'backend', 'ai', 'engineering', 'essay']);

  function normalizeStamp(value) {
    if (!value) return '';
    const time = new Date(value).getTime();
    return Number.isFinite(time) ? new Date(time).toISOString() : '';
  }

  const FAKE_READS_MIN = 5.1;
  const FAKE_READS_MAX = 15.9;

  function isValidFakeReads(value) {
    const num = Number(value);
    return Number.isFinite(num) && num >= FAKE_READS_MIN && num <= FAKE_READS_MAX;
  }

  function randomFakeReads() {
    return Math.round((FAKE_READS_MIN + Math.random() * (FAKE_READS_MAX - FAKE_READS_MIN)) * 10) / 10;
  }

  function normalize(input = {}, existing = null) {
    const now = new Date().toISOString();
    const body = String(input.body ?? existing?.body ?? '');
    const summary = String(input.summary ?? existing?.summary ?? '').trim();
    const cat = input.cat ?? existing?.cat;
    const importedAt = normalizeStamp(input.importedAt === undefined ? existing?.importedAt : input.importedAt);
    const pinnedAt = normalizeStamp(input.pinnedAt === undefined ? existing?.pinnedAt : input.pinnedAt);
    const unpinnedAt = normalizeStamp(input.unpinnedAt === undefined ? existing?.unpinnedAt : input.unpinnedAt);
    const visibility = Util.normalizeVisibility(input.visibility ?? existing?.visibility);
    // “暂时公开”只对“保持私密”的文章生效，其余范围强制关闭临时开关。
    const temporaryPublic = visibility === 'keep_private'
      ? (input.temporaryPublic ?? existing?.temporaryPublic) === true
      : false;
    const isDraft = (input.isDraft === undefined ? existing?.isDraft : input.isDraft) === true;

    return {
      id: existing?.id || input.id || Util.createId(),
      title: String(input.title ?? existing?.title ?? '').trim() || '【无标题】',
      summary: summary || Util.summarize(body),
      body,
      cat: validCats.has(cat) ? cat : (LEGACY_CATS.has(cat) ? cat : (existing?.cat || Util.CATEGORIES[0].id)),
      tags: Util.parseTags(input.tags ?? existing?.tags ?? []),
      createdAt: existing?.createdAt || input.createdAt || now,
      updatedAt: input.updatedAt || now,
      // 导入时间仅作记录；列表排序统一使用 createdAt，保留文章原本的发布时间。
      importedAt,
      reads: Math.max(0, Number(input.reads ?? existing?.reads ?? 0) || 0),
      // 对外展示的模拟阅读量（单位：千），只在公开只读页面使用。
      fakeReads: isValidFakeReads(input.fakeReads ?? existing?.fakeReads)
        ? Math.round(Number(input.fakeReads ?? existing?.fakeReads) * 10) / 10
        : randomFakeReads(),
      // 可见范围：只有公开或“保持私密 + 暂时公开”会进入只读站点；新文章默认私密。
      visibility,
      temporaryPublic,
      // 草稿是独立文章记录，只在后台列表出现，不进入只读站点，也不计入四种可见范围。
      isDraft,
      likes: Math.max(0, Number(input.likes ?? existing?.likes ?? 0) || 0),
      pinnedAt,
      unpinnedAt
    };
  }

  async function count() {
    const db = await openDB();
    const tx = db.transaction(STORE, 'readonly');
    const total = await requestResult(tx.objectStore(STORE).count());
    await transactionDone(tx);
    return total;
  }

  async function list() {
    const db = await openDB();
    const tx = db.transaction(STORE, 'readonly');
    const rows = await requestResult(tx.objectStore(STORE).getAll());
    await transactionDone(tx);
    return rows.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  async function get(id) {
    if (!id) return null;
    const db = await openDB();
    const tx = db.transaction(STORE, 'readonly');
    const row = await requestResult(tx.objectStore(STORE).get(id));
    await transactionDone(tx);
    return row || null;
  }

  async function create(input) {
    const db = await openDB();
    // 新文章默认私密；只有编辑器明确标记为用户手动选择“公开”时才保留公开。
    const record = normalize({
      ...input,
      visibility: input.visibilityTouched === true ? input.visibility : 'private',
      isDraft: input.isDraft === true
    });
    const tx = db.transaction(STORE, 'readwrite');
    await requestResult(tx.objectStore(STORE).add(record));
    await transactionDone(tx);
    return record;
  }

  async function update(id, patch) {
    const db = await openDB();
    const tx = db.transaction(STORE, 'readwrite');
    const store = tx.objectStore(STORE);
    const existing = await requestResult(store.get(id));
    if (!existing) {
      tx.abort();
      throw new Error('文章不存在或已被删除');
    }
    const record = normalize({ ...existing, ...patch }, existing);
    await requestResult(store.put(record));
    await transactionDone(tx);
    return record;
  }

  async function setPinned(id, pinned) {
    const stamp = new Date().toISOString();
    return update(id, pinned
      ? { pinnedAt: stamp, unpinnedAt: '' }
      : { pinnedAt: '', unpinnedAt: stamp });
  }

  /** 批量打开或关闭“保持私密”文章的暂时公开状态。 */
  async function setKeepPrivateTemporaryPublic(active) {
    const db = await openDB();
    const tx = db.transaction(STORE, 'readwrite');
    const store = tx.objectStore(STORE);
    const rows = await requestResult(store.getAll());
    const nextValue = active === true;
    let changed = 0;

    rows.forEach((row) => {
      if (row.isDraft === true) return;
      if (Util.normalizeVisibility(row.visibility) !== 'keep_private') return;
      if ((row.temporaryPublic === true) === nextValue) return;
      store.put({ ...row, visibility: 'keep_private', temporaryPublic: nextValue });
      changed += 1;
    });

    await transactionDone(tx);
    return changed;
  }

  async function remove(id) {
    const db = await openDB();
    const tx = db.transaction(STORE, 'readwrite');
    await requestResult(tx.objectStore(STORE).delete(id));
    await transactionDone(tx);
  }

  async function removeAll() {
    const db = await openDB();
    const tx = db.transaction([STORE, IMAGE_STORE], 'readwrite');
    tx.objectStore(STORE).clear();
    tx.objectStore(IMAGE_STORE).clear();
    await transactionDone(tx);
  }

  async function addImage(file, details = {}) {
    if (!file || typeof file.size !== 'number' || !file.type?.startsWith('image/')) {
      throw new Error('只能上传图片文件');
    }
    if (file.size > 10 * 1024 * 1024) {
      throw new Error('单张图片不能超过 10MB');
    }

    const record = {
      id: `img-${Util.createId()}`,
      name: details.name || file.name || 'image',
      type: file.type,
      size: file.size,
      blob: file,
      createdAt: new Date().toISOString(),
      sourceUrl: details.sourceUrl || '',
      watermarkStatus: details.watermarkStatus || 'original',
      watermarkMode: details.watermarkMode || ''
    };
    const db = await openDB();
    const tx = db.transaction(IMAGE_STORE, 'readwrite');
    await requestResult(tx.objectStore(IMAGE_STORE).add(record));
    await transactionDone(tx);
    return record;
  }

  async function getImage(id) {
    if (!id) return null;
    const db = await openDB();
    const tx = db.transaction(IMAGE_STORE, 'readonly');
    const image = await requestResult(tx.objectStore(IMAGE_STORE).get(id));
    await transactionDone(tx);
    return image || null;
  }

  async function findImageBySource(sourceUrl, predicate = null) {
    if (!sourceUrl) return null;
    const images = await getAllImages();
    return images.find((image) => image.sourceUrl === sourceUrl && (!predicate || predicate(image))) || null;
  }

  async function getAllImages() {
    const db = await openDB();
    const tx = db.transaction(IMAGE_STORE, 'readonly');
    const images = await requestResult(tx.objectStore(IMAGE_STORE).getAll());
    await transactionDone(tx);
    return images;
  }

  async function getImages(ids = []) {
    const uniqueIds = Array.from(new Set(ids.filter(Boolean)));
    if (!uniqueIds.length) return [];
    const db = await openDB();
    const tx = db.transaction(IMAGE_STORE, 'readonly');
    const store = tx.objectStore(IMAGE_STORE);
    const records = await Promise.all(uniqueIds.map((id) => requestResult(store.get(id))));
    await transactionDone(tx);
    return records.filter(Boolean);
  }

  /** 只读取图片的元信息，避免为了统计大小把所有 Blob 载入内存。 */
  async function listImageMeta() {
    const db = await openDB();
    const tx = db.transaction(IMAGE_STORE, 'readonly');
    const store = tx.objectStore(IMAGE_STORE);
    const records = await new Promise((resolve, reject) => {
      const rows = [];
      const request = store.openCursor();
      request.onsuccess = () => {
        const cursor = request.result;
        if (!cursor) {
          resolve(rows);
          return;
        }
        rows.push({
          id: cursor.value.id,
          name: cursor.value.name || 'image',
          type: cursor.value.type || '',
          size: Number(cursor.value.size) || 0,
          createdAt: cursor.value.createdAt || ''
        });
        cursor.continue();
      };
      request.onerror = () => reject(request.error || new Error('读取图片信息失败'));
    });
    await transactionDone(tx);
    return records;
  }

  async function countImages() {
    const db = await openDB();
    const tx = db.transaction(IMAGE_STORE, 'readonly');
    const total = await requestResult(tx.objectStore(IMAGE_STORE).count());
    await transactionDone(tx);
    return total;
  }

  async function cleanupImages(candidateIds = []) {
    const candidates = new Set(candidateIds.filter(Boolean));
    if (!candidates.size) return 0;

    const articles = await list();
    const used = new Set(articles.flatMap((article) => Util.localImageIds(article.body)));
    // 本地草稿里的图片也视为在用，避免清理掉尚未发布的编辑内容。
    for (let index = 0; index < localStorage.length; index += 1) {
      const key = localStorage.key(index);
      if (!key?.startsWith('zjian.edit.draft.')) continue;
      try {
        const draft = JSON.parse(localStorage.getItem(key) || 'null');
        Util.localImageIds(draft?.body || '').forEach((id) => used.add(id));
      } catch (error) {
        // 忽略损坏的草稿。
      }
    }
    const removable = Array.from(candidates).filter((id) => !used.has(id));
    if (!removable.length) return 0;

    const db = await openDB();
    const tx = db.transaction(IMAGE_STORE, 'readwrite');
    const store = tx.objectStore(IMAGE_STORE);
    removable.forEach((id) => store.delete(id));
    await transactionDone(tx);
    return removable.length;
  }

  const BACKUP_PART_TARGET = 256 * 1024 * 1024;

  function articleBytes(article, imageSizes) {
    const textBytes = new TextEncoder().encode(`${article.title || ''}${article.summary || ''}${article.body || ''}`).length;
    const imageBytes = Util.localImageIds(article.body)
      .reduce((total, id) => total + (imageSizes.get(id) || 0) * 1.34, 0);
    return Math.round(textBytes + imageBytes + 256);
  }

  function planBackupParts(articles, imageSizes, maxPartBytes) {
    const parts = [];
    let current = [];
    let currentBytes = 0;

    for (const article of articles) {
      const bytes = articleBytes(article, imageSizes);
      if (current.length && currentBytes + bytes > maxPartBytes) {
        parts.push(current);
        current = [];
        currentBytes = 0;
      }
      current.push(article);
      currentBytes += bytes;
    }
    if (current.length) parts.push(current);
    return parts;
  }

  async function exportBackup(articleIds = null) {
    const allArticles = await list();
    const selectedIds = Array.isArray(articleIds)
      ? new Set(articleIds.map((id) => String(id)))
      : null;
    const articles = selectedIds
      ? allArticles.filter((article) => selectedIds.has(article.id))
      : allArticles;

    // 只打包选中文章正文里实际引用的本地图片，避免备份体积无谓变大。
    const referencedImageIds = new Set(articles.flatMap((article) => Util.localImageIds(article.body)));
    const images = selectedIds
      ? await getImages(Array.from(referencedImageIds))
      : await getAllImages();
    const imagePayload = [];

    for (const image of images) {
      try {
        imagePayload.push({
          id: image.id,
          name: image.name,
          type: image.type,
          size: image.size,
          createdAt: image.createdAt,
          dataUrl: await Util.blobToDataUrl(image.blob)
        });
      } catch (error) {
        // 单张图片读取失败时跳过图片，文章备份仍然可以导出。
      }
    }

    return {
      app: 'zjian-blog',
      formatVersion: 1,
      exportedAt: new Date().toISOString(),
      articles,
      images: imagePayload
    };
  }

  /**
   * 大量文章和图片分片导出。每个分片都是一份可独立恢复的完整备份。
   * 同一张图片被多个分片里的文章引用时会重复保存，保证每个分片都可以单独恢复。
   */
  async function* exportBackupParts(articleIds = null, options = {}) {
    const maxPartBytes = Math.max(16 * 1024 * 1024, Number(options.maxPartBytes) || BACKUP_PART_TARGET);
    const allArticles = await list();
    const selectedIds = Array.isArray(articleIds)
      ? new Set(articleIds.map((id) => String(id)))
      : null;
    const articles = selectedIds
      ? allArticles.filter((article) => selectedIds.has(article.id))
      : allArticles;
    if (!articles.length) return;

    const imageSizes = new Map((await listImageMeta()).map((item) => [item.id, item.size]));
    const partitions = planBackupParts(articles, imageSizes, maxPartBytes);
    const exportedAt = new Date().toISOString();

    for (let index = 0; index < partitions.length; index += 1) {
      const partArticles = partitions[index];
      const referencedImageIds = new Set(partArticles.flatMap((article) => Util.localImageIds(article.body)));
      const images = await getImages(Array.from(referencedImageIds));
      const imagePayload = [];

      for (const image of images) {
        try {
          imagePayload.push({
            id: image.id,
            name: image.name,
            type: image.type,
            size: image.size,
            createdAt: image.createdAt,
            dataUrl: await Util.blobToDataUrl(image.blob)
          });
        } catch (error) {
          // 单张图片读取失败时跳过图片，文章备份仍然可以导出。
        }
      }

      const payload = {
        app: 'zjian-blog',
        formatVersion: 1,
        exportedAt,
        partition: { index: index + 1, total: partitions.length },
        articles: partArticles,
        images: imagePayload
      };
      yield {
        index: index + 1,
        total: partitions.length,
        payload,
        blob: window.BlogBackup.createBlob(payload)
      };
    }
  }

  async function dataUrlToBlob(dataUrl) {
    if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) {
      throw new Error('备份中的图片格式不正确');
    }
    return (await fetch(dataUrl)).blob();
  }

  async function importBackup(payload, mode = 'merge') {
    if (!payload || !Array.isArray(payload.articles)) {
      throw new Error('不是有效的字间备份文件');
    }
    if (mode !== 'merge' && mode !== 'replace') {
      throw new Error('导入方式不正确');
    }

    const importedAt = new Date().toISOString();
    const articleRecords = payload.articles
      .filter((item) => item && typeof item === 'object')
      .map((item) => normalize({
        ...item,
        body: String(item.body || ''),
        updatedAt: item.updatedAt || item.createdAt || importedAt,
        importedAt
      }));

    const imageRecords = [];
    const rawImages = Array.isArray(payload.images) ? payload.images : [];
    for (const image of rawImages) {
      if (!image || !image.id || !image.dataUrl) continue;
      try {
        const blob = await dataUrlToBlob(image.dataUrl);
        imageRecords.push({
          id: String(image.id),
          name: String(image.name || 'image'),
          type: blob.type || image.type || 'image/png',
          size: blob.size,
          blob,
          createdAt: image.createdAt || new Date().toISOString()
        });
      } catch (error) {
        // 跳过损坏的图片，尽量避免阻断整份备份的恢复。
      }
    }

    const db = await openDB();
    const tx = db.transaction([STORE, IMAGE_STORE], 'readwrite');
    const done = transactionDone(tx);
    const articleStore = tx.objectStore(STORE);
    const imageStore = tx.objectStore(IMAGE_STORE);

    if (mode === 'replace') {
      articleStore.clear();
      imageStore.clear();
    }

    let imported = 0;
    let skipped = 0;

    for (const article of articleRecords) {
      if (mode === 'merge') {
        const existing = await requestResult(articleStore.get(article.id));
        if (existing) {
          skipped += 1;
          continue;
        }
      }
      articleStore.put(article);
      imported += 1;
    }

    for (const image of imageRecords) {
      if (mode === 'merge') {
        const existing = await requestResult(imageStore.get(image.id));
        if (existing) continue;
      }
      imageStore.put(image);
    }

    await done;
    return { imported, skipped, images: imageRecords.length };
  }

  async function incrementReads(id) {
    const db = await openDB();
    const tx = db.transaction(STORE, 'readwrite');
    const store = tx.objectStore(STORE);
    const existing = await requestResult(store.get(id));
    if (!existing) {
      tx.abort();
      return null;
    }
    const record = { ...existing, reads: (Number(existing.reads) || 0) + 1 };
    await requestResult(store.put(record));
    await transactionDone(tx);
    return record;
  }

  async function seedIfEmpty() {
    const db = await openDB();
    const tx = db.transaction([STORE, META_STORE], 'readwrite');
    const done = transactionDone(tx);
    const metaStore = tx.objectStore(META_STORE);
    const seeded = await requestResult(metaStore.get('seeded'));

    if (!seeded) {
      const store = tx.objectStore(STORE);
      const total = await requestResult(store.count());
      if (total === 0 && Array.isArray(window.BLOG_SEED)) {
        window.BLOG_SEED.forEach((item) => {
          store.add(normalize({ ...item, updatedAt: item.createdAt }));
        });
      }
      await requestResult(metaStore.put({ key: 'seeded', at: new Date().toISOString() }));
    }

    await done;
  }

  /** 旧文章补齐模拟阅读量与可见范围，避免公开页面显示真实数据或误发布私密文章。 */
  async function backfillArticleDefaults() {
    const db = await openDB();
    const tx = db.transaction(STORE, 'readwrite');
    const store = tx.objectStore(STORE);
    const rows = await requestResult(store.getAll());
    rows.forEach((row) => {
      const visibility = Util.normalizeVisibility(row.visibility);
      const temporaryPublic = visibility === 'keep_private' && row.temporaryPublic === true;
      if (!isValidFakeReads(row.fakeReads) || row.visibility !== visibility || Boolean(row.temporaryPublic) !== temporaryPublic) {
        store.put({
          ...row,
          fakeReads: isValidFakeReads(row.fakeReads) ? row.fakeReads : randomFakeReads(),
          visibility,
          temporaryPublic
        });
      }
    });
    await transactionDone(tx);
  }

  function ready() {
    if (!readyPromise) {
      readyPromise = (async () => {
        await openDB();
        await seedIfEmpty();
        await backfillArticleDefaults();
        return true;
      })().catch((error) => {
        readyPromise = null;
        throw error;
      });
    }
    return readyPromise;
  }

  window.BlogDB = {
    addImage,
    cleanupImages,
    count,
    countImages,
    create,
    exportBackup,
    exportBackupParts,
    findImageBySource,
    get,
    getAllImages,
    getImage,
    getImages,
    incrementReads,
    importBackup,
    list,
    listImageMeta,
    ready,
    remove,
    removeAll,
    setKeepPrivateTemporaryPublic,
    setPinned,
    update
  };
})();
