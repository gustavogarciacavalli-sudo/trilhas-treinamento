"use client";

import * as React from "react";
import { AlertTriangle, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteOwnAccountAction } from "@/actions/extras";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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

export function DeleteAccountCard() {
  const [open, setOpen] = React.useState(false);
  const [confirmText, setConfirmText] = React.useState("");
  const [isPending, startTransition] = React.useTransition();

  function handleConfirm() {
    startTransition(async () => {
      const res = await deleteOwnAccountAction(confirmText);
      if (res?.error) {
        toast.error(res.error);
      }
    });
  }

  return (
    <Card className="border-destructive/30">
      <CardHeader className="space-y-1.5">
        <CardTitle className="flex items-center gap-2 text-lg text-destructive">
          <AlertTriangle className="h-5 w-5" />
          Privacidade e exclusão de conta (LGPD)
        </CardTitle>
        <CardDescription>
          Você pode excluir permanentemente sua conta e todos os seus registros
          de progresso a qualquer momento. Esta ação não pode ser desfeita.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button variant="destructive" size="sm">
              <Trash2 className="h-4 w-4" />
              Excluir minha conta
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Confirmar exclusão permanente</DialogTitle>
              <DialogDescription>
                Seus dados pessoais, kits vinculados e progresso serão removidos
                definitivamente. Para confirmar, digite{" "}
                <strong>EXCLUIR</strong> abaixo.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-2 py-2">
              <Label htmlFor="delete-confirm">Confirmação</Label>
              <Input
                id="delete-confirm"
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                placeholder="EXCLUIR"
              />
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={() => setOpen(false)} disabled={isPending}>
                Cancelar
              </Button>
              <Button
                variant="destructive"
                onClick={handleConfirm}
                disabled={isPending || confirmText.trim().toUpperCase() !== "EXCLUIR"}
              >
                {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                Excluir definitivamente
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}
