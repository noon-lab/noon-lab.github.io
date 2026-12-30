/*
 * 词盾 EcomGuard - Single-pass Aho-Corasick Multi-Pattern Matcher
 * Zero runtime dependencies. Works in browser globals, MV3 service workers, and Node.
 * Algorithm design informed by MIT-licensed jamestkelly/aho-corasick concepts (written independently).
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.EcomGuardAC = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  function createNode() {
    return {
      next: new Map(),
      fail: null,
      out: []
    };
  }

  class AhoCorasick {
    constructor(patterns) {
      this.root = createNode();
      this.patternCount = 0;
      if (Array.isArray(patterns)) {
        for (const item of patterns) {
          this.add(item.key, item.meta);
        }
        this.build();
      }
    }

    add(key, meta) {
      if (typeof key !== 'string' || key.length === 0) return;
      let node = this.root;
      for (let i = 0; i < key.length; i++) {
        const ch = key[i];
        let next = node.next.get(ch);
        if (!next) {
          next = createNode();
          node.next.set(ch, next);
        }
        node = next;
      }
      node.out.push({ key, meta });
      this.patternCount++;
    }

    build() {
      const queue = [];
      for (const child of this.root.next.values()) {
        child.fail = this.root;
        queue.push(child);
      }

      let head = 0;
      while (head < queue.length) {
        const curr = queue[head++];
        for (const [ch, child] of curr.next.entries()) {
          let fail = curr.fail;
          while (fail && !fail.next.has(ch)) {
            fail = fail.fail;
          }
          child.fail = fail ? fail.next.get(ch) : this.root;
          if (child.fail.out.length > 0) {
            child.out = child.out.concat(child.fail.out);
          }
          queue.push(child);
        }
      }
    }

    /**
     * Find all occurrences in `text` in a single O(n + m + z) pass.
     * Returns [{ start, end, key, meta }].
     */
    search(text) {
      if (!text) return [];
      const matches = [];
      let node = this.root;
      for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        while (node && !node.next.has(ch)) {
          node = node.fail;
        }
        node = node ? node.next.get(ch) : this.root;
        if (node.out.length > 0) {
          for (let j = 0; j < node.out.length; j++) {
            const entry = node.out[j];
            matches.push({
              start: i - entry.key.length + 1,
              end: i + 1,
              key: entry.key,
              meta: entry.meta
            });
          }
        }
      }
      return matches;
    }
  }

  return { AhoCorasick };
});
