/* storage.js — localStorage 持久化（隐私模式 / file:// 受限时自动降级为内存） */

export function createStore(namespace = 'wdk') {
  const mem = {};
  const prefix = namespace + ':';
  return {
    get(key, def) {
      try {
        const v = localStorage.getItem(prefix + key);
        return v === null ? (key in mem ? mem[key] : def) : JSON.parse(v);
      } catch (e) {
        return key in mem ? mem[key] : def;
      }
    },
    set(key, val) {
      mem[key] = val;
      try { localStorage.setItem(prefix + key, JSON.stringify(val)); } catch (e) { /* 内存兜底已写入 */ }
    },
    remove(key) {
      delete mem[key];
      try { localStorage.removeItem(prefix + key); } catch (e) {}
    }
  };
}
