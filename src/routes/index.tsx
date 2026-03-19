import { createFileRoute } from "@tanstack/solid-router";
import { createMemo, createSignal, onCleanup, Show } from "solid-js";

import { useAvifWorker } from "../hooks/useAvifWorker";

export const Route = createFileRoute("/")({
  component: HomeComponent,
});

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB limit
const MAX_DIMENSIONS = 4096; // Prevent OOM

function HomeComponent() {
  const [file, setFile] = createSignal<File | null>(null);
  const [preview, setPreview] = createSignal<null | string>(null);
  const [converting, setConverting] = createSignal(false);
  const [error, setError] = createSignal<null | string>(null);
  const [result, setResult] = createSignal<{
    quality: number;
    size: number;
    speed: number;
    url: string;
  } | null>(null);

  const [quality, setQuality] = createSignal(45);
  const [speed, setSpeed] = createSignal(6);
  const [resizeWidth, setResizeWidth] = createSignal<null | number>(null);

  const { convert, progress, terminate } = useAvifWorker();

  // Cleanup object URLs to prevent memory leaks
  const cleanup = () => {
    const res = result();
    if (res) URL.revokeObjectURL(res.url);
    const prev = preview();
    if (prev) URL.revokeObjectURL(prev);
    terminate();
  };

  onCleanup(cleanup);

  const handleFile = async (selectedFile: File) => {
    // Validate file size
    if (selectedFile.size > MAX_FILE_SIZE) {
      setError(`File too large. Max size: ${formatBytes(MAX_FILE_SIZE)}`);
      return;
    }

    // Validate image dimensions before loading into memory
    const img = new Image();
    const objectUrl = URL.createObjectURL(selectedFile);

    img.onload = () => {
      if (img.width > MAX_DIMENSIONS || img.height > MAX_DIMENSIONS) {
        setError(
          `Image too large. Max dimensions: ${MAX_DIMENSIONS}x${MAX_DIMENSIONS}`,
        );
        URL.revokeObjectURL(objectUrl);
        return;
      }

      setFile(selectedFile);
      setError(null);
      setResult(null);
      setPreview(objectUrl);
    };

    img.onerror = () => {
      setError("Invalid image file");
      URL.revokeObjectURL(objectUrl);
    };

    img.src = objectUrl;
  };

  const handleDrop = (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const droppedFile = e.dataTransfer?.files[0];
    if (
      droppedFile?.type === "image/jpeg" ||
      droppedFile?.type === "image/jpg"
    ) {
      handleFile(droppedFile);
    } else {
      setError("Please drop a JPEG file");
    }
  };

  const handleFileInput = (e: Event) => {
    const target = e.target as HTMLInputElement;
    const selectedFile = target.files?.[0];
    if (selectedFile) handleFile(selectedFile);
  };

  const convertToAvif = async () => {
    const _file = file();
    if (!_file) return;

    setConverting(true);
    setError(null);

    // Revoke previous result to free memory
    const prevResult = result();
    if (prevResult) URL.revokeObjectURL(prevResult.url);
    setResult(null);

    try {
      // Read file in worker-transferable format
      const arrayBuffer = await _file.arrayBuffer();

      // Run heavy computation in Web Worker (non-blocking)
      const avifBytes = await convert({
        imageBuffer: arrayBuffer,
        maxWidth: resizeWidth(),
        quality: quality(),
        speed: speed(),
      });

      // Create blob URL from result
      const blob = new Blob([avifBytes], { type: "image/avif" });
      const url = URL.createObjectURL(blob);

      setResult({
        quality: quality(),
        size: blob.size,
        speed: speed(),
        url,
      });
    } catch (err) {
      console.error(err);
      setError("Conversion failed: " + (err as Error).message);
    } finally {
      setConverting(false);
    }
  };

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  const compressionRatio = createMemo(() => {
    const originalSize = file()?.size || 0;
    const newSize = result()?.size || 0;
    if (originalSize === 0 || newSize === 0) return 0;
    return Math.round(((originalSize - newSize) / originalSize) * 100);
  });

  return (
    <div class="max-w-4xl mx-auto p-4">
      <div class="text-center mb-8">
        <h1 class="text-4xl md:text-5xl font-bold mb-4 bg-clip-text text-transparent bg-gradient-to-r from-cyan-400 to-purple-400">
          JPEG to AVIF Converter
        </h1>
        <p class="text-gray-400">Web Worker powered • Non-blocking UI</p>
      </div>

      <Show
        fallback={
          <div
            class="border-2 border-dashed border-white/20 rounded-2xl p-12 text-center hover:border-cyan-400/50 hover:bg-white/5 transition-colors cursor-pointer"
            onClick={() => document.getElementById("fileInput")?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
            onDrop={handleDrop}
          >
            <input
              accept="image/jpeg,image/jpg"
              class="hidden"
              id="fileInput"
              onChange={handleFileInput}
              type="file"
            />
            <div class="w-20 h-20 mx-auto mb-4 rounded-full bg-cyan-500/10 flex items-center justify-center">
              <svg
                class="w-10 h-10 text-cyan-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                />
              </svg>
            </div>
            <p class="text-xl text-gray-300 mb-2">
              Drop JPEG here or click to browse
            </p>
            <p class="text-sm text-gray-500">
              Max {formatBytes(MAX_FILE_SIZE)}
            </p>
          </div>
        }
        when={file()}
      >
        <div class="space-y-4">
          <Show when={error()}>
            <div class="bg-red-500/10 border border-red-500/30 text-red-200 px-4 py-3 rounded-lg">
              {error()}
            </div>
          </Show>

          {/* Settings */}
          <div class="bg-white/5 rounded-xl p-4 border border-white/10">
            <div class="grid md:grid-cols-3 gap-4">
              <div>
                <label class="block text-sm text-gray-400 mb-1">
                  Quality: {quality()}%
                </label>
                <input
                  class="w-full accent-cyan-500"
                  max="100"
                  min="1"
                  onInput={(e) => setQuality(parseInt(e.currentTarget.value))}
                  type="range"
                  value={quality()}
                />
              </div>
              <div>
                <label class="block text-sm text-gray-400 mb-1">
                  Speed: {speed()}
                </label>
                <input
                  class="w-full accent-purple-500"
                  max="10"
                  min="0"
                  onInput={(e) => setSpeed(parseInt(e.currentTarget.value))}
                  type="range"
                  value={speed()}
                />
              </div>
              <div>
                <label class="block text-sm text-gray-400 mb-1">
                  Max Width
                </label>
                <input
                  class="w-full px-3 py-1 bg-black/20 border border-white/10 rounded text-sm"
                  onInput={(e) =>
                    setResizeWidth(
                      e.currentTarget.value
                        ? parseInt(e.currentTarget.value)
                        : null,
                    )
                  }
                  placeholder="Original"
                  type="number"
                  value={resizeWidth() || ""}
                />
              </div>
            </div>
          </div>

          <div class="grid md:grid-cols-2 gap-4">
            {/* Original */}
            <div class="bg-white/5 rounded-xl p-4 border border-white/10">
              <div class="flex justify-between mb-2">
                <span class="text-sm font-medium text-gray-300">Original</span>
                <span class="text-sm text-gray-500">
                  {formatBytes(file()!.size)}
                </span>
              </div>
              <Show when={preview()}>
                <img
                  alt="Original"
                  class="w-full rounded-lg"
                  loading="eager"
                  src={preview()!}
                />
              </Show>
            </div>

            {/* Result */}
            <div class="bg-white/5 rounded-xl p-4 border border-white/10 flex flex-col">
              <div class="flex justify-between mb-2">
                <span class="text-sm font-medium text-gray-300">AVIF</span>
                <Show when={result()}>
                  <div class="text-right">
                    <span class="text-sm text-cyan-400 block">
                      {formatBytes(result()!.size)}
                    </span>
                    <span class="text-xs text-green-400">
                      -{compressionRatio()}%
                    </span>
                  </div>
                </Show>
              </div>

              <Show
                fallback={
                  <div class="flex-1 flex items-center justify-center min-h-[200px]">
                    <Show
                      fallback={
                        <button
                          class="px-6 py-3 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg font-medium transition-colors"
                          onClick={convertToAvif}
                        >
                          Convert to AVIF
                        </button>
                      }
                      when={converting()}
                    >
                      <div class="w-full max-w-xs">
                        <div class="w-full bg-gray-700 rounded-full h-2 mb-2">
                          <div
                            class="bg-cyan-500 h-2 rounded-full transition-all duration-200"
                            style={{ width: `${progress()}%` }}
                          />
                        </div>
                        <p class="text-center text-sm text-gray-400">
                          {progress()}%
                        </p>
                        <p class="text-center text-xs text-gray-500 mt-1">
                          Processing in Web Worker...
                        </p>
                      </div>
                    </Show>
                  </div>
                }
                when={result()}
              >
                <div class="flex-1 flex flex-col justify-center">
                  <img
                    alt="Converted"
                    class="w-full rounded-lg mb-3"
                    src={result()!.url}
                  />
                  <a
                    class="block w-full text-center py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-lg font-medium transition-colors"
                    download={file()!.name.replace(/\.(jpg|jpeg)$/i, ".avif")}
                    href={result()!.url}
                  >
                    Download
                  </a>
                </div>
              </Show>
            </div>
          </div>

          <div class="flex justify-center">
            <button
              class="text-gray-400 hover:text-white text-sm px-4 py-2 rounded hover:bg-white/5 transition-colors"
              onClick={() => {
                cleanup();
                setFile(null);
                setPreview(null);
                setResult(null);
                setError(null);
              }}
            >
              Convert Another
            </button>
          </div>
        </div>
      </Show>
    </div>
  );
}
