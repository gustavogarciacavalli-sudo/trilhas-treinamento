"use client";

import * as React from "react";
import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";

interface ImageUploadFieldProps {
  folder: "trails" | "courses";
  currentUrl: string | null | undefined;
  onUploaded: (publicUrl: string | null) => void;
  label?: string;
}

/**
 * Componente reutilizável para o Admin enviar capas de Trilhas e Cursos ao Supabase Storage (bucket course-media).
 */
export function ImageUploadField({
  folder,
  currentUrl,
  onUploaded,
  label = "Imagem de capa",
}: ImageUploadFieldProps) {
  const inputRef = React.useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = React.useState(false);

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Selecione um arquivo de imagem (PNG, JPG ou WebP).");
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      toast.error("A imagem deve ter no máximo 4 MB.");
      return;
    }

    setUploading(true);
    try {
      const supabase = createClient();
      const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const filePath = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from("course-media")
        .upload(filePath, file, { upsert: true });

      if (uploadError) {
        throw uploadError;
      }

      const { data } = supabase.storage
        .from("course-media")
        .getPublicUrl(filePath);

      onUploaded(data.publicUrl);
      toast.success("Imagem enviada com sucesso!");
    } catch {
      toast.error("Não foi possível enviar a imagem. Verifique sua permissão de administrador.");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className="space-y-2.5">
      <p className="text-sm font-medium text-foreground">{label}</p>
      <div className="flex flex-wrap items-center gap-3">
        {currentUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={currentUrl}
            alt="Pré-visualização da capa"
            className="h-16 w-28 rounded-lg border border-border object-cover"
          />
        )}

        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={handleFileChange}
          className="hidden"
        />

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
        >
          {uploading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Enviando...
            </>
          ) : (
            <>
              <ImagePlus className="h-4 w-4" />
              {currentUrl ? "Trocar foto" : "Enviar foto"}
            </>
          )}
        </Button>

        {currentUrl && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onUploaded(null)}
            className="text-destructive hover:text-destructive"
          >
            <Trash2 className="h-4 w-4" />
            Remover
          </Button>
        )}
      </div>
    </div>
  );
}
