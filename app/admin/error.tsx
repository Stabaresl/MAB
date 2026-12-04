"use client";

import Link from "next/link";

/**
 * Red de seguridad del panel: un fallo inesperado en una pantalla muestra esto
 * en vez de la pantalla blanca de «Application error». El `digest` es lo único
 * que permite localizar el fallo en los registros del servidor.
 */
export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-[560px] px-6 py-20">
      <div className="rounded-lg border border-line bg-canvas p-10 text-center">
        <h1 className="text-[clamp(1.6rem,5vw,2rem)] leading-tight text-ink">
          Algo falló en esta pantalla
        </h1>
        <p className="mt-3 text-[15px] text-ink-3">
          Lo que ya estaba guardado no se ha perdido. Puedes intentarlo de nuevo; si se repite,
          comparte este código con soporte:
        </p>
        {error.digest && <p className="mt-2 font-mono text-[13px] text-ink-2">{error.digest}</p>}
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={reset} className="btn btn-primary">
            Reintentar
          </button>
          <Link href="/admin" className="btn btn-secondary">
            Volver al panel
          </Link>
        </div>
      </div>
    </div>
  );
}
