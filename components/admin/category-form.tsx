"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";

import { FieldError, FormFeedback } from "@/components/admin/form-feedback";
import { ImageField, hayImagenPreparandose } from "@/components/admin/image-field";
import { createCategory, updateCategory } from "@/lib/actions/categories";
import type { Category } from "@/lib/database.types";

export function CategoryForm({
  category,
  onDone,
}: {
  category?: Category;
  onDone?: () => void;
}) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const editing = Boolean(category);

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (hayImagenPreparandose(event.currentTarget)) {
      setError("Espera un momento: la imagen todavía se está preparando.");
      return;
    }
    const formData = new FormData(event.currentTarget);

    setError(null);
    setOk(null);
    setFieldErrors({});

    startTransition(async () => {
      let result;
      try {
        result = category
          ? await updateCategory(category.id, formData)
          : await createCategory(formData);
      } catch {
        setError("No se pudo guardar. Revisa la conexión e inténtalo de nuevo; si adjuntaste una imagen, prueba con una más ligera.");
        return;
      }

      if (!result.ok) {
        setError(result.error);
        setFieldErrors(result.fieldErrors ?? {});
        return;
      }

      setOk(editing ? "Cambios guardados." : "Categoría creada.");
      if (!editing) formRef.current?.reset();
      router.refresh();
      onDone?.();
    });
  }

  return (
    <form ref={formRef} onSubmit={onSubmit} className="flex flex-col gap-5" noValidate>
      <FormFeedback error={error} success={ok} />

      <div>
        <label htmlFor="name" className="label block text-ink-3">
          Nombre de la categoría
        </label>
        <input
          id="name"
          name="name"
          type="text"
          required
          maxLength={80}
          defaultValue={category?.name ?? ""}
          aria-invalid={Boolean(fieldErrors.name)}
          className="field mt-2"
          placeholder="Zona húmeda"
        />
        <FieldError message={fieldErrors.name} />
      </div>

      <div>
        <label htmlFor="description" className="label block text-ink-3">
          Descripción <span className="normal-case tracking-normal">(opcional)</span>
        </label>
        <textarea
          id="description"
          name="description"
          rows={3}
          maxLength={600}
          defaultValue={category?.description ?? ""}
          aria-invalid={Boolean(fieldErrors.description)}
          className="field mt-2 resize-y"
          placeholder="Qué tipo de artículos agrupa esta categoría."
        />
        <FieldError message={fieldErrors.description} />
      </div>

      <ImageField
        currentUrl={category?.image_url}
        error={fieldErrors.image}
        label="Imagen de portada"
        hint="Se muestra junto al nombre en la página de inicio. JPG, PNG o WEBP; si pesa mucho se reduce sola."
      />

      <div className="flex flex-wrap gap-3 pt-2">
        <button type="submit" className="btn btn-primary" disabled={pending}>
          {pending ? "Guardando…" : editing ? "Guardar cambios" : "Crear categoría"}
        </button>
        {editing && (
          <Link href="/admin/categorias" className="btn btn-secondary">
            Volver
          </Link>
        )}
      </div>
    </form>
  );
}
