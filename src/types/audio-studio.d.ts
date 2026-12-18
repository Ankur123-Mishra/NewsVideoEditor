declare module 'audio-studio' {
  const AudioStudio: {
    isAvailable(): boolean;
    startRecording(): Promise<boolean>;
    stopRecording(): Promise<{uri: string; name: string}>;
    pickAudioFile(): Promise<{uri: string; name: string} | null>;
  };
  export default AudioStudio;
}
