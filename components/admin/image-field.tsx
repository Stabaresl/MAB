"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

import { prepararImagen } from "@/lib/compress-image";
import { ACCEPTED_EXTENSIONS } from "@/lib/image-limits";
import { FieldError } from "@/components/admin/form-feedback";

/**
 * Campo de imagen con vista previa.
 *
 * Al elegir un archivo se reduce en el navegador (`prepararImagen`) y la versión
 * ligera sustituye al original dentro del propio `<input>`, de modo que los
 * formularios siguen haciendo `new FormData(form)` sin saber nada de esto. La
 * validación que cuenta ocurre en el servidor, que además mira los bytes reales
 * del archivo y no se fía de la extensión.
 */

/**
 * Indica si algún campo de imagen del formulario sigue reduciendo su archivo.
 * Los formularios lo consultan al enviar: si no, viajaría el input vacío.
 */
export function hayImagenPreparandose(form: HTMLFormElement): boolean {
  return form.querySelector('[data-procesando="true"]') !== null;
}

export function ImageField({
  name = "image",
  currentUrl,
  error,
  label = "Imagen",
  hint,
  onPreview,
}: {
  name?: string;
  currentUrl?: string | null;
  error?: string;
  label?: string;
  hint?: string;
  /**
   * Avisa de la imagen elegida, para quien necesite enseñarla en otro sitio.
   * Lo usa la vista previa de las reseñas: sin esto, la tarjeta del panel
   * mostraba el texto nuevo con la foto vieja.
   */
  onPreview?: (url: string | null) => void;
}) {
  const [preview, setPreview] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [procesando, setProcesando] = useState(false);
  // El error que devolvió el servidor deja de valer en cuanto el administrador
  // elige otro archivo: si no, el aviso del envío anterior tapa el del archivo
  // nuevo y parece que no pasa nada al cambiarlo.
  const [replaced, setReplaced] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  // Cuenta las selecciones para descartar el resultado de una que ya quedó vieja.
  const seleccion = useRef(0);
  // Solo las URL blob que creó este componente; `currentUrl` nunca se revoca.
  const blobUrl = useRef<string | null>(null);

  const shown = preview ?? currentUrl ?? null;
  const shownError = replaced ? localError : (error ?? localError);

  useEffect(
    () => () => {
      if (blobUrl.current) URL.revokeObjectURL(blobUrl.current);
    },
    [],
  );

  function soltarBlob() {
    if (blobUrl.current) {
      URL.revokeObjectURL(blobUrl.current);
      blobUrl.current = null;
    }
  }

  async function onChange(event: React.ChangeEvent<HTMLInputElement>) {
    const input = event.target;
    const file = input.files?.[0];
    const turno = ++seleccion.current;

    setLocalError(null);
    setReplaced(true);
    soltarBlob();

    if (!file) {
      setProcesando(false);
      setPreview(null);
      onPreview?.(null);
      return;
    }

    // Se vacía en el acto: si alguien envía mientras se prepara, no debe viajar
    // el original pesado.
    input.value = "";
    setPreview(null);
    onPreview?.(null);
    setProcesando(true);

    const result = await prepararImagen(file);
    if (turno !== seleccion.current) return;
    setProcesando(false);

    if (!result.ok) {
      setLocalError(result.error);
      setPreview(null);
      onPreview?.(null);
      return;
    }

    if (inputRef.current) {
      const dt = new DataTransfer();
      dt.items.add(result.file);
      inputRef.current.files = dt.files;
    }

    const url = URL.createObjectURL(result.file);
    blobUrl.current = url;
    setPreview(url);
    onPreview?.(url);
  }

  function clear() {
    seleccion.current++;
    soltarBlob();
    setProcesando(false);
    setPreview(null);
    setLocalError(null);
    setReplaced(true);
    onPreview?.(null);
    if (inputRef.current) inputRef.current.value = "";
  }

  return (
    <div>
      <label htmlFor={name} className="label block text-ink-3">
        {label}
      </label>

      <div className="mt-3 flex flex-wrap items-start gap-5">
        <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-md border border-line bg-paper">
          {shown ? (
            // Es una URL temporal de blob o una de Supabase; `unoptimized` evita
            // que next/image intente procesar una previsualización local.
            <Image
              src={shown}
              alt=""
              fill
              unoptimized
              sizes="112px"
              className="object-contain p-2"
            />
          ) : (
            <span className="flex h-full items-center justify-center text-center text-[12px] text-ink-3">
              Sin
              <br />
              imagen
            </span>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <input
            ref={inputRef}
            id={name}
            name={name}
            type="file"
            accept={ACCEPTED_EXTENSIONS}
            onChange={onChange}
            aria-invalid={Boolean(shownError)}
            data-procesando={procesando ? "true" : undefined}
            className="block w-full text-[14px] text-ink-2 file:mr-4 file:min-h-11 file:cursor-pointer file:rounded-md file:border-0 file:bg-paper-2 file:px-4 file:font-semibold file:text-ink hover:file:bg-line-2"
          />
          <p className="mt-2 text-[13px] text-ink-3">
            {hint ??
              "JPG, PNG o WEBP. Si la foto pesa mucho se reduce sola antes de subirla; al guardar se convierte a WebP."}
          </p>
          {procesando && (
            <p aria-live="polite" className="mt-2 text-[13px] text-ink-3">
              Preparando la imagen…
            </p>
          )}
          {preview && (
            <button
              type="button"
              onClick={clear}
              className="mt-2 text-[13px] text-accent-ink underline underline-offset-4 hover:text-accent"
            >
              Quitar la imagen elegida
            </button>
          )}
          <FieldError message={shownError ?? undefined} />
        </div>
      </div>
    </div>
  );
}
