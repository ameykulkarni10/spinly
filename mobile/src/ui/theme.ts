export const C = {
  bg: '#120d2b', bg2: '#1d1645', card: 'rgba(255,255,255,0.06)', line: 'rgba(255,255,255,0.12)',
  text: '#f4f1ff', muted: '#a9a3c9', accent: '#ff5d8f', accent2: '#ffc94d', ok: '#3ddc97', ink: '#1b1030',
};
export const COLORS = ['#ff5d8f', '#ffc94d', '#6c5cff', '#3ddc97', '#38b6ff', '#ff8a4c', '#c86bff', '#ff6b6b', '#2ed3c6', '#f7e35a'];
// Pick a slice colour so that the last slice never matches the first one
export function colorAt(i: number, n: number){
  if(n > 1 && i === n - 1 && (n - 1) % COLORS.length === 0) return COLORS[3];
  return COLORS[i % COLORS.length];
}
