import { authFetch } from "@/lib/auth-fetch";

/** PCM chunks can split a 16-bit sample across network packets. */
export class PcmDecoder {
  private remainder = new Uint8Array(0);

  decode(chunk: Uint8Array): Float32Array {
    const bytes = new Uint8Array(this.remainder.length + chunk.length);
    bytes.set(this.remainder);
    bytes.set(chunk, this.remainder.length);
    const count = Math.floor(bytes.length / 2);
    const samples = new Float32Array(count);
    const view = new DataView(bytes.buffer);
    for (let i = 0; i < count; i++) samples[i] = view.getInt16(i * 2, true) / 32768;
    this.remainder = bytes.slice(count * 2);
    return samples;
  }

  get incomplete() { return this.remainder.length !== 0; }
}

/** Created inside the click handler to unlock audio on iPad/Safari before fetching. */
export function createVoicePlayer() {
  const context = new AudioContext();
  const resumed = context.resume();
  // Handle rejection immediately, even if stop is pressed before play awaits it.
  void resumed.catch(() => {});
  const controller = new AbortController();
  const nodes = new Set<AudioBufferSourceNode>();
  let stopped = false;
  let nextTime = 0;

  const stop = () => {
    if (stopped) return;
    stopped = true;
    controller.abort();
    for (const node of nodes) { node.stop(); node.disconnect(); }
    nodes.clear();
    void context.close().catch(() => {});
  };
  const check = () => {
    if (stopped) throw new DOMException("Stopped", "AbortError");
  };
  const wait = async () => {
    await new Promise((resolve) => setTimeout(resolve, 30));
    check();
  };

  return {
    stop,
    async play(text: string, onStarted: () => void) {
      let reader: ReadableStreamDefaultReader<Uint8Array> | undefined;
      try {
        await resumed;
        check();
        const response = await authFetch("/api/tts", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ text, stream: true }),
          signal: controller.signal,
        });
        if (!response.ok) throw new Error(await response.text());
        const rate = Number(response.headers.get("x-audio-sample-rate"));
        if (!response.body || ![24000, 48000].includes(rate) ||
            !response.headers.get("content-type")?.includes("audio/pcm")) {
          throw new Error("invalid_audio");
        }
        reader = response.body.getReader();
        const decoder = new PcmDecoder();
        let started = false;
        while (true) {
          check();
          // Keep a bounded queue while preserving the provider's original chunk order.
          while (nextTime - context.currentTime > 2) await wait();
          const { done, value } = await reader.read();
          check();
          if (done) break;
          const samples = decoder.decode(value);
          if (!samples.length) continue;
          const buffer = context.createBuffer(1, samples.length, rate);
          buffer.getChannelData(0).set(samples);
          const node = context.createBufferSource();
          node.buffer = buffer;
          node.connect(context.destination);
          nodes.add(node);
          node.onended = () => { nodes.delete(node); node.disconnect(); };
          nextTime = Math.max(nextTime, context.currentTime + 0.08);
          node.start(nextTime);
          nextTime += buffer.duration;
          if (!started) { started = true; onStarted(); }
        }
        if (!started || decoder.incomplete) throw new Error("invalid_audio");
        // Network completion is not playback completion.
        while (context.currentTime < nextTime) await wait();
      } finally {
        if (reader) { await reader.cancel().catch(() => {}); reader.releaseLock(); }
        stop();
      }
    },
  };
}

export type VoicePlayer = ReturnType<typeof createVoicePlayer>;