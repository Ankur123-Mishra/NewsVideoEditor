export function isAvailable(): boolean;
export function startRecording(): Promise<boolean>;
export function stopRecording(): Promise<{uri: string; name: string}>;
export function pickAudioFile(): Promise<{uri: string; name: string} | null>;
