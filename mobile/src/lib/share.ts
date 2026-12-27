// Wheel links: https://spinly.web01labs.com/#w=<base64url of the options joined by \u001f>
// The same format the Spinly web page reads, so anyone can open a shared wheel in a browser.
export const SITE = 'https://spinly.web01labs.com/';
const SEP = '\u001f';
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

function utf8(s: string): number[] {
  const out: number[] = [];
  for(const ch of s){
    let c = ch.codePointAt(0)!;
    if(c < 0x80) out.push(c);
    else if(c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 63));
    else if(c < 0x10000) out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    else out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
  }
  return out;
}
function fromUtf8(b: number[]): string {
  let s = '', i = 0;
  while(i < b.length){
    const c = b[i++];
    let cp = c;
    if(c >= 0xf0) cp = ((c & 7) << 18) | ((b[i++] & 63) << 12) | ((b[i++] & 63) << 6) | (b[i++] & 63);
    else if(c >= 0xe0) cp = ((c & 15) << 12) | ((b[i++] & 63) << 6) | (b[i++] & 63);
    else if(c >= 0xc0) cp = ((c & 31) << 6) | (b[i++] & 63);
    s += String.fromCodePoint(cp);
  }
  return s;
}
export function encode(items: string[]): string {
  const b = utf8(items.join(SEP));
  let s = '';
  for(let i = 0; i < b.length; i += 3){
    const n = (b[i] << 16) | ((b[i + 1] ?? 0) << 8) | (b[i + 2] ?? 0);
    s += B64[(n >> 18) & 63] + B64[(n >> 12) & 63];
    if(i + 1 < b.length) s += B64[(n >> 6) & 63];
    if(i + 2 < b.length) s += B64[n & 63];
  }
  return s;
}
export function decode(code: string): string[] | null {
  try{
    const c = code.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    const bytes: number[] = [];
    let buf = 0, bits = 0;
    for(const ch of c){
      const v = B64.indexOf(ch); if(v < 0) return null;
      buf = (buf << 6) | v; bits += 6;
      if(bits >= 8){ bits -= 8; bytes.push((buf >> bits) & 255); }
    }
    const list = fromUtf8(bytes).split(SEP).map(s => s.trim()).filter(Boolean).slice(0, 60);
    return list.length ? list : null;
  }catch(e){ return null; }
}
export const wheelLink = (items: string[]) => SITE + '#w=' + encode(items);
export function readLink(url?: string | null): string[] | null {
  if(!url) return null;
  const m = url.match(/[#?&/]w=([A-Za-z0-9_\-+/=%]+)/);
  if(!m) return null;
  return decode(decodeURIComponent(m[1]));
}
