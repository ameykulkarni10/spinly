// Sounds and vibration
import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';
import { createAudioPlayer, setAudioModeAsync, AudioPlayer } from 'expo-audio';
import { useApp } from './store';

let ticks: AudioPlayer[] = [];
let tada: AudioPlayer | null = null;
let n = 0;
let ready = false;

function init(){
  if(ready) return;
  ready = true;
  try{
    setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers' } as any).catch(() => {});
    ticks = [0, 1, 2, 3].map(() => createAudioPlayer(require('../../assets/tick.wav')));
    ticks.forEach(p => { p.volume = 0.55; });
    tada = createAudioPlayer(require('../../assets/tada.wav'));
    tada.volume = 0.8;
  }catch(e){}
}

export function tick(){
  const { sound, haptics } = useApp.getState().prefs;
  if(haptics && Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
  if(!sound) return;
  init();
  const p = ticks[n++ % (ticks.length || 1)];
  if(!p) return;
  try{ p.seekTo(0).catch(() => {}); p.play(); }catch(e){}
}

export function win(){
  const { sound, haptics } = useApp.getState().prefs;
  if(haptics && Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  if(!sound) return;
  init();
  try{ tada?.seekTo(0).catch(() => {}); tada?.play(); }catch(e){}
}

export function tap(){
  if(useApp.getState().prefs.haptics && Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}

export const warm = init;
