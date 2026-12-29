// 选城市的输入框：打字找，从下面点。打麻将和问件事都用
import { put } from './断行.js';
import { findCity, exactCity } from './接口.js';
const HOT = ['北京', '上海', '广州', '深圳', '成都', '重庆'];
export function cityBox(input, box, err) {
  let list = [], town = null, at = -1;
  const close = () => { box.hidden = true; at = -1; input.setAttribute('aria-expanded', false); input.removeAttribute('aria-activedescendant'); };
  const pick = c => { town = c; input.value = c.name; put(err, ''); close(); };
  function suggest() {
    const found = input.value.trim() ? findCity(list, input.value) : HOT.map(n => list.find(c => c.name === n)).filter(Boolean);
    at = -1; box.replaceChildren(...found.slice(0, 6).map((c, i) => {
      const li = document.createElement('li'); li.role = 'option'; li.id = `${box.id}-${i}`; li.append(c.name);
      if (c.prov !== c.name) { const s = document.createElement('span'); s.textContent = c.prov; li.append(s); }
      li.onpointerdown = e => e.preventDefault(); li.onclick = () => { pick(c); input.blur(); }; return li;
    }));
    if (!found.length && list.length) { const li = document.createElement('li'); li.className = 'none'; box.append(li); box.hidden = false; put(li, '没找到。县城就写它归哪个市管。'); }
    box.hidden = !box.children.length; input.setAttribute('aria-expanded', !box.hidden);
  }
  input.addEventListener('focus', () => { input.select(); suggest(); setTimeout(() => { if (!matchMedia('(min-width:960px)').matches) scrollTo({ top: input.closest('.field').getBoundingClientRect().top + scrollY - 10, behavior: 'smooth' }); }, 250); });
  input.addEventListener('input', () => { town = null; suggest(); });
  input.addEventListener('blur', () => { if (!town && input.value.trim()) { const c = exactCity(list, input.value); if (c) town = c; } close(); });
  input.addEventListener('keydown', e => {
    const li = [...box.querySelectorAll('[role=option]')];
    if (e.key === 'Escape') return close();
    if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); (li[at] ?? li[0])?.click(); return; }
    if (box.hidden || !li.length || !['ArrowDown', 'ArrowUp'].includes(e.key)) return;
    e.preventDefault(); at = (at + (e.key === 'ArrowDown' ? 1 : -1) + li.length) % li.length;
    li.forEach((x, i) => x.setAttribute('aria-selected', i === at)); input.setAttribute('aria-activedescendant', li[at].id);
  });
  return {
    /** 城市表到了；上次用过的先填上 */
    load(all, last) { list = all; if (!town && !input.value && last) { const c = list.find(x => x.name === last.name && x.prov === last.prov); if (c) pick(c); } },
    /** 看一眼现在选的是哪里，没选也不催 */
    peek: () => town ?? exactCity(list, input.value),
    /** 没选好返回 null，并说一句 */
    get(empty) { town ??= exactCity(list, input.value); if (!town) { put(err, input.value.trim() ? '从下面点一个城市。' : empty); input.focus(); } return town; },
  };
}
