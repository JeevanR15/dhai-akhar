export type Recording = { stop: () => void; cancel: () => void; sound: Promise<{ file: Blob; silent: boolean } | null> };

const PROBLEMS: Record<string, string> = {
  NotAllowedError: "The microphone is blocked. Allow it for this site in your browser's settings, then try again.",
  NotFoundError: "No microphone was found. Connect one, or open this page on your phone.",
};

// Records the microphone until it is stopped, or until the time runs out. Nothing is saved.
export async function record(seconds: number, tick: (left: number) => void): Promise<Recording> {
  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
    throw new Error("This browser can't record sound. Try Chrome or Safari on your phone.");
  }
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true }).catch((e) => {
    throw new Error(PROBLEMS[e.name] ?? "The microphone didn't start. Close other apps that use it, then try again.");
  });
  const mimeType = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"].find((t) => MediaRecorder.isTypeSupported(t));
  const recorder = new MediaRecorder(stream, { mimeType, audioBitsPerSecond: 48000 });
  const pieces: Blob[] = [];
  recorder.ondataavailable = (e) => pieces.push(e.data);

  // Listen to how loud it gets, so silence is never sent (and never paid for).
  const context = new AudioContext(), meter = context.createAnalyser(), wave = new Float32Array(meter.fftSize);
  context.createMediaStreamSource(stream).connect(meter);
  context.resume().catch(() => {});
  let loudest = 0, measured = false, kept = true, left = seconds;
  const listening = setInterval(() => {
    if (context.state !== "running") return;
    measured = true;
    meter.getFloatTimeDomainData(wave);
    loudest = Math.max(loudest, Math.sqrt(wave.reduce((n, x) => n + x * x, 0) / wave.length));
  }, 100);
  const stop = () => recorder.state !== "inactive" && recorder.stop();
  const clock = setInterval(() => (--left > 0 ? tick(left) : stop()), 1000);

  const sound = new Promise<{ file: Blob; silent: boolean } | null>((done) => {
    recorder.onstop = () => {
      clearInterval(listening);
      clearInterval(clock);
      stream.getTracks().forEach((t) => t.stop());
      context.close().catch(() => {});
      done(kept ? { file: new Blob(pieces, { type: recorder.mimeType }), silent: measured && loudest < 0.01 } : null);
    };
  });
  recorder.start();
  tick(seconds);
  return { stop, cancel: () => { kept = false; stop(); }, sound };
}
