/* ============================================================
   备份文件序列化
   - 逐个值写入 Blob，避免把整份备份拼成超过引擎上限的字符串。
   - 输出仍是标准、格式化的 JSON，现有导入逻辑无需改变。
   ============================================================ */
(() => {
  'use strict';

  const MIME_TYPE = 'application/json;charset=utf-8';
  const LONG_STRING_SIZE = 1024 * 1024;

  function isHighSurrogate(code) {
    return code >= 0xd800 && code <= 0xdbff;
  }

  function isLowSurrogate(code) {
    return code >= 0xdc00 && code <= 0xdfff;
  }

  /** 大字符串分段转义；不会在代理对中间切开，拼起来与 JSON.stringify 的结果一致。 */
  function* stringParts(value) {
    if (value.length <= LONG_STRING_SIZE) {
      yield JSON.stringify(value);
      return;
    }

    yield '"';
    let start = 0;
    while (start < value.length) {
      let end = Math.min(start + LONG_STRING_SIZE, value.length);
      if (end < value.length
        && isHighSurrogate(value.charCodeAt(end - 1))
        && isLowSurrogate(value.charCodeAt(end))) {
        end -= 1;
      }
      yield JSON.stringify(value.slice(start, end)).slice(1, -1);
      start = end;
    }
    yield '"';
  }

  function* jsonParts(value, depth = 0) {
    if (value && typeof value.toJSON === 'function') {
      yield* jsonParts(value.toJSON(), depth);
      return;
    }

    if (typeof value === 'string') {
      yield* stringParts(value);
      return;
    }

    if (value === null || typeof value === 'number' || typeof value === 'boolean') {
      yield JSON.stringify(value);
      return;
    }

    if (typeof value !== 'object') {
      // 与 JSON.stringify 保持一致：undefined、函数和 symbol 在对象里省略，在数组里变成 null。
      yield 'null';
      return;
    }

    const indent = '  '.repeat(depth);
    const childIndent = '  '.repeat(depth + 1);

    if (Array.isArray(value)) {
      if (!value.length) {
        yield '[]';
        return;
      }
      yield '[';
      for (let index = 0; index < value.length; index += 1) {
        yield index ? ',\n' : '\n';
        yield childIndent;
        const item = value[index];
        if (item === undefined || typeof item === 'function' || typeof item === 'symbol') {
          yield 'null';
        } else {
          yield* jsonParts(item, depth + 1);
        }
      }
      yield `\n${indent}]`;
      return;
    }

    const entries = Object.entries(value).filter(([, item]) =>
      item !== undefined && typeof item !== 'function' && typeof item !== 'symbol'
    );
    if (!entries.length) {
      yield '{}';
      return;
    }

    yield '{';
    for (let index = 0; index < entries.length; index += 1) {
      const [key, item] = entries[index];
      yield index ? ',\n' : '\n';
      yield `${childIndent}${JSON.stringify(key)}: `;
      yield* jsonParts(item, depth + 1);
    }
    yield `\n${indent}}`;
  }

  function createBlob(payload) {
    return new Blob(Array.from(jsonParts(payload)), { type: MIME_TYPE });
  }

  window.BlogBackup = {
    createBlob,
    jsonParts
  };
})();
