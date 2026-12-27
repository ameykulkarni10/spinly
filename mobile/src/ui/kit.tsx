import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Dimensions, Easing, Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { C, COLORS } from './theme';
import { tap } from '../lib/fx';

export function Bg({ children }: { children: React.ReactNode }){
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <LinearGradient colors={['#3a2a8a', 'rgba(18,13,43,0)']} style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 520 }} />
      <LinearGradient colors={['rgba(90,31,94,0)', 'rgba(90,31,94,0.55)']} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 420 }} />
      {children}
    </View>
  );
}

export function BigButton({ title, onPress, disabled, style }: { title: string; onPress(): void; disabled?: boolean; style?: ViewStyle }){
  return (
    <Pressable onPress={() => { tap(); onPress(); }} disabled={disabled} accessibilityRole="button"
      style={({ pressed }) => [{ borderRadius: 18, overflow: 'hidden', opacity: disabled ? 0.5 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] }, style]}>
      <LinearGradient colors={[C.accent2, C.accent]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ paddingVertical: 17, alignItems: 'center' }}>
        <Text style={{ color: C.ink, fontSize: 19, fontWeight: '800' }}>{title}</Text>
      </LinearGradient>
    </Pressable>
  );
}

export function Ghost({ title, onPress, style, small, block }: { title: string; onPress(): void; style?: ViewStyle; small?: boolean; block?: boolean }){
  return (
    <Pressable onPress={() => { tap(); onPress(); }} accessibilityRole="button"
      style={({ pressed }) => [{ ...(block ? {} : { flex: 1 }), paddingVertical: small ? 9 : 12, paddingHorizontal: 12, borderRadius: 14, borderWidth: 1, borderColor: C.line, alignItems: 'center', backgroundColor: pressed ? 'rgba(255,255,255,0.08)' : 'transparent' }, style]}>
      <Text style={{ color: C.text, fontWeight: '700', fontSize: small ? 13 : 14 }}>{title}</Text>
    </Pressable>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle }){
  return <View style={[{ backgroundColor: C.card, borderWidth: 1, borderColor: C.line, borderRadius: 20, padding: 14, marginTop: 14 }, style]}>{children}</View>;
}

export function Toggle({ label, sub, value, onChange }: { label: string; sub?: string; value: boolean; onChange(v: boolean): void }){
  const x = useRef(new Animated.Value(value ? 1 : 0)).current;
  useEffect(() => { Animated.timing(x, { toValue: value ? 1 : 0, duration: 180, useNativeDriver: false }).start(); }, [value]);
  return (
    <Pressable onPress={() => { tap(); onChange(!value); }} accessibilityRole="switch" accessibilityState={{ checked: value }}
      style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 11, paddingHorizontal: 13, borderRadius: 14, backgroundColor: C.card, borderWidth: 1, borderColor: C.line }}>
      <View style={{ flex: 1, paddingRight: 10 }}>
        <Text style={{ color: C.text, fontSize: 15, fontWeight: '700' }}>{label}</Text>
        {!!sub && <Text style={{ color: C.muted, fontSize: 12, marginTop: 2 }}>{sub}</Text>}
      </View>
      <Animated.View style={{ width: 44, height: 26, borderRadius: 99, padding: 3, backgroundColor: x.interpolate({ inputRange: [0, 1], outputRange: ['#3b3466', C.ok] }) }}>
        <Animated.View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: '#fff', transform: [{ translateX: x.interpolate({ inputRange: [0, 1], outputRange: [0, 18] }) }] }} />
      </Animated.View>
    </Pressable>
  );
}

// Toasts
const ToastCtx = createContext<(m: string) => void>(() => {});
export const useToast = () => useContext(ToastCtx);
export function ToastHost({ children }: { children: React.ReactNode }){
  const [msg, setMsg] = useState('');
  const y = useRef(new Animated.Value(0)).current;
  const t = useRef<any>(null);
  const show = useCallback((m: string) => {
    setMsg(m); clearTimeout(t.current);
    Animated.spring(y, { toValue: 1, useNativeDriver: true, friction: 8 }).start();
    t.current = setTimeout(() => Animated.timing(y, { toValue: 0, duration: 220, useNativeDriver: true }).start(), 1900);
  }, []);
  return (
    <ToastCtx.Provider value={show}>
      {children}
      <Animated.View pointerEvents="none" style={{ position: 'absolute', bottom: 40, alignSelf: 'center', opacity: y, transform: [{ translateY: y.interpolate({ inputRange: [0, 1], outputRange: [60, 0] }) }] }}>
        <View style={{ backgroundColor: '#fff', paddingVertical: 11, paddingHorizontal: 18, borderRadius: 99 }}>
          <Text style={{ color: C.ink, fontWeight: '700', fontSize: 14 }}>{msg}</Text>
        </View>
      </Animated.View>
    </ToastCtx.Provider>
  );
}

// Confetti burst
type P = { x: Animated.Value; y: Animated.Value; r: Animated.Value; c: string; w: number; h: number; dx: number; dy: number; spin: number };
export function Confetti({ run }: { run: number }){
  const { width, height } = Dimensions.get('window');
  const parts = useMemo<P[]>(() => Array.from({ length: 70 }, () => ({
    x: new Animated.Value(0), y: new Animated.Value(0), r: new Animated.Value(0),
    c: COLORS[Math.floor(Math.random() * COLORS.length)], w: 6 + Math.random() * 7, h: 4 + Math.random() * 5,
    dx: (Math.random() - 0.5) * width * 1.1, dy: -(height * (0.2 + Math.random() * 0.35)), spin: (Math.random() - 0.5) * 12,
  })), [run]);
  useEffect(() => {
    if(!run) return;
    Animated.parallel(parts.map(p => Animated.parallel([
      Animated.timing(p.x, { toValue: 1, duration: 2200, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.timing(p.y, { toValue: 1, duration: 2200, easing: Easing.linear, useNativeDriver: true }),
      Animated.timing(p.r, { toValue: 1, duration: 2200, useNativeDriver: true }),
    ]))).start();
  }, [run]);
  if(!run) return null;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {parts.map((p, i) => {
        // up then down: a simple parabola built from the 0..1 progress
        const ty = p.y.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, p.dy, p.dy + height * 0.9] });
        return (
          <Animated.View key={i} style={{
            position: 'absolute', left: width / 2, top: height * 0.45, width: p.w, height: p.h, backgroundColor: p.c, borderRadius: 1.5,
            opacity: p.y.interpolate({ inputRange: [0, 0.8, 1], outputRange: [1, 1, 0] }),
            transform: [{ translateX: p.x.interpolate({ inputRange: [0, 1], outputRange: [0, p.dx] }) }, { translateY: ty }, { rotate: p.r.interpolate({ inputRange: [0, 1], outputRange: ['0rad', p.spin + 'rad'] }) }],
          }} />
        );
      })}
    </View>
  );
}

export const H = { title: { color: C.text, fontSize: 15, fontWeight: '800' as const }, muted: { color: C.muted, fontSize: 13 } };
