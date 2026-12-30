"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { FileText, Loader2, Paperclip, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import {
  addLessonAttachmentAction,
  deleteLessonAttachmentAction,
} from "@/actions/admin";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Lesson, LessonAttachment } from "@/types/database";

interface LessonAttachmentsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  lesson: Lesson | null;
  attachments: LessonAttachment[];
}

export function LessonAttachmentsDialog({
  open,
  onOpenChange,
  lesson,
  attachments,
}: LessonAttachmentsDialogProps) {
  const router = useRouter();
  const fileRef = React.useRef<HTMLInputElement | null>(null);
  const [title, setTitle] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !lesson) return;
    if (file.size > 15 * 1024 * 1024) {
      toast.error("O arquivo deve ter no máximo 15 MB.");
      return;
    }

    setBusy(true);
    try {
      const supabase = createClient();
      const ext = file.name.split(".").pop()?.toLowerCase() || "pdf";
      const filePath = `${lesson.id}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;

      const { error: upErr } = await supabase.storage
        .from("lesson-attachments")
        .upload(filePath, file, { upsert: true });
      if (upErr) throw upErr;

      const { data } = supabase.storage
        .from("lesson-attachments")
        .getPublicUrl(filePath);

      const res = await addLessonAttachmentAction({
        lesson_id: lesson.id,
        title: title.trim() || file.name,
        file_url: data.publicUrl,
        file_type: ext,
      });

      if (res.error) {
        toast.error(res.error);
        return;
      }

      toast.success("Material anexado à aula!");
      setTitle("");
      router.refresh();
    } catch {
      toast.error(
        "Não foi possível enviar o arquivo. Confirme se a migration 0006 foi executada no Supabase."
      );
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function handleDelete(attId: string) {
    if (!window.confirm("Remover este anexo da aula?")) return;
    setBusy(true);
    const res = await deleteLessonAttachmentAction(attId);
    setBusy(false);
    if (res.error) toast.error(res.error);
    else {
      toast.success("Anexo removido.");
      router.refresh();
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Paperclip className="h-5 w-5 text-primary" />
            PDFs e diagramas
          </DialogTitle>
          <DialogDescription>
            {lesson
              ? `Anexe manuais ou diagramas de ligação para "${lesson.title}".`
              : ""}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2 rounded-xl border border-border bg-secondary/25 p-4">
            <Label htmlFor="att-title">Nome exibido para o técnico</Label>
            <Input
              id="att-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex.: Diagrama elétrico Payblu MDB"
            />
            <input
              ref={fileRef}
              type="file"
              accept=".pdf,image/png,image/jpeg,image/webp"
              onChange={handleFileSelect}
              className="hidden"
            />
            <Button
              type="button"
              size="sm"
              disabled={busy}
              onClick={() => fileRef.current?.click()}
              className="w-full"
            >
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Upload className="h-4 w-4" />
              )}
              Enviar PDF ou imagem (máx. 15 MB)
            </Button>
          </div>

          <div className="space-y-2">
            {attachments.length === 0 ? (
              <p className="py-4 text-center text-xs text-muted-foreground">
                Nenhum arquivo anexado nesta aula ainda.
              </p>
            ) : (
              attachments.map((att) => (
                <div
                  key={att.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-border bg-card px-3.5 py-2.5"
                >
                  <a
                    href={att.file_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex min-w-0 items-center gap-2 text-sm text-foreground hover:text-accent-foreground"
                  >
                    <FileText className="h-4 w-4 shrink-0 text-primary" />
                    <span className="truncate">{att.title}</span>
                  </a>
                  <Button
                    size="icon"
                    variant="ghost"
                    disabled={busy}
                    onClick={() => void handleDelete(att.id)}
                    className="h-8 w-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
