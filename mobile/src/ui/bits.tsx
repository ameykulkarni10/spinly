import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import { C } from './theme';
import { tap } from '../lib/fx';

export function Logo({ size = 30 }: { size?: number }){
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Circle cx={32} cy={32} r={30} fill="#ff5d8f" />
      <Path d="M32 32 L32 2 A30 30 0 0 1 58 47Z" fill="#ffc94d" />
      <Path d="M32 32 L58 47 A30 30 0 0 1 6 47Z" fill="#6c5cff" />
      <Circle cx={32} cy={32} r={7} fill="#fff" />
    </Svg>
  );
}

export function TopBar({ title }: { title: string }){
  const ins = useSafeAreaInsets();
  return (
    <View style={{ paddingTop: ins.top + 10, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <Pressable onPress={() => { tap(); router.canGoBack() ? router.back() : router.replace('/'); }} style={{ width: 40, height: 40, borderRadius: 12, borderWidth: 1, borderColor: C.line, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center' }} accessibilityLabel="Back">
        <Text style={{ color: C.text, fontSize: 20, marginTop: -2 }}>‹</Text>
      </Pressable>
      <Text style={{ color: C.text, fontSize: 22, fontWeight: '800' }}>{title}</Text>
    </View>
  );
}

