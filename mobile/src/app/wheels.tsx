import React, { useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp, PRESETS } from '../lib/store';
import { Bg, BigButton, Card, useToast } from '../ui/kit';
import { C } from '../ui/theme';
import { tap } from '../lib/fx';
import { TopBar } from '../ui/bits';

export default function Wheels(){
  const s = useApp();
  const toast = useToast();
  const ins = useSafeAreaInsets();
  const { save } = useLocalSearchParams<{ save?: string }>();
  const [name, setName] = useState(s.name && s.name !== 'Shared wheel' && !PRESETS.some(p => p.name === s.name) ? s.name : '');

  function open(items: string[], n: string){ tap(); s.setItems(items, n); router.back(); }
  function doSave(){
    const n = name.trim();
    if(!n){ toast('Give your wheel a name'); return; }
    if(s.items.length < 2){ toast('Add at least 2 options first'); return; }
    s.saveWheel(n.slice(0, 30)); toast('Wheel saved'); router.back();
  }
  function del(id: string, n: string){
    const go = () => { s.deleteWheel(id); tap(); };
    if(Platform.OS === 'web') return go();
    Alert.alert('Delete wheel?', `"${n}" will be removed from this phone.`, [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: go }]);
  }

  return (
    <Bg>
      <TopBar title="My wheels" />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: ins.bottom + 40 }} keyboardShouldPersistTaps="handled">
        <Card style={{ marginTop: 0, borderColor: save ? C.accent : C.line }}>
          <Text style={st.h}>Save the current wheel</Text>
          <Text style={st.muted}>{s.items.length} options: {s.items.slice(0, 5).join(', ')}{s.items.length > 5 ? '…' : ''}</Text>
          <TextInput value={name} onChangeText={setName} placeholder="Name it, e.g. Friday lunch" placeholderTextColor="#7c76a3" autoFocus={!!save}
            maxLength={30} onSubmitEditing={doSave} returnKeyType="done" style={st.input} />
          <BigButton title="Save wheel" onPress={doSave} style={{ marginTop: 10 }} />
        </Card>

        <Card>
          <Text style={st.h}>Saved</Text>
          {s.wheels.length === 0 && <Text style={[st.muted, { marginTop: 6 }]}>Nothing saved yet. Saved wheels stay on this phone.</Text>}
          {s.wheels.map(w => (
            <Pressable key={w.id} onPress={() => open(w.items, w.name)} style={({ pressed }) => [st.row, pressed && { opacity: 0.7 }]}>
              <View style={{ flex: 1 }}>
                <Text style={st.rowT}>⭐ {w.name}</Text>
                <Text style={st.muted} numberOfLines={1}>{w.items.length} options · {w.items.join(', ')}</Text>
              </View>
              <Pressable hitSlop={10} onPress={() => del(w.id, w.name)} style={st.del} accessibilityLabel={'Delete ' + w.name}>
                <Text style={{ color: C.muted, fontSize: 16 }}>🗑</Text>
              </Pressable>
            </Pressable>
          ))}
        </Card>

        <Card>
          <Text style={st.h}>Quick wheels</Text>
          {PRESETS.map(p => (
            <Pressable key={p.name} onPress={() => open(p.items, p.name)} style={({ pressed }) => [st.row, pressed && { opacity: 0.7 }]}>
              <View style={{ flex: 1 }}>
                <Text style={st.rowT}>{p.emoji} {p.name}</Text>
                <Text style={st.muted} numberOfLines={1}>{p.items.join(', ')}</Text>
              </View>
              <Text style={{ color: C.muted, fontSize: 20 }}>›</Text>
            </Pressable>
          ))}
        </Card>
      </ScrollView>
    </Bg>
  );
}

const st = StyleSheet.create({
  back: { width: 40, height: 40, borderRadius: 12, borderWidth: 1, borderColor: C.line, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center' },
  h: { color: C.text, fontSize: 15, fontWeight: '800', marginBottom: 4 },
  muted: { color: C.muted, fontSize: 13 },
  input: { marginTop: 12, paddingHorizontal: 14, paddingVertical: 12, borderRadius: 14, borderWidth: 1, borderColor: C.line, backgroundColor: 'rgba(0,0,0,0.25)', color: C.text, fontSize: 16 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderTopWidth: 1, borderTopColor: C.line, gap: 10 },
  rowT: { color: C.text, fontSize: 15, fontWeight: '700', marginBottom: 2 },
  del: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
});
