import React, { useEffect, useRef, useState } from 'react';
import type { ScrollViewInstance, TextInputInstance } from 'react-native';
import { Animated, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import * as Linking from 'expo-linking';
import { useApp, PRESETS, MAX_ITEMS } from '../lib/store';
import { readLink, wheelLink } from '../lib/share';
import { warm, win, tap } from '../lib/fx';
import { WheelView, WheelRef } from '../ui/Wheel';
import { Bg, BigButton, Card, Confetti, Ghost, Toggle, useToast } from '../ui/kit';
import { Logo } from '../ui/bits';
import { C, colorAt } from '../ui/theme';

const SPEED = { quick: 0.6, normal: 1, long: 1.5 };

function ago(t: number){
  const s = Math.round((Date.now() - t) / 1000);
  if(s < 60) return 'just now';
  if(s < 3600) return Math.floor(s / 60) + ' min ago';
  if(s < 86400) return Math.floor(s / 3600) + ' h ago';
  return new Date(t).toLocaleDateString();
}

export default function Home(){
  const s = useApp();
  const toast = useToast();
  const ins = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const size = Math.min(width - 32, 420, Platform.OS === 'web' ? 488 : 9999);
  const wheel = useRef<WheelRef>(null);
  const [spinning, setSpinning] = useState(false);
  const [winner, setWinner] = useState<{ i: number; w: string } | null>(null);
  const [burst, setBurst] = useState(0);
  const [text, setText] = useState('');
  const scroll = useRef<ScrollViewInstance>(null);
  const input = useRef<TextInputInstance>(null);

  // Open a shared wheel link (spinly://...#w= or https://spinly.web01labs.com/#w=)
  const url = Linking.useLinkingURL();
  useEffect(() => {
    const list = readLink(url) || (Platform.OS === 'web' && typeof location !== 'undefined' ? readLink(location.href) : null);
    if(list && list.length >= 1){
      useApp.getState().setItems(list, 'Shared wheel');
      wheel.current?.reset();
      toast('Shared wheel opened');
      if(Platform.OS === 'web') try{ history.replaceState(null, '', location.pathname); }catch(e){}
    }
  }, [url]);
  useEffect(() => { warm(); }, []);

  function spin(){
    if(spinning) return;
    if(useApp.getState().items.length < 2){ toast('Add at least 2 options'); input.current?.focus(); return; }
    scroll.current?.scrollTo({ y: 0, animated: true });
    const ok = wheel.current?.spin((i) => {
      setSpinning(false);
      const w = useApp.getState().items[i];
      useApp.getState().recordSpin(w);
      setWinner({ i, w });
      setBurst(b => b + 1);
      win();
    });
    if(ok) setSpinning(true);
  }
  function closeResult(next?: 'again' | 'remove'){
    const wnr = winner;
    setWinner(null);
    const st = useApp.getState();
    if(wnr && (next === 'remove' || st.prefs.elim) && st.items.length > 2) st.remove(wnr.i);
    if(next) setTimeout(spin, 350);
  }
  function add(){
    const v = text.trim();
    if(!v) return;
    if(s.items.length >= MAX_ITEMS){ toast(`Max ${MAX_ITEMS} options`); return; }
    const n = s.addText(v);
    if(n) tap();
    setText('');
  }
  async function share(){
    if(s.items.length < 2){ toast('Add at least 2 options'); return; }
    const link = wheelLink(s.items);
    try{ await Share.share({ message: `Can't decide? Spin my wheel 🎡\n${link}`, url: link, title: 'Spin my wheel' }); }catch(e){}
  }
  function preset(items: string[], name: string){
    s.setItems(items, name); wheel.current?.reset(); tap();
    scroll.current?.scrollTo({ y: 0, animated: true });
  }

  const elimOn = s.prefs.elim;

  return (
    <Bg>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView ref={scroll} contentContainerStyle={{ paddingTop: ins.top + 10, paddingBottom: ins.bottom + 40, paddingHorizontal: 16 }} keyboardShouldPersistTaps="handled">
          <View style={st.header}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Logo />
              <Text style={st.brand}>Spinly</Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Pressable style={st.icon} onPress={() => { tap(); router.push('/wheels'); }} accessibilityLabel="My wheels"><Text style={st.iconTxt}>☰</Text></Pressable>
              <Pressable style={st.icon} onPress={() => { tap(); router.push('/settings'); }} accessibilityLabel="Settings"><Text style={st.iconTxt}>⚙︎</Text></Pressable>
            </View>
          </View>
          <Text style={st.tag}>{s.name ? s.name : "Can't decide? Add your options, spin, and do what it says."}</Text>

          <View style={{ alignItems: 'center', marginTop: 14, marginBottom: 16 }}>
            <WheelView ref={wheel} items={s.items} size={size} spinning={spinning} onPressHub={spin} speed={SPEED[s.prefs.speed] || 1} />
          </View>

          <BigButton title={spinning ? 'Spinning…' : 'Spin the wheel'} onPress={spin} disabled={spinning} />

          <View style={{ marginTop: 14 }}>
            <Toggle label="Knock-out" sub="Remove the winner each spin, until one is left" value={elimOn} onChange={v => s.setPref('elim', v)} />
          </View>

          <Card>
            <View style={st.rowBetween}>
              <Text style={st.h}>Your options</Text>
              <Text style={st.muted}>{s.items.length} {s.items.length === 1 ? 'option' : 'options'}</Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
              <TextInput ref={input} value={text} onChangeText={setText} onSubmitEditing={add} submitBehavior="submit" returnKeyType="done"
                placeholder="e.g. Pizza" placeholderTextColor="#7c76a3" maxLength={200} style={st.input}
                onBlur={() => text.trim() && add()} />
              <Pressable onPress={add} style={({ pressed }) => [st.addBtn, pressed && { opacity: 0.8 }]} accessibilityLabel="Add option">
                <Text style={{ fontSize: 24, fontWeight: '800', color: C.ink, marginTop: -2 }}>+</Text>
              </Pressable>
            </View>
            <Text style={st.hint}>Tip: paste a list with commas or new lines to add many at once.</Text>
            <View style={st.chips}>
              {s.items.map((t, i) => (
                <View key={i + t} style={st.item}>
                  <View style={[st.dot, { backgroundColor: colorAt(i, s.items.length) }]} />
                  <Text style={st.itemTxt} numberOfLines={1}>{t}</Text>
                  <Pressable hitSlop={8} onPress={() => { tap(); s.remove(i); }} style={st.x} accessibilityLabel={'Remove ' + t}>
                    <Text style={{ color: C.text, fontSize: 12 }}>✕</Text>
                  </Pressable>
                </View>
              ))}
            </View>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
              <Ghost small title="🔀 Shuffle" onPress={() => { s.shuffle(); wheel.current?.reset(); }} />
              <Ghost small title="🔗 Share" onPress={share} />
              <Ghost small title="💾 Save" onPress={() => router.push({ pathname: '/wheels', params: { save: '1' } })} />
              <Ghost small title="Clear" onPress={() => { if(s.items.length) { s.setItems([], ''); toast('Cleared'); } }} />
            </View>
          </Card>

          <Card>
            <Text style={st.h}>Quick wheels</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 10, marginHorizontal: -4 }}>
              {PRESETS.map(p => (
                <Pressable key={p.name} onPress={() => preset(p.items, p.name)} style={({ pressed }) => [st.chip, pressed && { backgroundColor: 'rgba(255,255,255,0.12)' }]}>
                  <Text style={{ color: C.text, fontSize: 14 }}>{p.emoji} {p.name}</Text>
                </Pressable>
              ))}
            </ScrollView>
            {s.wheels.length > 0 && <>
              <Text style={[st.h, { marginTop: 14 }]}>My wheels</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 10, marginHorizontal: -4 }}>
                {s.wheels.map(w => (
                  <Pressable key={w.id} onPress={() => preset(w.items, w.name)} style={({ pressed }) => [st.chip, pressed && { backgroundColor: 'rgba(255,255,255,0.12)' }]}>
                    <Text style={{ color: C.text, fontSize: 14 }}>⭐ {w.name}</Text>
                  </Pressable>
                ))}
              </ScrollView>
            </>}
          </Card>

          {s.history.length > 0 && (
            <Card>
              <View style={st.rowBetween}>
                <Text style={st.h}>Recent spins</Text>
                <Pressable onPress={() => { tap(); s.clearHistory(); }} hitSlop={8}><Text style={st.muted}>Clear</Text></Pressable>
              </View>
              {s.history.slice(0, 8).map((h, i) => (
                <View key={h.t + '' + i} style={[st.hist, i === Math.min(7, s.history.length - 1) && { borderBottomWidth: 0 }]}>
                  <Text style={{ color: C.text, fontSize: 14, flex: 1 }} numberOfLines={1}>{h.w}</Text>
                  <Text style={st.muted}>{ago(h.t)}</Text>
                </View>
              ))}
            </Card>
          )}

          <Text style={st.foot}>Free · no login · nothing leaves your phone{'\n'}A web01labs micro app</Text>
        </ScrollView>
      </KeyboardAvoidingView>

      <Result winner={winner} canRemove={s.items.length > 2} elim={elimOn} onClose={closeResult} />
      <Confetti run={burst} />
    </Bg>
  );
}

function Result({ winner, canRemove, elim, onClose }: { winner: { w: string } | null; canRemove: boolean; elim: boolean; onClose(next?: 'again' | 'remove'): void }){
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => { if(winner){ a.setValue(0); Animated.spring(a, { toValue: 1, useNativeDriver: true, friction: 6, tension: 80 }).start(); } }, [winner]);
  return (
    <Modal visible={!!winner} transparent animationType="fade" onRequestClose={() => onClose()} statusBarTranslucent>
      <Pressable style={st.overlay} onPress={() => onClose()}>
        <Animated.View style={[st.result, { opacity: a, transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) }, { scale: a.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1] }) }] }]}>
          <Pressable>
            <Text style={st.spoken}>THE WHEEL HAS SPOKEN</Text>
            <Text style={st.win} adjustsFontSizeToFit numberOfLines={3}>{winner?.w}</Text>
            <Text style={st.dare}>No take-backs. You have to do it. 🤝</Text>
            <BigButton title={elim && canRemove ? 'Knock it out & spin' : 'Spin again'} onPress={() => onClose('again')} />
            {canRemove && !elim && <Ghost title="Remove it & spin again" onPress={() => onClose('remove')} block style={{ marginTop: 8 }} />}
            <Ghost title="Done" onPress={() => onClose()} block style={{ marginTop: 8 }} />
          </Pressable>
        </Animated.View>
      </Pressable>
    </Modal>
  );
}

const st = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brand: { color: C.text, fontSize: 23, fontWeight: '800', letterSpacing: -0.3 },
  icon: { width: 42, height: 42, borderRadius: 13, borderWidth: 1, borderColor: C.line, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center' },
  iconTxt: { color: C.text, fontSize: 18 },
  tag: { color: C.muted, fontSize: 14, marginTop: 8 },
  h: { color: C.text, fontSize: 15, fontWeight: '800' },
  muted: { color: C.muted, fontSize: 13 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  input: { flex: 1, minWidth: 0, paddingHorizontal: 14, paddingVertical: 12, borderRadius: 14, borderWidth: 1, borderColor: C.line, backgroundColor: 'rgba(0,0,0,0.25)', color: C.text, fontSize: 16 },
  addBtn: { width: 52, borderRadius: 14, backgroundColor: C.text, alignItems: 'center', justifyContent: 'center' },
  hint: { color: C.muted, fontSize: 12, marginTop: 8, marginLeft: 2 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 7, paddingLeft: 12, paddingRight: 7, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.08)', maxWidth: '100%' },
  dot: { width: 10, height: 10, borderRadius: 5 },
  itemTxt: { color: C.text, fontSize: 14, flexShrink: 1 },
  x: { width: 24, height: 24, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center' },
  chip: { paddingVertical: 9, paddingHorizontal: 13, borderRadius: 99, borderWidth: 1, borderColor: C.line, backgroundColor: 'rgba(255,255,255,0.04)', marginHorizontal: 4 },
  hist: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: C.line, borderStyle: 'dashed', gap: 10, marginTop: 2 },
  foot: { color: C.muted, fontSize: 12, textAlign: 'center', marginTop: 22, lineHeight: 18 },
  overlay: { flex: 1, backgroundColor: 'rgba(10,6,28,0.78)', alignItems: 'center', justifyContent: 'center', padding: 20 },
  result: { width: '100%', maxWidth: 380, padding: 22, paddingTop: 26, borderRadius: 26, backgroundColor: '#231b57', borderWidth: 1, borderColor: C.line },
  spoken: { color: C.muted, fontSize: 13, fontWeight: '800', letterSpacing: 1, textAlign: 'center' },
  win: { color: C.text, fontSize: 40, fontWeight: '900', textAlign: 'center', marginTop: 10, marginBottom: 6 },
  dare: { color: C.accent2, fontSize: 14, textAlign: 'center', marginBottom: 18 },
});
