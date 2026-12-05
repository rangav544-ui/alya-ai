export type AssistantState = 'ready' | 'listening' | 'thinking' | 'speaking';

export type LanguageMode = 'auto' | 'hinglish' | 'hindi' | 'english';

export type PersonalityMode = 'romantic' | 'playful' | 'balanced' | 'study';

export type VoiceEngine = 'gemini' | 'browser';

export type DeviceActionType =
  | 'none'
  | 'call'
  | 'sms'
  | 'open_app'
  | 'flashlight_on'
  | 'flashlight_off'
  | 'music_play'
  | 'music_pause'
  | 'open_settings'
  | 'set_timer';

export interface DeviceAction {
  type: DeviceActionType;
  target: string;
  payload: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'alya';
  text: string;
  emotion?: string;
  timestamp: number;
  actionSummary?: string;
}

export interface AlyaSettings {
  userName: string;
  languageMode: LanguageMode;
  personality: PersonalityMode;
  voiceEngine: VoiceEngine;
  geminiVoice: 'Kore' | 'Zephyr';
  memoryEnabled: boolean;
  handsFreeMode: boolean;
  wakeWordEnabled: boolean;
  wakeWord: string;
  autoSpeak: boolean;
  serverUrl?: string;
}

export interface PendingConfirmation {
  kind: 'call' | 'sms';
  target: string;
  payload?: string;
}

export interface ActiveTimer {
  id: string;
  label: string;
  remainingSeconds: number;
  totalSeconds: number;
}
