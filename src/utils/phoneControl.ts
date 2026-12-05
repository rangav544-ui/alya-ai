// Phone hardware & app bridge utilities (Web / PWA + Capacitor APK bridge ready)

declare global {
  interface Window {
    AlyaAndroidBridge?: {
      openApp?: (appName: string) => boolean;
      toggleFlashlight?: (on: boolean) => boolean;
      openSettings?: () => boolean;
    };
  }
}

let activeTorchStream: MediaStream | null = null;

export interface ActionExecutionResult {
  success: boolean;
  message: string;
  usedScreenTorch?: boolean;
}

export async function toggleFlashlight(turnOn: boolean): Promise<ActionExecutionResult> {
  // 1. Check native Capacitor/Android bridge if running inside compiled APK
  if (window.AlyaAndroidBridge?.toggleFlashlight) {
    const ok = window.AlyaAndroidBridge.toggleFlashlight(turnOn);
    return {
      success: ok,
      message: ok
        ? turnOn
          ? 'Flashlight turned on via Android.'
          : 'Flashlight turned off.'
        : 'Android flashlight control was denied.',
    };
  }

  // 2. Turn off existing Web camera torch stream
  if (!turnOn) {
    if (activeTorchStream) {
      activeTorchStream.getTracks().forEach((t) => t.stop());
      activeTorchStream = null;
      return { success: true, message: 'Camera flashlight turned off.' };
    }
    return { success: true, usedScreenTorch: false, message: 'Flashlight turned off.' };
  }

  // 3. Attempt real Web MediaDevices rear-camera LED torch (supported on Android Chrome)
  try {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      return {
        success: false,
        usedScreenTorch: true,
        message:
          'Hardware camera torch is unavailable in this browser. Activated bright screen-torch mode instead.',
      };
    }

    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: 'environment' } },
    });
    const track = stream.getVideoTracks()[0];
    const capabilities = track.getCapabilities ? (track.getCapabilities() as { torch?: boolean }) : {};

    if (!capabilities.torch) {
      stream.getTracks().forEach((t) => t.stop());
      return {
        success: false,
        usedScreenTorch: true,
        message:
          'This device browser does not expose hardware LED torch. Activated bright screen-torch mode instead (Android APK unlocks direct LED torch).',
      };
    }

    await track.applyConstraints({
      advanced: [{ torch: true } as MediaTrackConstraintSet],
    });
    activeTorchStream = stream;
    return {
      success: true,
      message: 'Rear camera flashlight is now ON.',
    };
  } catch {
    return {
      success: false,
      usedScreenTorch: true,
      message:
        'Camera permission was denied or hardware torch is unavailable. Activated bright screen-torch mode instead.',
    };
  }
}

const APP_LINKS: Record<string, { label: string; url: string }> = {
  whatsapp: { label: 'WhatsApp', url: 'https://wa.me/' },
  youtube: { label: 'YouTube', url: 'https://m.youtube.com/' },
  instagram: { label: 'Instagram', url: 'https://www.instagram.com/' },
  spotify: { label: 'Spotify', url: 'https://open.spotify.com/' },
  maps: { label: 'Google Maps', url: 'https://maps.google.com/' },
  'google maps': { label: 'Google Maps', url: 'https://maps.google.com/' },
  gmail: { label: 'Gmail', url: 'mailto:' },
  mail: { label: 'Email', url: 'mailto:' },
  calendar: { label: 'Google Calendar', url: 'https://calendar.google.com/' },
  chrome: { label: 'Browser', url: 'https://www.google.com/' },
  google: { label: 'Google Search', url: 'https://www.google.com/' },
  telegram: { label: 'Telegram', url: 'https://t.me/' },
  ytmusic: { label: 'YouTube Music', url: 'https://music.youtube.com/' },
  'youtube music': { label: 'YouTube Music', url: 'https://music.youtube.com/' },
};

export function openAppByName(rawTarget: string): ActionExecutionResult {
  const key = rawTarget.trim().toLowerCase();

  if (window.AlyaAndroidBridge?.openApp) {
    const ok = window.AlyaAndroidBridge.openApp(key);
    if (ok) {
      return { success: true, message: `Opened ${rawTarget} on Android.` };
    }
  }

  const matchedKey = Object.keys(APP_LINKS).find((k) => key.includes(k));
  if (matchedKey) {
    const entry = APP_LINKS[matchedKey];
    const link = document.createElement('a');
    link.href = entry.url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    link.remove();
    return {
      success: true,
      message: `Launching ${entry.label}.`,
    };
  }

  return {
    success: false,
    message: `Opening "${rawTarget}" directly requires native Android APK permissions (QUERY_ALL_PACKAGES / Intent launcher). Web mode supports WhatsApp, YouTube, Instagram, Spotify, Maps, Gmail, Calendar, and Telegram.`,
  };
}

export function launchCallUri(target: string): ActionExecutionResult {
  const cleaned = target.replace(/[^\d+*#]/g, '');
  if (!cleaned) {
    return {
      success: false,
      message: 'Please enter a valid phone number before confirming the call.',
    };
  }
  const link = document.createElement('a');
  link.href = `tel:${cleaned}`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  return {
    success: true,
    message: `Handing off call to ${target} via phone dialer.`,
  };
}

export function launchSmsUri(target: string, body: string): ActionExecutionResult {
  const cleaned = target.replace(/[^\d+*#]/g, '');
  const encoded = encodeURIComponent(body || '');
  const smsHref = cleaned ? `sms:${cleaned}?body=${encoded}` : `sms:?body=${encoded}`;
  const link = document.createElement('a');
  link.href = smsHref;
  document.body.appendChild(link);
  link.click();
  link.remove();
  return {
    success: true,
    message: `Opened SMS composer for ${target || 'your contact'}.`,
  };
}

// Gentle Web Audio ambient music synthesizer for "Play music" / "Pause music"
class AmbientMusicEngine {
  private ctx: AudioContext | null = null;
  private gain: GainNode | null = null;
  private oscs: OscillatorNode[] = [];
  private intervalId: number | null = null;
  public isPlaying = false;

  start(onPauseExternal?: () => void) {
    if (this.isPlaying) return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.gain = this.ctx.createGain();
    this.gain.gain.setValueAtTime(0.001, this.ctx.currentTime);
    this.gain.gain.exponentialRampToValueAtTime(0.08, this.ctx.currentTime + 1.2);
    this.gain.connect(this.ctx.destination);

    // Warm futuristic ambient chord (Fmaj9 pad)
    const freqs = [174.61, 220.0, 261.63, 329.63, 392.0];
    this.oscs = freqs.map((f, idx) => {
      const osc = this.ctx!.createOscillator();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(f, this.ctx!.currentTime);
      const subGain = this.ctx!.createGain();
      subGain.gain.value = 0.16 / (idx + 1);
      osc.connect(subGain);
      subGain.connect(this.gain!);
      osc.start();
      return osc;
    });

    // Soft gentle shimmer pulse every 3.5s
    let step = 0;
    const chimeNotes = [523.25, 659.25, 783.99, 659.25];
    this.intervalId = window.setInterval(() => {
      if (!this.ctx || !this.gain || this.ctx.state !== 'running') return;
      const chime = this.ctx.createOscillator();
      const cGain = this.ctx.createGain();
      chime.type = 'sine';
      chime.frequency.setValueAtTime(chimeNotes[step % chimeNotes.length], this.ctx.currentTime);
      cGain.gain.setValueAtTime(0.001, this.ctx.currentTime);
      cGain.gain.exponentialRampToValueAtTime(0.03, this.ctx.currentTime + 0.15);
      cGain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 2.4);
      chime.connect(cGain);
      cGain.connect(this.ctx.destination);
      chime.start();
      chime.stop(this.ctx.currentTime + 2.5);
      step += 1;
    }, 3500);

    this.isPlaying = true;

    if ('mediaSession' in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: 'Alya Ambient Resonance',
        artist: 'ALYA AI Companion',
        album: 'Midnight HUD Focus',
      });
      navigator.mediaSession.playbackState = 'playing';
      navigator.mediaSession.setActionHandler('pause', () => {
        this.stop();
        onPauseExternal?.();
      });
      navigator.mediaSession.setActionHandler('play', () => {
        this.start(onPauseExternal);
      });
    }
  }

  stop() {
    if (!this.isPlaying) return;
    if (this.intervalId !== null) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.oscs.forEach((o) => {
      try {
        o.stop();
      } catch {
        // ignore already stopped
      }
    });
    this.oscs = [];
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.gain = null;
    this.isPlaying = false;
    if ('mediaSession' in navigator) {
      navigator.mediaSession.playbackState = 'paused';
    }
  }
}

export const ambientMusic = new AmbientMusicEngine();

export function playTimerChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    [587.33, 880, 1174.66].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.16);
      g.gain.setValueAtTime(0.001, ctx.currentTime + i * 0.16);
      g.gain.exponentialRampToValueAtTime(0.14, ctx.currentTime + i * 0.16 + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.16 + 0.7);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.16);
      osc.stop(ctx.currentTime + i * 0.16 + 0.75);
    });
    setTimeout(() => ctx.close().catch(() => {}), 2000);
  } catch {
    // ignore audio block
  }
}
