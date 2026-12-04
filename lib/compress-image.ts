/**
 * Reducción de imágenes en el navegador, antes de enviarlas.
 *
 * Existe por los límites de transporte: Next corta el cuerpo de una Server
 * Action y Vercel corta en 4,5 MB por petición, y una foto de móvil pesa entre
 * 2 y 8 MB. Como el servidor reescala igualmente a 1200 px con sharp
 * (`lib/images.ts`), enviar el original de 12 MP no aporta nada.
 *
 * Esto es solo comodidad y ahorro de red: la validación real sigue siendo la
 * del servidor, que mira los bytes del archivo y no se fía de lo que haga o
 * diga el navegador.
 */

import {
  CLIENT_MAX_DIMENSION,
  COMPRESS_ABOVE_BYTES,
  MAX_SOURCE_BYTES,
  MAX_UPLOAD_BYTES,
  megas,
} from "@/lib/image-limits";

export type PreparedImage = { ok: true; file: File } | { ok: false; error: string };

const INTENTOS = [
  { max: CLIENT_MAX_DIMENSION, q: 0.85 },
  { max: 1600, q: 0.8 },
  { max: 1200, q: 0.75 },
];

const EXTENSION: Record<string, string> = {
  "image/webp": ".webp",
  "image/png": ".png",
  "image/jpeg": ".jpg",
};

function aBlob(canvas: HTMLCanvasElement, type: string, q: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, q));
}

export async function prepararImagen(file: File): Promise<PreparedImage> {
  if (file.size > MAX_SOURCE_BYTES) {
    return {
      ok: false,
      error: `La imagen pesa ${megas(file.size)} y el máximo que se puede procesar son ${megas(MAX_SOURCE_BYTES)}.`,
    };
  }

  if (file.size <= COMPRESS_ABOVE_BYTES) return { ok: true, file };

  let bitmap: ImageBitmap;
  try {
    // "from-image" respeta la orientación EXIF de las fotos de móvil.
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    if (file.size <= MAX_UPLOAD_BYTES) return { ok: true, file };
    return {
      ok: false,
      error: "El navegador no pudo leer la imagen. Prueba a guardarla como JPG o PNG.",
    };
  }

  try {
    const esPng = file.type === "image/png";
    const nombreBase = file.name.replace(/\.[^.]+$/, "") || "imagen";
    let ultimoPeso = file.size;

    for (const { max, q } of INTENTOS) {
      const escala = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas"); // no OffscreenCanvas, por Safari
      canvas.width = Math.max(1, Math.round(bitmap.width * escala));
      canvas.height = Math.max(1, Math.round(bitmap.height * escala));

      const ctx = canvas.getContext("2d");
      if (!ctx) break;
      ctx.imageSmoothingQuality = "high";
      // Sin pintar fondo: los PNG recortados de producto deben conservar la transparencia.
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

      let blob = await aBlob(canvas, "image/webp", q);
      if (!blob || blob.type !== "image/webp") {
        // Safari antiguo no codifica WebP.
        blob = await aBlob(canvas, esPng ? "image/png" : "image/jpeg", q);
      }
      if (!blob) continue;

      ultimoPeso = blob.size;
      if (blob.size > MAX_UPLOAD_BYTES) continue;

      // Reducir no siempre pesa menos: si el original ya cabía, se queda.
      if (blob.size > file.size && file.size <= MAX_UPLOAD_BYTES) return { ok: true, file };

      return {
        ok: true,
        file: new File([blob], nombreBase + (EXTENSION[blob.type] ?? ".jpg"), {
          type: blob.type,
          lastModified: Date.now(),
        }),
      };
    }

    return {
      ok: false,
      error: `La imagen sigue pesando ${megas(ultimoPeso)} después de reducirla; el máximo son ${megas(MAX_UPLOAD_BYTES)}. Usa una versión más ligera.`,
    };
  } finally {
    bitmap.close();
  }
}
