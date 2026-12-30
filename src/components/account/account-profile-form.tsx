"use client";

import * as React from "react";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { updateProfileNameAction } from "@/actions/account";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function AccountProfileForm({
  initialName,
  email,
}: {
  initialName: string;
  email: string;
}) {
  const [name, setName] = React.useState(initialName);
  const [isPending, startTransition] = React.useTransition();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData();
    formData.set("fullName", name);

    startTransition(async () => {
      const res = await updateProfileNameAction(formData);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success(res.success || "Dados atualizados!");
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="account-fullname">Nome completo</Label>
        <Input
          id="account-fullname"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Seu nome completo"
          required
          minLength={2}
        />
        <p className="text-xs text-muted-foreground">
          Este nome também será impresso nos seus certificados em PDF.
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="account-email">E-mail de acesso</Label>
        <Input id="account-email" value={email} disabled />
      </div>

      <Button type="submit" disabled={isPending}>
        {isPending ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Salvando...
          </>
        ) : (
          <>
            <Save className="h-4 w-4" />
            Salvar alterações
          </>
        )}
      </Button>
    </form>
  );
}
