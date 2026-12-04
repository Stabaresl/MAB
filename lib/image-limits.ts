/**
 * Límites de subida de imágenes.
 *
 * Viven en su propio archivo, sin `server-only`, porque los necesitan las dos
 * orillas: el navegador para reducir la imagen antes de enviarla, y el servidor
 * para rechazar de verdad. Un único sitio donde cambiarlos evita que el aviso
 * del navegador y la comprobación real se separen.
 */

/**
 * Tamaño máximo del archivo que llega al servidor (ya reducido por el
 * navegador). Lo que manda es el `bodySizeLimit` de 4 MB de `next.config.ts` y
 * los 4,5 MB por petición de Vercel; el bucket admite 5 MB, que queda como red
 * de seguridad por debajo.
 */
export const MAX_UPLOAD_BYTES = 3 * 1024 * 1024;
/** Tamaño máximo del original que el navegador acepta procesar: evita decodificar monstruos que agotan la memoria del móvil. */
export const MAX_SOURCE_BYTES = 30 * 1024 * 1024;
/** Por debajo de este peso el archivo se envía tal cual. */
export const COMPRESS_ABOVE_BYTES = 1 * 1024 * 1024;
/** Lado mayor tras la reducción en el navegador (holgura sobre los 1200 px del servidor). */
export const CLIENT_MAX_DIMENSION = 2000;
export const ACCEPTED_MIME = ["image/jpeg", "image/png", "image/webp"] as const;
export const ACCEPTED_EXTENSIONS = ".jpg,.jpeg,.png,.webp";
export const MIN_DIMENSION = 200; // px por lado

export type AcceptedMime = (typeof ACCEPTED_MIME)[number];

/** "3 MB" si es entero; si no, con un decimal ("4.2 MB"). */
export function megas(bytes: number): string {
  const mb = bytes / 1024 / 1024;
  return Number.isInteger(mb) ? `${mb} MB` : `${mb.toFixed(1)} MB`;
}
