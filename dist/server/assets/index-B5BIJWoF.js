import { ssr, ssrHydrationKey, escape, createComponent, ssrAttribute, ssrStyleProperty } from "solid-js/web";
import { createSignal, onCleanup, createMemo, Show } from "solid-js";
function useAvifWorker() {
  const [progress, setProgress] = createSignal(0);
  const [worker] = createSignal(() => {
    return new Worker(new URL("../workers/avif.worker.ts", import.meta.url), {
      type: "module"
    });
  });
  const convert = async (params) => {
    const id = Math.random().toString(36).slice(2, 9);
    const w = worker()();
    return new Promise((resolve, reject) => {
      const handleMessage = (e) => {
        if (e.data.id !== id) return;
        if (e.data.type === "progress") {
          setProgress(e.data.progress);
        } else if (e.data.type === "complete") {
          w.removeEventListener("message", handleMessage);
          resolve(e.data.result);
        } else if (e.data.type === "error") {
          w.removeEventListener("message", handleMessage);
          reject(new Error(e.data.error));
        }
      };
      w.addEventListener("message", handleMessage);
      w.postMessage({ id, ...params });
    });
  };
  const terminate = () => {
    try {
      worker()()?.terminate();
    } catch {
    }
  };
  onCleanup(terminate);
  return { convert, progress, terminate };
}
var _tmpl$ = ["<div", ' class="bg-red-500/10 border border-red-500/30 text-red-200 px-4 py-3 rounded-lg">', "</div>"], _tmpl$2 = ["<img", ' alt="Original" class="w-full rounded-lg" loading="eager"', ">"], _tmpl$3 = ["<div", ' class="text-right"><span class="text-sm text-cyan-400 block">', '</span><span class="text-xs text-green-400">-<!--$-->', "<!--/-->%</span></div>"], _tmpl$4 = ["<div", ' class="flex-1 flex flex-col justify-center"><img alt="Converted" class="w-full rounded-lg mb-3"', '><a class="block w-full text-center py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-lg font-medium transition-colors"', ">Download</a></div>"], _tmpl$5 = ["<div", ' class="space-y-4"><!--$-->', '<!--/--><div class="bg-white/5 rounded-xl p-4 border border-white/10"><div class="grid md:grid-cols-3 gap-4"><div><label class="block text-sm text-gray-400 mb-1">Quality: <!--$-->', '<!--/-->%</label><input class="w-full accent-cyan-500" max="100" min="1" type="range"', '></div><div><label class="block text-sm text-gray-400 mb-1">Speed: <!--$-->', '<!--/--></label><input class="w-full accent-purple-500" max="10" min="0" type="range"', '></div><div><label class="block text-sm text-gray-400 mb-1">Max Width</label><input class="w-full px-3 py-1 bg-black/20 border border-white/10 rounded text-sm" placeholder="Original" type="number"', '></div></div></div><div class="grid md:grid-cols-2 gap-4"><div class="bg-white/5 rounded-xl p-4 border border-white/10"><div class="flex justify-between mb-2"><span class="text-sm font-medium text-gray-300">Original</span><span class="text-sm text-gray-500">', "</span></div><!--$-->", '<!--/--></div><div class="bg-white/5 rounded-xl p-4 border border-white/10 flex flex-col"><div class="flex justify-between mb-2"><span class="text-sm font-medium text-gray-300">AVIF</span><!--$-->', "<!--/--></div><!--$-->", '<!--/--></div></div><div class="flex justify-center"><button class="text-gray-400 hover:text-white text-sm px-4 py-2 rounded hover:bg-white/5 transition-colors">Convert Another</button></div></div>'], _tmpl$6 = ["<div", ' class="max-w-4xl mx-auto p-4"><div class="text-center mb-8"><h1 class="text-4xl md:text-5xl font-bold mb-4 bg-clip-text text-transparent bg-gradient-to-r from-cyan-400 to-purple-400">JPEG to AVIF Converter</h1><p class="text-gray-400">Web Worker powered • Non-blocking UI</p></div><!--$-->', "<!--/--></div>"], _tmpl$7 = ["<div", ' class="border-2 border-dashed border-white/20 rounded-2xl p-12 text-center hover:border-cyan-400/50 hover:bg-white/5 transition-colors cursor-pointer"><input accept="image/jpeg,image/jpg" class="hidden" id="fileInput" type="file"><div class="w-20 h-20 mx-auto mb-4 rounded-full bg-cyan-500/10 flex items-center justify-center"><svg class="w-10 h-10 text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"></path></svg></div><p class="text-xl text-gray-300 mb-2">Drop JPEG here or click to browse</p><p class="text-sm text-gray-500">Max <!--$-->', "<!--/--></p></div>"], _tmpl$8 = ["<div", ' class="w-full max-w-xs"><div class="w-full bg-gray-700 rounded-full h-2 mb-2"><div class="bg-cyan-500 h-2 rounded-full transition-all duration-200" style="', '"></div></div><p class="text-center text-sm text-gray-400"><!--$-->', '<!--/-->%</p><p class="text-center text-xs text-gray-500 mt-1">Processing in Web Worker...</p></div>'], _tmpl$9 = ["<div", ' class="flex-1 flex items-center justify-center min-h-[200px]">', "</div>"], _tmpl$0 = ["<button", ' class="px-6 py-3 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg font-medium transition-colors">Convert to AVIF</button>'];
const MAX_FILE_SIZE = 10 * 1024 * 1024;
function HomeComponent() {
  const [file, setFile] = createSignal(null);
  const [preview, setPreview] = createSignal(null);
  const [converting, setConverting] = createSignal(false);
  const [error, setError] = createSignal(null);
  const [result, setResult] = createSignal(null);
  const [quality, setQuality] = createSignal(45);
  const [speed, setSpeed] = createSignal(6);
  const [resizeWidth, setResizeWidth] = createSignal(null);
  const {
    progress,
    terminate
  } = useAvifWorker();
  const cleanup = () => {
    const res = result();
    if (res) URL.revokeObjectURL(res.url);
    const prev = preview();
    if (prev) URL.revokeObjectURL(prev);
    terminate();
  };
  onCleanup(cleanup);
  const formatBytes = (bytes) => {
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
    return Math.round((originalSize - newSize) / originalSize * 100);
  });
  return ssr(_tmpl$6, ssrHydrationKey(), escape(createComponent(Show, {
    get fallback() {
      return ssr(_tmpl$7, ssrHydrationKey(), escape(formatBytes(MAX_FILE_SIZE)));
    },
    get when() {
      return file();
    },
    get children() {
      return ssr(_tmpl$5, ssrHydrationKey(), escape(createComponent(Show, {
        get when() {
          return error();
        },
        get children() {
          return ssr(_tmpl$, ssrHydrationKey(), escape(error()));
        }
      })), escape(quality()), ssrAttribute("value", escape(quality(), true), false), escape(speed()), ssrAttribute("value", escape(speed(), true), false), ssrAttribute("value", escape(resizeWidth(), true) || "", false), escape(formatBytes(file().size)), escape(createComponent(Show, {
        get when() {
          return preview();
        },
        get children() {
          return ssr(_tmpl$2, ssrHydrationKey(), ssrAttribute("src", escape(preview(), true), false));
        }
      })), escape(createComponent(Show, {
        get when() {
          return result();
        },
        get children() {
          return ssr(_tmpl$3, ssrHydrationKey(), escape(formatBytes(result().size)), escape(compressionRatio()));
        }
      })), escape(createComponent(Show, {
        get fallback() {
          return ssr(_tmpl$9, ssrHydrationKey(), escape(createComponent(Show, {
            get fallback() {
              return ssr(_tmpl$0, ssrHydrationKey());
            },
            get when() {
              return converting();
            },
            get children() {
              return ssr(_tmpl$8, ssrHydrationKey(), ssrStyleProperty("width:", `${escape(progress(), true)}%`), escape(progress()));
            }
          })));
        },
        get when() {
          return result();
        },
        get children() {
          return ssr(_tmpl$4, ssrHydrationKey(), ssrAttribute("src", escape(result().url, true), false), ssrAttribute("download", escape(file().name.replace(/\.(jpg|jpeg)$/i, ".avif"), true), false) + ssrAttribute("href", escape(result().url, true), false));
        }
      })));
    }
  })));
}
export {
  HomeComponent as component
};
