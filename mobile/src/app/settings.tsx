import React from 'react';
import { Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Constants from 'expo-constants';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp, Prefs } from '../lib/store';
import { Bg, Card, Toggle } from '../ui/kit';
import { C } from '../ui/theme';
import { TopBar, Logo } from '../ui/bits';
import { tap } from '../lib/fx';

const SPEEDS: { k: Prefs['speed']; t: string }[] = [{ k: 'quick', t: 'Quick' }, { k: 'normal', t: 'Normal' }, { k: 'long', t: 'Dramatic' }];

export default function Settings(){
  const s = useApp();
  const ins = useSafeAreaInsets();
  const ver = Constants.expoConfig?.version || '1.0.0';
  const link = (u: string) => { tap(); Linking.openURL(u).catch(() => {}); };
  return (
    <Bg>
      <TopBar title="Settings" />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: ins.bottom + 40, gap: 10 }}>
        <Toggle label="Sound" sub="Ticks while spinning, and a cheer at the end" value={s.prefs.sound} onChange={v => s.setPref('sound', v)} />
        {Platform.OS !== 'web' && <Toggle label="Vibration" sub="Feel each tick as the wheel slows down" value={s.prefs.haptics} onChange={v => s.setPref('haptics', v)} />}
        <Toggle label="Knock-out mode" sub="Remove the winner each spin, until one is left" value={s.prefs.elim} onChange={v => s.setPref('elim', v)} />

        <Card style={{ marginTop: 4 }}>
          <Text style={st.h}>Spin length</Text>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
            {SPEEDS.map(o => {
              const on = s.prefs.speed === o.k;
              return (
                <Pressable key={o.k} onPress={() => { tap(); s.setPref('speed', o.k); }}
                  style={[st.seg, on && { backgroundColor: C.text, borderColor: C.text }]}>
                  <Text style={{ color: on ? C.ink : C.text, fontWeight: '700' }}>{o.t}</Text>
                </Pressable>
              );
            })}
          </View>
        </Card>

        <Card style={{ marginTop: 4 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Logo size={44} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: C.text, fontSize: 17, fontWeight: '800' }}>Spinly {ver}</Text>
              <Text style={st.muted}>Free for life. No login, no ads, no tracking.</Text>
            </View>
          </View>
          <Text style={[st.muted, { marginTop: 12, lineHeight: 19 }]}>
            Your options, saved wheels and spin history stay on this phone. A shared link carries the options inside the link itself.
            {'\n'}{s.spins} spin{s.spins === 1 ? '' : 's'} so far.
          </Text>
          <Row t="Privacy policy" onPress={() => link('https://spinly.web01labs.com/privacy.html')} />
          <Row t="More apps by web01labs" onPress={() => link('https://web01labs.com')} />
        </Card>
      </ScrollView>
    </Bg>
  );
}

function Row({ t, onPress }: { t: string; onPress(): void }){
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [st.row, pressed && { opacity: 0.7 }]}>
      <Text style={{ color: C.text, fontSize: 15, flex: 1 }}>{t}</Text>
      <Text style={{ color: C.muted, fontSize: 20 }}>›</Text>
    </Pressable>
  );
}

const st = StyleSheet.create({
  h: { color: C.text, fontSize: 15, fontWeight: '800' },
  muted: { color: C.muted, fontSize: 13 },
  seg: { flex: 1, paddingVertical: 10, borderRadius: 12, borderWidth: 1, borderColor: C.line, alignItems: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 13, borderTopWidth: 1, borderTopColor: C.line, marginTop: 10 },
});
