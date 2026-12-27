// Everything is saved on the phone only (SQLite key-value store; browser storage on web).
import { create } from 'zustand';
import { kv as Storage } from './kv';

export type Wheel = { id: string; name: string; items: string[] };
export type Spin = { w: string; t: number; wheel?: string };
export type Prefs = { sound: boolean; haptics: boolean; elim: boolean; speed: 'quick' | 'normal' | 'long' };

export const MAX_ITEMS = 60;
export const MAX_LEN = 40;
const KEY = 'spinly';

export const PRESETS: { name: string; emoji: string; items: string[] }[] = [
  { emoji: '🍕', name: 'What to eat', items: ['Pizza', 'Shawarma', 'Biryani', 'Burger', 'Sushi', 'Salad', 'Noodles', 'Tacos'] },
  { emoji: '💸', name: 'Who pays?', items: ['Me', 'You', 'Split it', 'Loser of rock-paper-scissors'] },
  { emoji: '✅', name: 'Yes or no', items: ['Yes', 'No'] },
  { emoji: '🎬', name: 'Movie night', items: ['Comedy', 'Action', 'Horror', 'Romance', 'Animated', 'Thriller'] },
  { emoji: '🎲', name: 'Truth or dare', items: ['Truth', 'Dare'] },
  { emoji: '🏖️', name: 'Weekend plan', items: ['Beach', 'Mall', 'Desert drive', 'Stay home', 'Brunch', 'Movie'] },
  { emoji: '🧹', name: 'Chores', items: ['Dishes', 'Laundry', 'Trash', 'Vacuum'] },
  { emoji: '🪙', name: 'Heads or tails', items: ['Heads', 'Tails'] },
  { emoji: '🏋️', name: 'Workout', items: ['Run', 'Legs', 'Push-ups', 'Yoga', 'Rest day', 'Swim'] },
  { emoji: '☕', name: 'Coffee run', items: ['Latte', 'Flat white', 'Karak', 'Iced Americano', 'Matcha'] },
];

type Data = { items: string[]; name: string; wheels: Wheel[]; history: Spin[]; prefs: Prefs; spins: number };

function load(): Data {
  const d: Data = {
    items: ['Pizza', 'Shawarma', 'Biryani', 'Burger', 'Sushi'], name: '', wheels: [], history: [], spins: 0,
    prefs: { sound: true, haptics: true, elim: false, speed: 'normal' },
  };
  try{
    const raw = Storage.getItemSync(KEY);
    if(raw){
      const o = JSON.parse(raw);
      if(Array.isArray(o.items)) d.items = o.items;
      if(typeof o.name === 'string') d.name = o.name;
      if(Array.isArray(o.wheels)) d.wheels = o.wheels;
      if(Array.isArray(o.history)) d.history = o.history;
      if(o.prefs) d.prefs = { ...d.prefs, ...o.prefs };
      d.spins = o.spins || 0;
    }
  }catch(e){}
  return d;
}

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

type State = Data & {
  setItems(items: string[], name?: string): void;
  addText(text: string): number;
  remove(i: number): void;
  rename(i: number, v: string): void;
  shuffle(): void;
  recordSpin(w: string): void;
  clearHistory(): void;
  saveWheel(name: string): Wheel;
  deleteWheel(id: string): void;
  setPref<K extends keyof Prefs>(k: K, v: Prefs[K]): void;
};

let timer: any;
function persist(s: Data){
  clearTimeout(timer);
  timer = setTimeout(() => {
    try{ Storage.setItemSync(KEY, JSON.stringify({ items: s.items, name: s.name, wheels: s.wheels, history: s.history, prefs: s.prefs, spins: s.spins })); }catch(e){}
  }, 150);
}

export const useApp = create<State>((set, get) => {
  const up = (p: Partial<Data>) => { set(p as any); persist(get()); };
  return {
    ...load(),
    setItems: (items, name = '') => up({ items: items.slice(0, MAX_ITEMS), name }),
    addText: (text) => {
      const parts = text.split(/[\n,;]+/).map(s => s.trim()).filter(Boolean).map(s => s.slice(0, MAX_LEN));
      const room = MAX_ITEMS - get().items.length;
      const add = parts.slice(0, Math.max(0, room));
      if(add.length) up({ items: [...get().items, ...add] });
      return add.length;
    },
    remove: (i) => up({ items: get().items.filter((_, j) => j !== i) }),
    rename: (i, v) => { const items = [...get().items]; items[i] = v.slice(0, MAX_LEN); up({ items }); },
    shuffle: () => {
      const a = [...get().items];
      for(let i = a.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
      up({ items: a });
    },
    recordSpin: (w) => up({ history: [{ w, t: Date.now(), wheel: get().name || undefined }, ...get().history].slice(0, 30), spins: get().spins + 1 }),
    clearHistory: () => up({ history: [] }),
    saveWheel: (name) => {
      const ex = get().wheels.find(x => x.name.toLowerCase() === name.toLowerCase());
      const w: Wheel = { id: ex?.id || uid(), name, items: [...get().items] };
      up({ wheels: [w, ...get().wheels.filter(x => x.id !== w.id)], name });
      return w;
    },
    deleteWheel: (id) => up({ wheels: get().wheels.filter(x => x.id !== id) }),
    setPref: (k, v) => up({ prefs: { ...get().prefs, [k]: v } }),
  };
});
