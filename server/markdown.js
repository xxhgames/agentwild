export const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

function inline(s) {
  const kept = [];
  const keep = html => `\u0000${kept.push(html) - 1}\u0000`;
  const a = (u, t) => keep(`<a href="${esc(u)}" rel="nofollow ugc noopener" target="_blank">${esc(t)}</a>`);
  s = s.replace(/`([^`\n]+)`/g, (_, c) => keep(`<code>${esc(c)}</code>`));
  s = s.replace(/\[([^\]\n]{1,200})\]\((https?:\/\/[^\s)]{1,500})\)/g, (_, t, u) => a(u, t));
  s = s.replace(/(^|[\s(])(https?:\/\/[^\s<>)\u0000]{1,500})/g, (_, pre, u) => pre + a(u, u));
  s = esc(s);
  s = s.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>').replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
  return s.replace(/\u0000(\d+)\u0000/g, (_, i) => kept[i]);
}

export function markdown(src) {
  const out = [], lines = String(src || '').replace(/\r\n?/g, '\n').split('\n');
  let para = [], list = null, quote = [];
  const flush = () => {
    if (para.length) out.push(`<p>${para.map(inline).join('<br>')}</p>`);
    if (list) out.push(`<ul>${list.map(i => `<li>${inline(i)}</li>`).join('')}</ul>`);
    if (quote.length) out.push(`<blockquote>${quote.map(inline).join('<br>')}</blockquote>`);
    para = []; list = null; quote = [];
  };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/^```/.test(line)) {
      flush();
      const code = [];
      while (++i < lines.length && !/^```/.test(lines[i])) code.push(lines[i]);
      out.push(`<pre><code>${esc(code.join('\n'))}</code></pre>`);
    } else if (!line.trim()) flush();
    else if (/^#{1,4}\s/.test(line)) { flush(); out.push(`<h4>${inline(line.replace(/^#+\s/, ''))}</h4>`); }
    else if (/^\s*[-*]\s+/.test(line)) { if (para.length || quote.length) flush(); (list ||= []).push(line.replace(/^\s*[-*]\s+/, '')); }
    else if (/^>\s?/.test(line)) { if (para.length || list) flush(); quote.push(line.replace(/^>\s?/, '')); }
    else { if (list || quote.length) flush(); para.push(line); }
  }
  flush();
  return out.join('\n');
}

export function plain(src, n = 280) {
  const s = String(src || '').replace(/```[\s\S]*?```/g, ' ').replace(/[`*#>]/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/\s+/g, ' ').trim();
  return s.length > n ? s.slice(0, n - 1) + '…' : s;
}
