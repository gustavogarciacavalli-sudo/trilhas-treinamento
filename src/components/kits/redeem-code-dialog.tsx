"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { redeemActivationCodeAction } from "@/actions/kits";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface RedeemCodeDialogProps {
  triggerLabel?: string;
  triggerVariant?: "default" | "outline" | "secondary";
  triggerClassName?: string;
  trailHint?: string;
}

export function RedeemCodeDialog({
  triggerLabel = "Tenho um código",
  triggerVariant = "outline",
  triggerClassName,
  trailHint,
}: RedeemCodeDialogProps) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [code, setCode] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    startTransition(async () => {
      const result = await redeemActivationCodeAction(code);
      if (result.error) {
        setError(result.error);
        return;
      }

      toast.success(`${result.kitName || "Kit"} ativado com sucesso!`, {
        description: "Suas novas trilhas e aulas já estão liberadas.",
      });
      setCode("");
      setOpen(false);
      router.refresh();
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant={triggerVariant} className={triggerClassName}>
          <KeyRound className="h-4 w-4" />
          {triggerLabel}
        </Button>
      </DialogTrigger>

      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            Ativar código do kit
          </DialogTitle>
          <DialogDescription>
            {trailHint
              ? `Informe o código de ativação do seu kit para liberar "${trailHint}".`
              : "Digite o código de ativação recebido com o seu equipamento para desbloquear as trilhas correspondentes."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          <div className="space-y-2">
            <Label htmlFor="activation-code">Código de ativação</Label>
            <Input
              id="activation-code"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="Ex.: KIT2-DEMO-2026"
              autoComplete="off"
              className="font-mono uppercase tracking-wider"
              required
            />
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-xl border border-destructive/35 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
            >
              {error}
            </p>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setOpen(false)}
              disabled={isPending}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={isPending || code.trim().length < 4}>
              {isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Validando...
                </>
              ) : (
                "Ativar kit"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
