import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Send,
  Timer as TimerIcon,
  X,
  Volume2,
  Flashlight,
  WifiOff,
  Sparkles,
} from 'lucide-react';
import { AlyaHudPortrait } from './components/AlyaHudPortrait';
import { AlyaOrb } from './components/AlyaOrb';
import { SettingsDrawer } from './components/SettingsDrawer';
import { HelpHistoryDrawer } from './components/HelpHistoryDrawer';
import { ActionConfirmModal } from './components/ActionConfirmModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import {
  ambientMusic,
  launchCallUri,
  launchSmsUri,
  openAppByName,
  playTimerChime,
  toggleFlashlight,
} from './utils/phoneControl';
import { getApiUrl } from './utils/apiBase';
import type {
  ActiveTimer,
  AlyaSettings,
  AssistantState,
  ChatMessage,
  DeviceAction,
  PendingConfirmation,
} from './types';

const STORAGE_SETTINGS_KEY = 'alya_ai_settings_v1';
const STORAGE_HISTORY_KEY = 'alya_ai_history_v1';
const STORAGE_MEMORY_KEY = 'alya_ai_memories_v1';

const DEFAULT_SETTINGS: AlyaSettings = {
  userName: 'Vikrant',
  languageMode: 'auto',
  personality: 'romantic',
  voiceEngine: 'gemini',
  geminiVoice: 'Kore',
  memoryEnabled: true,
  handsFreeMode: false,
  wakeWordEnabled: false,
  wakeWord: 'Hey Alya',
  autoSpeak: true,
};

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionInstanceLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onspeechstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstanceLike;

function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const isOnline = useOnlineStatus();

  const [settings, setSettings] = useState<AlyaSettings>(() => ({
    ...DEFAULT_SETTINGS,
    ...loadJson<Partial<AlyaSettings>>(STORAGE_SETTINGS_KEY, {}),
  }));
  const [messages, setMessages] = useState<ChatMessage[]>(() =>
    loadJson<ChatMessage[]>(STORAGE_HISTORY_KEY, [])
  );
  const [memories, setMemories] = useState<string[]>(() =>
    loadJson<string[]>(STORAGE_MEMORY_KEY, [])
  );

  const [assistantState, setAssistantState] = useState<AssistantState>('ready');
  const [audioLevel, setAudioLevel] = useState(0);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [latestReply, setLatestReply] = useState<string>(() => {
    const saved = loadJson<ChatMessage[]>(STORAGE_HISTORY_KEY, []);
    const lastAlya = [...saved].reverse().find((m) => m.role === 'alya');
    return lastAlya
      ? lastAlya.text
      : `“Hmph... So, what do you want, ${DEFAULT_SETTINGS.userName}?” ♥`;
  });

  const [showSettings, setShowSettings] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [helpInitialTab, setHelpInitialTab] = useState<'commands' | 'history' | 'apk'>('commands');
  const [showTypeBox, setShowTypeBox] = useState(false);
  const [typedInput, setTypedInput] = useState('');
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirmation | null>(null);
  const [flashlightOn, setFlashlightOn] = useState(false);
  const [screenTorchOn, setScreenTorchOn] = useState(false);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [activeTimer, setActiveTimer] = useState<ActiveTimer | null>(null);

  // Refs for audio playback, speech recognition, and timers
  const recognitionRef = useRef<SpeechRecognitionInstanceLike | null>(null);
  const wakeRecognitionRef = useRef<SpeechRecognitionInstanceLike | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaChunksRef = useRef<Blob[]>([]);
  const currentAudioRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const stateRef = useRef<AssistantState>('ready');
  const settingsRef = useRef<AlyaSettings>(settings);
  const isSendingRef = useRef(false);
  const desktopChatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    stateRef.current = assistantState;
  }, [assistantState]);

  useEffect(() => {
    settingsRef.current = settings;
    localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    localStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(messages.slice(-60)));
    desktopChatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    localStorage.setItem(STORAGE_MEMORY_KEY, JSON.stringify(memories));
  }, [memories]);

  // Countdown timer ticker
  useEffect(() => {
    if (!activeTimer) return;
    const interval = window.setInterval(() => {
      setActiveTimer((prev) => {
        if (!prev) return null;
        if (prev.remainingSeconds <= 1) {
          playTimerChime();
          const doneMsg = `Time's up for your ${prev.label || 'timer'}, ${settingsRef.current.userName}!`;
          setLatestReply(doneMsg);
          if ('Notification' in window && Notification.permission === 'granted') {
            new Notification('ALYA AI Timer', { body: doneMsg, icon: '/pwa-192x192.png' });
          }
          return null;
        }
        return { ...prev, remainingSeconds: prev.remainingSeconds - 1 };
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [activeTimer]);

  const stopVisualizerLoop = useCallback(() => {
    if (animFrameRef.current !== null) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    setAudioLevel(0);
  }, []);

  const stopSpeaking = useCallback(() => {
    if (currentAudioRef.current) {
      currentAudioRef.current.pause();
      currentAudioRef.current = null;
    }
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    stopVisualizerLoop();
  }, [stopVisualizerLoop]);

  const unlockAudio = useCallback(() => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx && !audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      if (audioCtxRef.current && audioCtxRef.current.state === 'suspended') {
        audioCtxRef.current.resume().catch(() => {});
      }
    } catch {
      // ignore
    }
  }, []);

  const speakWithBrowserTTS = useCallback(
    (text: string, onDone?: () => void) => {
      if (!('speechSynthesis' in window)) {
        setAssistantState('ready');
        onDone?.();
        return;
      }

      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text.replace(/[*_`~#>♥]/g, ''));
      const voices = window.speechSynthesis.getVoices();
      const hasDevanagari = /[\u0900-\u097F]/.test(text);

      const preferredVoice =
        voices.find(
          (v) =>
            (hasDevanagari ? v.lang.startsWith('hi') : v.lang.includes('IN') || v.lang.startsWith('en')) &&
            /female|zira|samantha|karen|veena|lekha|heera|google/i.test(v.name)
        ) ||
        voices.find((v) => v.lang.startsWith(hasDevanagari ? 'hi' : 'en')) ||
        voices[0];

      if (preferredVoice) {
        utterance.voice = preferredVoice;
      }
      utterance.pitch = 1.08;
      utterance.rate = 1.0;

      let pulseTimer: number | null = null;
      utterance.onstart = () => {
        setAssistantState('speaking');
        pulseTimer = window.setInterval(() => {
          setAudioLevel(0.35 + Math.random() * 0.55);
        }, 120);
      };
      utterance.onend = () => {
        if (pulseTimer !== null) clearInterval(pulseTimer);
        setAudioLevel(0);
        setAssistantState('ready');
        onDone?.();
      };
      utterance.onerror = () => {
        if (pulseTimer !== null) clearInterval(pulseTimer);
        setAudioLevel(0);
        setAssistantState('ready');
        onDone?.();
      };

      window.speechSynthesis.speak(utterance);
    },
    []
  );

  const speakReply = useCallback(
    async (text: string, speechStyle?: string, onDone?: () => void) => {
      stopSpeaking();
      const currentSettings = settingsRef.current;

      if (!currentSettings.autoSpeak) {
        setAssistantState('ready');
        onDone?.();
        return;
      }

      if (currentSettings.voiceEngine === 'browser' || !navigator.onLine) {
        speakWithBrowserTTS(text, onDone);
        return;
      }

      setAssistantState('speaking');

      try {
        const res = await fetch(getApiUrl('/api/alya/speak', currentSettings.serverUrl), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text,
            voiceName: currentSettings.geminiVoice,
            speechStyle,
          }),
        });

        if (!res.ok) {
          speakWithBrowserTTS(text, onDone);
          return;
        }

        const data = (await res.json()) as { audioBase64?: string; mimeType?: string };
        if (!data.audioBase64) {
          speakWithBrowserTTS(text, onDone);
          return;
        }

        const audioUrl = `data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`;
        const audio = new Audio(audioUrl);
        currentAudioRef.current = audio;

        let analyser: AnalyserNode | null = null;
        try {
          const ctx = audioCtxRef.current;
          if (ctx) {
            if (ctx.state === 'suspended') await ctx.resume();
            const source = ctx.createMediaElementSource(audio);
            analyser = ctx.createAnalyser();
            analyser.fftSize = 64;
            source.connect(analyser);
            analyser.connect(ctx.destination);
          }
        } catch {
          analyser = null;
        }

        const dataArray = analyser ? new Uint8Array(analyser.frequencyBinCount) : null;
        const tick = () => {
          if (!currentAudioRef.current || currentAudioRef.current.paused) return;
          if (analyser && dataArray) {
            analyser.getByteFrequencyData(dataArray);
            let sum = 0;
            for (let i = 0; i < dataArray.length; i++) sum += dataArray[i];
            const avg = sum / (dataArray.length * 160);
            setAudioLevel(Math.min(1, Math.max(0.15, avg)));
          } else {
            setAudioLevel(0.4 + Math.random() * 0.45);
          }
          animFrameRef.current = requestAnimationFrame(tick);
        };

        audio.onplay = () => {
          setAssistantState('speaking');
          animFrameRef.current = requestAnimationFrame(tick);
        };
        audio.onended = () => {
          stopVisualizerLoop();
          currentAudioRef.current = null;
          setAssistantState('ready');
          onDone?.();
        };
        audio.onerror = () => {
          stopVisualizerLoop();
          currentAudioRef.current = null;
          speakWithBrowserTTS(text, onDone);
        };

        await audio.play();
      } catch {
        stopVisualizerLoop();
        speakWithBrowserTTS(text, onDone);
      }
    },
    [speakWithBrowserTTS, stopSpeaking, stopVisualizerLoop]
  );

  const executeDeviceAction = useCallback(
    async (action: DeviceAction): Promise<string> => {
      if (!action || action.type === 'none') return '';

      switch (action.type) {
        case 'call':
          setPendingConfirm({ kind: 'call', target: action.target || '' });
          return `Prepared call confirmation for ${action.target || 'contact'}`;
        case 'sms':
          setPendingConfirm({
            kind: 'sms',
            target: action.target || '',
            payload: action.payload || '',
          });
          return `Prepared SMS confirmation for ${action.target || 'contact'}`;
        case 'open_app': {
          const res = openAppByName(action.target);
          if (!res.success) setErrorBanner(res.message);
          return res.message;
        }
        case 'flashlight_on': {
          const res = await toggleFlashlight(true);
          setFlashlightOn(true);
          if (res.usedScreenTorch) setScreenTorchOn(true);
          return res.message;
        }
        case 'flashlight_off': {
          const res = await toggleFlashlight(false);
          setFlashlightOn(false);
          setScreenTorchOn(false);
          return res.message;
        }
        case 'music_play':
          ambientMusic.start(() => setMusicPlaying(false));
          setMusicPlaying(true);
          return 'Playing relaxing ambient music.';
        case 'music_pause':
          ambientMusic.stop();
          setMusicPlaying(false);
          return 'Music paused.';
        case 'open_settings':
          setShowSettings(true);
          return 'Opened Alya Settings.';
        case 'set_timer': {
          const parsedSec = Math.max(5, Math.min(86400, Number(action.target) || 60));
          if ('Notification' in window && Notification.permission === 'default') {
            Notification.requestPermission().catch(() => {});
          }
          setActiveTimer({
            id: String(Date.now()),
            label: action.payload || 'Alya Timer',
            remainingSeconds: parsedSec,
            totalSeconds: parsedSec,
          });
          return `Started timer for ${parsedSec}s.`;
        }
        default:
          return '';
      }
    },
    []
  );

  // Ref for triggering continuous listening cleanly after speech ends
  const startListeningRef = useRef<() => void>(() => {});

  const sendMessageToAlya = useCallback(
    async (userText: string) => {
      const trimmed = userText.trim();
      if (!trimmed || isSendingRef.current) return;

      isSendingRef.current = true;
      setErrorBanner(null);
      setLiveTranscript('');
      setAssistantState('thinking');

      const userMessage: ChatMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        text: trimmed,
        timestamp: Date.now(),
      };

      setMessages((prev) => [...prev, userMessage]);

      try {
        const historyPayload = messages.slice(-10).map((m) => ({
          role: m.role === 'alya' ? ('model' as const) : ('user' as const),
          text: m.text,
        }));

        const res = await fetch(getApiUrl('/api/alya/chat', settingsRef.current.serverUrl), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: trimmed,
            history: historyPayload,
            settings: settingsRef.current,
            memories: settingsRef.current.memoryEnabled ? memories : [],
          }),
        });

        const data = (await res.json()) as {
          error?: string;
          reply?: string;
          emotion?: string;
          speechStyle?: string;
          memoryToSave?: string;
          deviceAction?: DeviceAction;
        };

        if (!res.ok) {
          throw new Error(data.error || 'Alya could not respond right now.');
        }

        const replyText = data.reply || 'Hmph... Tell me again?';
        let actionSummary = '';
        if (data.deviceAction && data.deviceAction.type !== 'none') {
          actionSummary = await executeDeviceAction(data.deviceAction);
        }

        if (
          settingsRef.current.memoryEnabled &&
          data.memoryToSave &&
          data.memoryToSave.trim().length > 2
        ) {
          const fact = data.memoryToSave.trim();
          setMemories((prev) =>
            prev.some((m) => m.toLowerCase() === fact.toLowerCase())
              ? prev
              : [...prev.slice(-29), fact]
          );
        }

        const alyaMsg: ChatMessage = {
          id: `a-${Date.now()}`,
          role: 'alya',
          text: replyText,
          emotion: data.emotion,
          timestamp: Date.now(),
          actionSummary: actionSummary || undefined,
        };

        setMessages((prev) => [...prev, alyaMsg]);
        setLatestReply(replyText);

        await speakReply(replyText, data.speechStyle, () => {
          if (settingsRef.current.handsFreeMode && stateRef.current === 'ready') {
            window.setTimeout(() => {
              if (settingsRef.current.handsFreeMode && stateRef.current === 'ready') {
                startListeningRef.current();
              }
            }, 450);
          }
        });
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Something went wrong.';
        setErrorBanner(msg);
        setAssistantState('ready');
      } finally {
        isSendingRef.current = false;
      }
    },
    [executeDeviceAction, memories, messages, speakReply]
  );

  // Fallback audio recording transcription for browsers without Web SpeechRecognition
  const startFallbackRecorder = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      mediaChunksRef.current = [];
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) mediaChunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(mediaChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        if (blob.size < 400) {
          setAssistantState('ready');
          return;
        }
        setAssistantState('thinking');
        const reader = new FileReader();
        reader.onloadend = async () => {
          const base64 = String(reader.result || '').split(',')[1];
          if (!base64) {
            setAssistantState('ready');
            return;
          }
          try {
            const res = await fetch(getApiUrl('/api/alya/transcribe', settingsRef.current.serverUrl), {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                audioBase64: base64,
                mimeType: blob.type || 'audio/webm',
              }),
            });
            const data = (await res.json()) as { transcript?: string; error?: string };
            if (!res.ok || !data.transcript) {
              throw new Error(data.error || 'Could not catch what you said.');
            }
            sendMessageToAlya(data.transcript);
          } catch (err: unknown) {
            setErrorBanner(err instanceof Error ? err.message : 'Voice transcription failed.');
            setAssistantState('ready');
          }
        };
        reader.readAsDataURL(blob);
      };

      recorder.start();
      setAssistantState('listening');
      setAudioLevel(0.45);
    } catch {
      setErrorBanner('Microphone permission is required for voice chat. Please allow microphone access.');
      setAssistantState('ready');
    }
  }, [sendMessageToAlya]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current = null;
    }
    setAudioLevel(0);
  }, []);

  const startListening = useCallback(() => {
    unlockAudio();
    stopSpeaking();
    setErrorBanner(null);

    // Pause background wake listener while actively listening
    if (wakeRecognitionRef.current) {
      try {
        wakeRecognitionRef.current.abort();
      } catch {
        // ignore
      }
      wakeRecognitionRef.current = null;
    }

    const SpeechRecCtor = getSpeechRecognitionCtor();
    if (!SpeechRecCtor) {
      startFallbackRecorder();
      return;
    }

    try {
      const recognition = new SpeechRecCtor();
      recognitionRef.current = recognition;
      recognition.lang = settingsRef.current.languageMode === 'hindi' ? 'hi-IN' : 'en-IN';
      recognition.interimResults = true;
      recognition.continuous = false;
      recognition.maxAlternatives = 1;

      let finalTranscript = '';
      let levelPulse: number | null = null;

      recognition.onstart = () => {
        setAssistantState('listening');
        setLiveTranscript('');
        levelPulse = window.setInterval(() => {
          setAudioLevel(0.28 + Math.random() * 0.45);
        }, 140);
      };

      recognition.onspeechstart = () => {
        setAudioLevel(0.75);
      };

      recognition.onresult = (event) => {
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const piece = event.results[i][0]?.transcript || '';
          if (event.results[i].isFinal) {
            finalTranscript += piece + ' ';
          } else {
            interim += piece;
          }
        }
        const combined = (finalTranscript + interim).trim();
        setLiveTranscript(combined);
        setAudioLevel(0.65 + Math.random() * 0.35);
      };

      recognition.onerror = (event) => {
        if (levelPulse !== null) clearInterval(levelPulse);
        setAudioLevel(0);
        recognitionRef.current = null;

        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setErrorBanner('Microphone access is blocked. Tap the lock icon in your browser bar to allow Mic.');
          setAssistantState('ready');
          return;
        }
        if (event.error === 'no-speech') {
          setAssistantState('ready');
          return;
        }
        // On network or audio-capture issue in WebViews, try Gemini audio recorder fallback
        if (event.error === 'network' || event.error === 'audio-capture') {
          setAssistantState('ready');
          startFallbackRecorder();
          return;
        }
        setAssistantState('ready');
      };

      recognition.onend = () => {
        if (levelPulse !== null) clearInterval(levelPulse);
        setAudioLevel(0);
        recognitionRef.current = null;
        const textToSend = finalTranscript.trim();
        if (textToSend) {
          sendMessageToAlya(textToSend);
        } else if (stateRef.current === 'listening') {
          setAssistantState('ready');
        }
      };

      recognition.start();
    } catch {
      startFallbackRecorder();
    }
  }, [sendMessageToAlya, startFallbackRecorder, stopSpeaking, unlockAudio]);

  useEffect(() => {
    startListeningRef.current = startListening;
  }, [startListening]);

  // Lightweight wake-word listener while app is open & handsFreeMode + wakeWordEnabled are active
  useEffect(() => {
    if (!settings.handsFreeMode || !settings.wakeWordEnabled || assistantState !== 'ready') {
      if (wakeRecognitionRef.current) {
        try {
          wakeRecognitionRef.current.abort();
        } catch {
          // ignore
        }
        wakeRecognitionRef.current = null;
      }
      return;
    }

    const SpeechRecCtor = getSpeechRecognitionCtor();
    if (!SpeechRecCtor) return;

    let cancelled = false;
    const startWakeLoop = () => {
      if (cancelled || stateRef.current !== 'ready') return;
      try {
        const wakeRec = new SpeechRecCtor();
        wakeRecognitionRef.current = wakeRec;
        wakeRec.lang = 'en-IN';
        wakeRec.interimResults = true;
        wakeRec.continuous = true;

        wakeRec.onresult = (ev) => {
          const last = ev.results[ev.results.length - 1]?.[0]?.transcript?.toLowerCase() || '';
          const targetWord = settingsRef.current.wakeWord.toLowerCase().replace(/^hey\s+/, '');
          if (last.includes(targetWord) || last.includes('alya') || last.includes('आल्या')) {
            cancelled = true;
            try {
              wakeRec.abort();
            } catch {
              // ignore
            }
            wakeRecognitionRef.current = null;
            startListening();
          }
        };

        wakeRec.onend = () => {
          if (!cancelled && settingsRef.current.handsFreeMode && settingsRef.current.wakeWordEnabled && stateRef.current === 'ready') {
            window.setTimeout(startWakeLoop, 500);
          }
        };

        wakeRec.onerror = () => {
          // stop gently on mic error
        };

        wakeRec.start();
      } catch {
        // ignore
      }
    };

    const delay = window.setTimeout(startWakeLoop, 400);
    return () => {
      cancelled = true;
      clearTimeout(delay);
      if (wakeRecognitionRef.current) {
        try {
          wakeRecognitionRef.current.abort();
        } catch {
          // ignore
        }
        wakeRecognitionRef.current = null;
      }
    };
  }, [assistantState, settings.handsFreeMode, settings.wakeWordEnabled, startListening]);

  const handleTapOrb = () => {
    unlockAudio();
    if (assistantState === 'listening') {
      stopListening();
      if (!mediaRecorderRef.current) {
        setAssistantState('ready');
      }
      return;
    }
    if (assistantState === 'speaking') {
      stopSpeaking();
      setAssistantState('ready');
      return;
    }
    if (assistantState === 'thinking') {
      return;
    }
    startListening();
  };

  const handleSubmitTyped = (e: React.FormEvent) => {
    e.preventDefault();
    if (!typedInput.trim()) return;
    unlockAudio();
    const val = typedInput;
    setTypedInput('');
    sendMessageToAlya(val);
  };

  const handleToggleHandsFree = () => {
    unlockAudio();
    const next = !settings.handsFreeMode;
    setSettings((prev) => ({ ...prev, handsFreeMode: next }));
    if (next && assistantState === 'ready') {
      startListening();
    } else if (!next && assistantState === 'listening') {
      stopListening();
      setAssistantState('ready');
    }
  };

  const formatSeconds = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-[#030816] text-slate-100 flex flex-col lg:flex-row">
      {/* Screen-Torch Fallback Overlay */}
      {screenTorchOn && (
        <div className="fixed inset-0 z-50 bg-white flex flex-col items-center justify-center p-6 text-slate-900">
          <Flashlight className="w-14 h-14 text-amber-500 mb-3" />
          <p className="font-display text-xl font-bold mb-1">Screen Torch Active</p>
          <p className="text-sm text-slate-600 text-center max-w-xs mb-6">
            Hardware LED torch is restricted in this browser, so Alya lit up your screen instead.
          </p>
          <button
            type="button"
            onClick={() => {
              setScreenTorchOn(false);
              setFlashlightOn(false);
              toggleFlashlight(false);
            }}
            className="px-6 py-3 rounded-xl bg-slate-900 text-white font-semibold text-sm cursor-pointer"
          >
            Turn Off Flashlight
          </button>
        </div>
      )}

      {/* Offline Status Banner */}
      {!isOnline && (
        <div className="fixed top-3 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2 rounded-xl bg-amber-500/95 px-3.5 py-1.5 text-xs font-semibold text-slate-950 shadow-lg">
          <WifiOff className="w-3.5 h-3.5" />
          <span>Offline — Gemini voice requires internet</span>
        </div>
      )}

      {/* Active Timer Floating Pill */}
      {activeTimer && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-30 flex items-center gap-3 rounded-xl border border-cyan-400/50 bg-[#061430]/90 px-3.5 py-2 shadow-lg backdrop-blur-md">
          <TimerIcon className="w-4 h-4 text-cyan-300" />
          <span className="text-xs font-medium text-sky-100">{activeTimer.label}</span>
          <span className="font-mono-tabular text-sm font-semibold text-cyan-300">
            {formatSeconds(activeTimer.remainingSeconds)}
          </span>
          <button
            type="button"
            onClick={() => setActiveTimer(null)}
            aria-label="Cancel timer"
            className="text-sky-300/70 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* MAIN ALYA HUD STAGE (Matches attached reference on mobile & anchors desktop) */}
      <main className="relative flex-1 h-full flex flex-col justify-between overflow-hidden">
        {/* Alya Portrait + Top HUD + Left Octagonal Controls */}
        <div className="relative flex-1 min-h-0">
          <AlyaHudPortrait
            userName={settings.userName}
            latestReply={latestReply}
            liveTranscript={liveTranscript}
            state={assistantState}
            handsFreeActive={settings.handsFreeMode}
            flashlightOn={flashlightOn}
            musicPlaying={musicPlaying}
            showTypeBox={showTypeBox}
            onOpenSettings={() => setShowSettings(true)}
            onOpenHelp={() => {
              setHelpInitialTab('commands');
              setHelpOpen(true);
            }}
            onToggleHandsFree={handleToggleHandsFree}
            onToggleTypeBox={() => setShowTypeBox((v) => !v)}
            onReplayReply={() => {
              unlockAudio();
              speakReply(latestReply);
            }}
            onToggleFlashlightQuick={async () => {
              const res = await toggleFlashlight(!flashlightOn);
              setFlashlightOn(!flashlightOn);
              if (res.usedScreenTorch && !flashlightOn) setScreenTorchOn(true);
              if (flashlightOn) setScreenTorchOn(false);
            }}
            onToggleMusicQuick={() => {
              ambientMusic.stop();
              setMusicPlaying(false);
            }}
          />
        </div>

        {/* Non-intrusive Error Toast */}
        {errorBanner && (
          <div className="mx-auto mb-2 max-w-sm px-4 z-30">
            <div className="flex items-center justify-between gap-2 rounded-xl border border-rose-400/40 bg-rose-950/85 px-3.5 py-2 text-xs text-rose-100 backdrop-blur-md">
              <span>{errorBanner}</span>
              <button
                type="button"
                onClick={() => setErrorBanner(null)}
                aria-label="Dismiss alert"
                className="shrink-0 text-rose-200 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Optional Text Typing Bar (Only visible when user toggles Keyboard icon) */}
        {showTypeBox && (
          <form
            onSubmit={handleSubmitTyped}
            className="relative z-30 mx-auto w-full max-w-md px-4 mb-2"
          >
            <div className="flex items-center gap-2 rounded-2xl border border-sky-400/45 bg-[#061430]/90 px-3 py-1.5 backdrop-blur-md shadow-[0_0_24px_rgba(14,165,233,0.2)]">
              <input
                type="text"
                value={typedInput}
                onChange={(e) => setTypedInput(e.target.value)}
                placeholder="Type in Hindi, Hinglish, or English..."
                className="flex-1 bg-transparent py-1.5 text-sm text-white placeholder-sky-300/50 focus:outline-none"
              />
              <button
                type="submit"
                disabled={!typedInput.trim() || assistantState === 'thinking'}
                aria-label="Send message"
                className="flex items-center justify-center w-9 h-9 rounded-xl bg-sky-500 text-slate-950 disabled:opacity-40 hover:bg-sky-400 transition-colors cursor-pointer"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </form>
        )}

        {/* Bottom Rotating JARVIS Energy Orb & Waveform */}
        <div className="relative z-20 pb-3 sm:pb-5 pt-1 bg-gradient-to-t from-[#030816] via-[#030816]/85 to-transparent">
          <AlyaOrb
            state={assistantState}
            audioLevel={audioLevel}
            handsFreeActive={settings.handsFreeMode}
            onTapOrb={handleTapOrb}
          />
        </div>
      </main>

      {/* DESKTOP COMPANION RAIL (Clean Conversation Log & Quick Actions on Large Screens) */}
      <aside className="hidden lg:flex lg:w-[390px] xl:w-[420px] flex-col border-l border-sky-400/20 bg-[#040c21]/95 backdrop-blur-md">
        <div className="flex items-center justify-between px-5 py-4 border-b border-sky-400/15">
          <div>
            <h2 className="font-display text-base font-semibold text-white">
              Companion Feed
            </h2>
            <p className="text-xs text-sky-300/75">
              {settings.personality} · {memories.length} memories
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setHelpInitialTab('apk');
              setHelpOpen(true);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-sky-400/35 bg-[#07183a] text-xs font-medium text-sky-200 hover:border-cyan-300 hover:text-white cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
            <span>Android APK</span>
          </button>
        </div>

        {/* Conversation Feed */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
          {messages.length === 0 ? (
            <div className="rounded-2xl border border-sky-400/20 bg-[#07183a]/60 p-4 space-y-2.5">
              <p className="text-sm text-sky-100 leading-relaxed">
                &ldquo;Hmph... Just tap the orb and talk to me, {settings.userName}. Hindi, Hinglish, ya English — jo chaho bolo.&rdquo;
              </p>
              <div className="pt-2 space-y-1.5">
                <button
                  type="button"
                  onClick={() => sendMessageToAlya('Alya, tum aaj kaisi lag rahi ho?')}
                  className="w-full text-left rounded-xl bg-sky-950/60 hover:bg-sky-900/60 border border-sky-400/20 px-3 py-2 text-xs text-sky-200 cursor-pointer transition-colors"
                >
                  &ldquo;Alya, tum aaj kaisi lag rahi ho?&rdquo;
                </button>
                <button
                  type="button"
                  onClick={() => sendMessageToAlya('Play relaxing music')}
                  className="w-full text-left rounded-xl bg-sky-950/60 hover:bg-sky-900/60 border border-sky-400/20 px-3 py-2 text-xs text-sky-200 cursor-pointer transition-colors"
                >
                  &ldquo;Play relaxing music&rdquo;
                </button>
              </div>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`rounded-2xl px-4 py-3 text-sm ${
                  msg.role === 'user'
                    ? 'bg-sky-500/15 border border-sky-400/25 ml-8 text-sky-50'
                    : 'bg-[#07183a]/90 border border-cyan-400/30 mr-4 text-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1 text-[11px] text-sky-300/75">
                  <span>
                    {msg.role === 'user' ? settings.userName : 'Alya'}
                    {msg.emotion ? ` · ${msg.emotion}` : ''}
                  </span>
                  {msg.role === 'alya' && (
                    <button
                      type="button"
                      onClick={() => {
                        unlockAudio();
                        speakReply(msg.text);
                      }}
                      className="flex items-center gap-1 text-cyan-300 hover:text-white cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <p className="leading-relaxed">{msg.text}</p>
                {msg.actionSummary && (
                  <p className="mt-1.5 text-xs text-cyan-300">{msg.actionSummary}</p>
                )}
              </div>
            ))
          )}
          <div ref={desktopChatEndRef} />
        </div>

        {/* Desktop Optional Text Input + PWA Install */}
        <div className="p-4 border-t border-sky-400/15 space-y-3">
          <form onSubmit={handleSubmitTyped} className="flex items-center gap-2">
            <input
              type="text"
              value={typedInput}
              onChange={(e) => setTypedInput(e.target.value)}
              placeholder="Or type to Alya..."
              className="flex-1 rounded-xl border border-sky-400/30 bg-[#07183a] px-3.5 py-2.5 text-sm text-white placeholder-sky-300/45 focus:outline-none focus:border-cyan-300"
            />
            <button
              type="submit"
              disabled={!typedInput.trim() || assistantState === 'thinking'}
              aria-label="Send typed message"
              className="flex items-center justify-center w-10 h-10 rounded-xl bg-sky-500 text-slate-950 hover:bg-sky-400 disabled:opacity-40 cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
          <PWAInstallButton compact />
        </div>
      </aside>

      {/* Modals & Drawers */}
      <SettingsDrawer
        open={showSettings}
        settings={settings}
        memories={memories}
        onClose={() => setShowSettings(false)}
        onUpdateSettings={(patch) => setSettings((prev) => ({ ...prev, ...patch }))}
        onTestVoice={() => {
          unlockAudio();
          speakReply(
            `Hmph... Suno na ${settings.userName}, main Alya hoon. Meri awaaz achhi lagi na?`,
            'Warm, gentle, teasing young woman'
          );
        }}
        onClearMemories={() => setMemories([])}
        onRemoveMemory={(idx) =>
          setMemories((prev) => prev.filter((_, i) => i !== idx))
        }
        onOpenApkGuide={() => {
          setHelpInitialTab('apk');
          setHelpOpen(true);
        }}
      />

      <HelpHistoryDrawer
        open={helpOpen}
        initialTab={helpInitialTab}
        messages={messages}
        memories={memories}
        onClose={() => setHelpOpen(false)}
        onRunSampleCommand={(text) => {
          unlockAudio();
          sendMessageToAlya(text);
        }}
        onReplayMessage={(text) => {
          unlockAudio();
          speakReply(text);
        }}
        onClearHistory={() => {
          setMessages([]);
          setLatestReply(`“Hmph... So, what do you want, ${settings.userName}?” ♥`);
        }}
      />

      <ActionConfirmModal
        pending={pendingConfirm}
        onCancel={() => setPendingConfirm(null)}
        onConfirm={(finalTarget, finalPayload) => {
          if (!pendingConfirm) return;
          const res =
            pendingConfirm.kind === 'call'
              ? launchCallUri(finalTarget)
              : launchSmsUri(finalTarget, finalPayload);
          if (!res.success) {
            setErrorBanner(res.message);
          } else {
            setLatestReply(res.message);
          }
          setPendingConfirm(null);
        }}
      />
    </div>
  );
}
