"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, KeyRound, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { redeemActivationCodeAction } from "@/actions/kits";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function ActivateCodeCard({ initialCode = "" }: { initialCode?: string }) {
  const router = useRouter();
  const [code, setCode] = React.useState(initialCode.toUpperCase());
  const [error, setError] = React.useState<string | null>(null);
  const [unlockedKit, setUnlockedKit] = React.useState<string | null>(null);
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

      const kitName = result.kitName || "Kit";
      setUnlockedKit(kitName);
      toast.success(`${kitName} ativado com sucesso!`);
      router.refresh();
    });
  }

  if (unlockedKit) {
    return (
      <Card featured className="mx-auto max-w-lg text-center">
        <CardHeader className="items-center space-y-3">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-success/15 text-success">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <CardTitle className="text-2xl">Acesso liberado!</CardTitle>
          <CardDescription>
            O <strong>{unlockedKit}</strong> foi vinculado à sua conta e as
            trilhas correspondentes já estão disponíveis.
          </CardDescription>
        </CardHeader>
        <CardFooter className="justify-center gap-3">
          <Button asChild size="lg">
            <Link href="/trilhas">
              Acessar minhas trilhas
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </CardFooter>
      </Card>
    );
  }

  return (
    <Card featured className="mx-auto max-w-lg">
      <CardHeader className="space-y-2">
        <span className="tag-cosmic">
          <Sparkles className="h-3.5 w-3.5" />
          Ativação rápida
        </span>
        <CardTitle className="text-2xl">Ativar código do kit</CardTitle>
        <CardDescription>
          Cada código é de uso único e libera automaticamente todas as trilhas
          incluídas no kit correspondente.
        </CardDescription>
      </CardHeader>

      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="activate-code-input">Código de ativação</Label>
            <Input
              id="activate-code-input"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="Ex.: KIT2-ABCD-1234"
              className="font-mono text-base uppercase tracking-widest"
              autoComplete="off"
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
        </CardContent>

        <CardFooter className="flex flex-col gap-3 sm:flex-row">
          <Button
            type="submit"
            size="lg"
            className="w-full"
            disabled={isPending || code.trim().length < 4}
          >
            {isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Validando código...
              </>
            ) : (
              <>
                <KeyRound className="h-4 w-4" />
                Ativar meu kit
              </>
            )}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
