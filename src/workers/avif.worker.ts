import { encode as encodeAvif } from "@jsquash/avif";
import { decode as decodeJpeg } from "@jsquash/jpeg";

self.onmessage = async (e) => {
  const { id, imageBuffer, maxWidth, quality, speed } = e.data;

  try {
    // Validate input
    if (!imageBuffer || imageBuffer.byteLength === 0) {
      throw new Error("Empty image buffer");
    }

    self.postMessage({ id, progress: 20, type: "progress" });

    // Decode JPEG
    const imageData = await decodeJpeg(new Uint8Array(imageBuffer));
    console.log(`[Worker] Decoded: ${imageData.width}x${imageData.height}`);

    if (!imageData.data || imageData.data.length === 0) {
      throw new Error("Failed to decode JPEG - empty data");
    }

    self.postMessage({ id, progress: 50, type: "progress" });

    // Resize if needed
    let processedImageData = imageData;
    if (maxWidth && maxWidth > 0 && maxWidth < imageData.width) {
      const ratio = maxWidth / imageData.width;
      const newHeight = Math.round(imageData.height * ratio);

      const canvas = new OffscreenCanvas(maxWidth, newHeight);
      const ctx = canvas.getContext("2d", { alpha: false });

      if (ctx) {
        // Put original data to temp canvas
        const tempCanvas = new OffscreenCanvas(
          imageData.width,
          imageData.height,
        );
        const tempCtx = tempCanvas.getContext("2d");
        if (tempCtx) {
          tempCtx.putImageData(imageData, 0, 0);
          ctx.drawImage(tempCanvas, 0, 0, maxWidth, newHeight);
          processedImageData = ctx.getImageData(0, 0, maxWidth, newHeight);
        }
      }
    }

    self.postMessage({ id, progress: 70, type: "progress" });

    // Encode AVIF
    console.log(
      `[Worker] Encoding AVIF with quality=${quality}, speed=${speed}`,
    );
    const avifBytes = await encodeAvif(processedImageData, { quality, speed });

    // VALIDATION: Check if encoding actually produced data
    if (!avifBytes || avifBytes.byteLength === 0) {
      throw new Error("AVIF encoding produced empty file");
    }

    // Check AVIF signature (should start with 'avif' box or ftyp)
    const signature = new TextDecoder().decode(avifBytes.slice(4, 8));
    console.log(
      `[Worker] AVIF signature: ${signature}, size: ${avifBytes.byteLength} bytes`,
    );

    // Alternative check: valid AVIF starts with box size + 'ftyp'
    const isValidAvif =
      avifBytes[4] === 0x66 &&
      avifBytes[5] === 0x74 &&
      avifBytes[6] === 0x79 &&
      avifBytes[7] === 0x70;

    if (!isValidAvif) {
      console.warn(
        "[Worker] Warning: AVIF signature looks invalid. First 16 bytes:",
        Array.from(avifBytes.slice(0, 16))
          .map((b) => b.toString(16).padStart(2, "0"))
          .join(" "),
      );
    }

    self.postMessage({ id, progress: 90, type: "progress" });

    // Send result (copy, don't transfer to avoid corruption)
    self.postMessage({
      id,
      originalSize: imageBuffer.byteLength,
      result: avifBytes,
      type: "complete",
    });
  } catch (error) {
    console.error("[Worker] Error:", error);
    self.postMessage({
      error: error instanceof Error ? error.message : String(error),
      id,
      type: "error",
    });
  }
};

export {};
