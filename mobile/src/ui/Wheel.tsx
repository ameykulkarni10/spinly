import React, { forwardRef, useImperativeHandle, useMemo, useRef } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
const FONT = Platform.OS === 'web' ? 'ui-rounded, system-ui, -apple-system, Segoe UI, Roboto, sans-serif' : Platform.OS === 'android' ? 'sans-serif' : 'System';
import Svg, { Circle, G, Path, Text as SvgText, Defs, RadialGradient, Stop } from 'react-native-svg';
import { C, COLORS, colorAt } from './theme';
import { tick } from '../lib/fx';

export type WheelRef = { spin(onDone: (i: number) => void): boolean; reset(): void };

const VB = 1000, R = 500, RR = 465;

function rand(){
  try{ const a = new Uint32Array(1); (globalThis as any).crypto.getRandomValues(a); return a[0] / 4294967296; }
  catch(e){ return Math.random(); }
}
export function indexAt(rot: number, n: number){
  const seg = 360 / n;
  const a = (((270 - rot) % 360) + 360) % 360;
  return Math.floor(a / seg) % n;
}
const rad = (d: number) => d * Math.PI / 180;

function slice(i: number, n: number){
  if(n === 1) return `M ${R} ${R - RR} A ${RR} ${RR} 0 1 1 ${R - 0.01} ${R - RR} Z`;
  const a0 = rad(i * 360 / n), a1 = rad((i + 1) * 360 / n);
  const x0 = R + RR * Math.cos(a0), y0 = R + RR * Math.sin(a0);
  const x1 = R + RR * Math.cos(a1), y1 = R + RR * Math.sin(a1);
  const big = 360 / n > 180 ? 1 : 0;
  return `M ${R} ${R} L ${x0} ${y0} A ${RR} ${RR} 0 ${big} 1 ${x1} ${y1} Z`;
}
function label(t: string, n: number){
  const max = n <= 4 ? 13 : n <= 8 ? 14 : n <= 14 ? 16 : 18;
  return t.length > max ? t.slice(0, max - 1) + '…' : t;
}

type Props = { items: string[]; size: number; onPressHub(): void; spinning: boolean; speed: number };

export const WheelView = forwardRef<WheelRef, Props>(({ items, size, onPressHub, spinning, speed }, ref) => {
  const rotV = useRef(new Animated.Value(0)).current;
  const rot = useRef(0);
  const timers = useRef<any[]>([]);
  const n = items.length;

  useImperativeHandle(ref, () => ({
    reset(){ rot.current = 0; rotV.setValue(0); },
    spin(onDone){
      if(n < 2) return false;
      const seg = 360 / n;
      const target = Math.floor(rand() * n);
      const within = 0.12 + rand() * 0.76;
      const want = 270 - (target + within) * seg;
      const start = rot.current;
      const delta = (((want - start) % 360) + 360) % 360;
      const turns = Math.round((4 + Math.floor(rand() * 3)) * speed) || 3;
      const end = start + 360 * turns + delta;
      const dur = (3800 + rand() * 1200) * speed;
      // Schedule a tick each time a peg passes the pointer (the easing is 1-(1-t)^4)
      timers.current.forEach(clearTimeout); timers.current = [];
      const D = end - start;
      let b = start + ((((270 - start) % seg) + seg) % seg);
      if(b <= start) b += seg;
      let last = -100;
      for(; b < end; b += seg){
        const p = (b - start) / D;
        const t = (1 - Math.pow(1 - p, 0.25)) * dur;
        if(t - last < 45) continue;
        last = t;
        timers.current.push(setTimeout(tick, t));
      }
      Animated.timing(rotV, { toValue: end, duration: dur, easing: Easing.out(Easing.poly(4)), useNativeDriver: true }).start(() => {
        rot.current = end % 360;
        rotV.setValue(rot.current);
        onDone(indexAt(rot.current, n));
      });
      return true;
    },
  }), [n, speed]);

  const spinDeg = rotV.interpolate({ inputRange: [-360, 360], outputRange: ['-360deg', '360deg'], extrapolate: 'extend' });
  const fs = n <= 3 ? 58 : n <= 6 ? 50 : n <= 10 ? 40 : n <= 16 ? 30 : n <= 24 ? 22 : 17;

  const slices = useMemo(() => items.map((t, i) => {
    const mid = (i + 0.5) * 360 / n;
    return (
      <G key={i}>
        <Path d={slice(i, n)} fill={colorAt(i, n)} stroke="rgba(27,20,64,0.35)" strokeWidth={4} />
        <G transform={`rotate(${mid} ${R} ${R})`}>
          <SvgText x={R + RR * 0.88} y={R} fill={C.ink} fontSize={fs} fontFamily={FONT} fontWeight="800" textAnchor="end" alignmentBaseline="middle" dy={fs * 0.34}>
            {label(t, n)}
          </SvgText>
        </G>
      </G>
    );
  }), [items, n, fs]);

  const pegs = useMemo(() => n < 2 ? null : items.map((_, i) => {
    const a = rad(i * 360 / n);
    return <Circle key={i} cx={R + RR * 0.985 * Math.cos(a)} cy={R + RR * 0.985 * Math.sin(a)} r={n > 24 ? 6 : 9} fill="#fff" />;
  }), [items, n]);

  return (
    <View style={{ width: size, height: size }}>
      <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ rotate: spinDeg }] }]}>
        <Svg width={size} height={size} viewBox={`0 0 ${VB} ${VB}`}>
          <Circle cx={R} cy={R} r={R - 2} fill="#1b1440" />
          {n === 0 ? <Circle cx={R} cy={R} r={RR} fill="#2a2163" /> : slices}
          {pegs}
        </Svg>
      </Animated.View>
      {/* pointer */}
      <View pointerEvents="none" style={[styles.pointer, { left: size / 2 - size * 0.045, width: size * 0.09, height: size * 0.115 }]}>
        <Svg width="100%" height="100%" viewBox="0 0 34 44">
          <Path d="M17 44 L2 10 A16 16 0 1 1 32 10 Z" fill="#fff" />
          <Circle cx={17} cy={15} r={6} fill={C.accent} />
        </Svg>
      </View>
      {/* hub */}
      <Pressable onPress={onPressHub} disabled={spinning} accessibilityRole="button" accessibilityLabel="Spin the wheel"
        style={({ pressed }) => [styles.hub, { width: size * 0.24, height: size * 0.24, left: size * 0.38, top: size * 0.38, borderRadius: size }, pressed && { transform: [{ scale: 0.94 }] }]}>
        <Svg style={StyleSheet.absoluteFill} viewBox="0 0 100 100">
          <Defs>
            <RadialGradient id="hub" cx="35%" cy="30%" r="75%">
              <Stop offset="0" stopColor="#ffffff" />
              <Stop offset="0.6" stopColor="#ddd6ff" />
              <Stop offset="1" stopColor="#b9aef5" />
            </RadialGradient>
          </Defs>
          <Circle cx={50} cy={50} r={50} fill="#1b1440" />
          <Circle cx={50} cy={50} r={43} fill="url(#hub)" />
        </Svg>
        <Text style={[styles.hubText, { fontSize: size * 0.05 }]}>{spinning ? '•••' : 'SPIN'}</Text>
      </Pressable>
      {n < 2 && (
        <View pointerEvents="none" style={styles.emptyWrap}>
          <Text style={styles.empty}>{n === 0 ? 'Add your options below' : 'Add one more option'}</Text>
        </View>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  pointer: { position: 'absolute', top: -8, zIndex: 3 },
  hub: { position: 'absolute', alignItems: 'center', justifyContent: 'center', zIndex: 2, elevation: 6, shadowColor: '#000', shadowOpacity: 0.4, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } },
  hubText: { color: '#1b1440', fontWeight: '900', letterSpacing: 0.5 },
  emptyWrap: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'flex-start', paddingTop: '18%' },
  empty: { color: C.muted, fontSize: 15, fontWeight: '600' },
});

export { COLORS };
