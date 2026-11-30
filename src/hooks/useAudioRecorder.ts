import { useCallback, useEffect, useRef, useState } from 'react';

interface AudioRecorderState {
  supported: boolean;
  recording: boolean;
  audioUrl: string;
  durationSeconds: number;
  error: string;
  start: () => Promise<void>;
  stop: () => void;
  reset: () => void;
}

export function useAudioRecorder(): AudioRecorderState {
  const supported = typeof navigator !== 'undefined'
    && Boolean(navigator.mediaDevices?.getUserMedia)
    && typeof MediaRecorder !== 'undefined';
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const [recording, setRecording] = useState(false);
  const [audioUrl, setAudioUrl] = useState('');
  const [durationSeconds, setDurationSeconds] = useState(0);
  const [error, setError] = useState('');

  const releaseStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    timerRef.current = null;
  }, []);

  const start = useCallback(async () => {
    if (!supported || recording) return;
    setError('');
    setDurationSeconds(0);
    chunksRef.current = [];
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };
      recorder.onerror = () => setError('The original audio could not be recorded.');
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        setAudioUrl((previousUrl) => {
          if (previousUrl) URL.revokeObjectURL(previousUrl);
          return blob.size > 0 ? URL.createObjectURL(blob) : '';
        });
        setRecording(false);
        releaseStream();
      };
      recorder.start(250);
      setRecording(true);
      timerRef.current = window.setInterval(() => setDurationSeconds((value) => value + 1), 1000);
    } catch {
      setError('Microphone access is needed to preserve the original voice.');
      releaseStream();
    }
  }, [recording, releaseStream, supported]);

  const stop = useCallback(() => {
    if (recorderRef.current?.state === 'recording') recorderRef.current.stop();
  }, []);

  const reset = useCallback(() => {
    if (recorderRef.current?.state === 'recording') recorderRef.current.stop();
    setAudioUrl((previousUrl) => {
      if (previousUrl) URL.revokeObjectURL(previousUrl);
      return '';
    });
    setDurationSeconds(0);
    setError('');
  }, []);

  useEffect(() => () => {
    releaseStream();
  }, [releaseStream]);

  return { supported, recording, audioUrl, durationSeconds, error, start, stop, reset };
}
