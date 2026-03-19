import { createSignal, onCleanup } from "solid-js";

interface ConversionParams {
  imageBuffer: ArrayBuffer;
  maxWidth: null | number;
  quality: number;
  speed: number;
}

export function useAvifWorker() {
  const [progress, setProgress] = createSignal(0);
  const [worker] = createSignal<Worker>(() => {
    return new Worker(new URL("../workers/avif.worker.ts", import.meta.url), {
      type: "module",
    });
  });

  const convert = async (params: ConversionParams): Promise<Uint8Array> => {
    const id = Math.random().toString(36).slice(2, 9);
    const w = worker()();

    return new Promise((resolve, reject) => {
      const handleMessage = (e: MessageEvent) => {
        if (e.data.id !== id) return;

        if (e.data.type === "progress") {
          setProgress(e.data.progress);
        } else if (e.data.type === "complete") {
          w.removeEventListener("message", handleMessage);
          resolve(e.data.result as Uint8Array);
        } else if (e.data.type === "error") {
          w.removeEventListener("message", handleMessage);
          reject(new Error(e.data.error));
        }
      };

      w.addEventListener("message", handleMessage);

      // Send without transferables (copy)
      w.postMessage({ id, ...params });
    });
  };

  const terminate = () => {
    try {
      worker()()?.terminate();
    } catch  {
      // Ignore if already terminated
    }
  };

  onCleanup(terminate);

  return { convert, progress, terminate };
}

// Helper for lazy worker creation
function createWorker() {
  let w: null | Worker = null;
  return () => {
    if (!w) {
      w = new Worker(new URL("../workers/avif.worker.ts", import.meta.url), {
        type: "module",
      });
    }
    return w;
  };
}
