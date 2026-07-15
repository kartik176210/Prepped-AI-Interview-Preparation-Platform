/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

interface SpeechRecognitionAlternative { transcript: string; }
interface SpeechRecognitionResult { isFinal: boolean; 0: SpeechRecognitionAlternative; }
interface SpeechRecognitionEvent extends Event { resultIndex: number; results: ArrayLike<SpeechRecognitionResult>; }
interface SpeechRecognitionErrorEvent extends Event { error: string; }
interface SpeechRecognition {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
}
interface SpeechRecognitionConstructor { new (): SpeechRecognition; }
interface Window {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
}
