"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Mail,
  UserPlus,
} from "lucide-react";
import {
  requestPasswordResetAction,
  signInAction,
  signUpAction,
  updatePasswordAction,
  type AuthActionResult,
} from "@/actions/auth";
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
import { MotionFade } from "@/components/shared/motion-fade";

function StatusMessage({ state }: { state: AuthActionResult | null }) {
  if (!state?.error && !state?.success) return null;

  if (state.error) {
    return (
      <div
        role="alert"
        className="flex items-start gap-2.5 rounded-xl border border-destructive/35 bg-destructive/10 p-3.5 text-sm text-destructive"
      >
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
        <span>{state.error}</span>
      </div>
    );
  }

  return (
    <div
      role="status"
      className="flex items-start gap-2.5 rounded-xl border border-success/35 bg-success/10 p-3.5 text-sm text-success"
    >
      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
      <span>{state.success}</span>
    </div>
  );
}

function PasswordInput({
  id,
  name,
  placeholder = "••••••••",
  autoComplete = "current-password",
}: {
  id: string;
  name: string;
  placeholder?: string;
  autoComplete?: string;
}) {
  const [visible, setVisible] = React.useState(false);

  return (
    <div className="relative">
      <Input
        id={id}
        name={name}
        type={visible ? "text" : "password"}
        placeholder={placeholder}
        autoComplete={autoComplete}
        required
        minLength={6}
        className="pr-11"
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Ocultar senha" : "Mostrar senha"}
        className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}

export function LoginForm({
  nextPath = "/dashboard",
  initialError,
}: {
  nextPath?: string;
  initialError?: string;
}) {
  const [state, setState] = React.useState<AuthActionResult | null>(
    initialError ? { error: initialError } : null
  );
  const [isPending, startTransition] = React.useTransition();

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setState(null);
    startTransition(async () => {
      const result = await signInAction(formData);
      if (result) setState(result);
    });
  }

  return (
    <MotionFade>
      <Card featured className="p-1">
        <CardHeader className="space-y-2 pb-5">
          <CardTitle className="text-2xl sm:text-[30px] font-bold tracking-[-0.055em]">
            Acessar conta
          </CardTitle>
          <CardDescription>
            Entre com seu e-mail e senha para abrir suas trilhas liberadas.
          </CardDescription>
        </CardHeader>

        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-4">
            <StatusMessage state={state} />
            <input type="hidden" name="next" value={nextPath} />

            <div className="space-y-2">
              <Label htmlFor="email">E-mail</Label>
              <Input
                id="email"
                name="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder="voce@empresa.com.br"
                required
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">Senha</Label>
                <Link
                  href="/recuperar-senha"
                  className="text-xs font-medium text-accent-foreground hover:underline"
                >
                  Esqueceu a senha?
                </Link>
              </div>
              <PasswordInput
                id="password"
                name="password"
                autoComplete="current-password"
              />
            </div>
          </CardContent>

          <CardFooter className="flex flex-col gap-4 pt-3">
            <Button
              type="submit"
              size="lg"
              className="w-full"
              disabled={isPending}
            >
              {isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Entrando...
                </>
              ) : (
                <>
                  Entrar na plataforma
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </Button>

            <p className="text-center text-sm text-muted-foreground">
              Ainda não tem uma conta?{" "}
              <Link
                href={
                  nextPath && nextPath !== "/dashboard"
                    ? `/cadastro?next=${encodeURIComponent(nextPath)}`
                    : "/cadastro"
                }
                className="font-semibold text-accent-foreground hover:underline"
              >
                Criar conta
              </Link>
            </p>
          </CardFooter>
        </form>
      </Card>
    </MotionFade>
  );
}

export function SignUpForm({ nextPath = "/dashboard" }: { nextPath?: string }) {
  const [state, setState] = React.useState<AuthActionResult | null>(null);
  const [isPending, startTransition] = React.useTransition();

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setState(null);
    startTransition(async () => {
      const result = await signUpAction(formData);
      if (result) setState(result);
    });
  }

  return (
    <MotionFade>
      <Card featured className="p-1">
        <CardHeader className="space-y-2 pb-5">
          <CardTitle className="text-2xl sm:text-[30px] font-bold tracking-[-0.055em]">
            Criar sua conta
          </CardTitle>
          <CardDescription>
            Cadastre-se para resgatar o código do seu kit e desbloquear as aulas.
          </CardDescription>
        </CardHeader>

        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-4">
            <StatusMessage state={state} />
            <input type="hidden" name="next" value={nextPath} />

            <div className="space-y-2">
              <Label htmlFor="fullName">Nome completo</Label>
              <Input
                id="fullName"
                name="fullName"
                type="text"
                autoComplete="name"
                placeholder="Ex.: Ana Paula Souza"
                required
                minLength={2}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">E-mail</Label>
              <Input
                id="email"
                name="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder="voce@empresa.com.br"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Criar senha</Label>
              <PasswordInput
                id="password"
                name="password"
                placeholder="Mínimo de 6 caracteres"
                autoComplete="new-password"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Confirmar senha</Label>
              <PasswordInput
                id="confirmPassword"
                name="confirmPassword"
                placeholder="Repita a senha"
                autoComplete="new-password"
              />
            </div>
          </CardContent>

          <CardFooter className="flex flex-col gap-4 pt-3">
            <Button
              type="submit"
              size="lg"
              className="w-full"
              disabled={isPending}
            >
              {isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Criando conta...
                </>
              ) : (
                <>
                  <UserPlus className="h-4 w-4" />
                  Concluir cadastro
                </>
              )}
            </Button>

            <p className="text-center text-sm text-muted-foreground">
              Já possui cadastro?{" "}
              <Link
                href="/login"
                className="font-semibold text-accent-foreground hover:underline"
              >
                Fazer login
              </Link>
            </p>
          </CardFooter>
        </form>
      </Card>
    </MotionFade>
  );
}

export function RecoverPasswordForm() {
  const [state, setState] = React.useState<AuthActionResult | null>(null);
  const [isPending, startTransition] = React.useTransition();

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setState(null);
    startTransition(async () => {
      const result = await requestPasswordResetAction(formData);
      if (result) setState(result);
    });
  }

  return (
    <MotionFade>
      <Card featured className="p-1">
        <CardHeader className="space-y-2 pb-5">
          <CardTitle className="text-2xl sm:text-[30px] font-bold tracking-[-0.055em]">
            Recuperar senha
          </CardTitle>
          <CardDescription>
            Informe seu e-mail cadastrado para receber o link seguro de
            redefinição.
          </CardDescription>
        </CardHeader>

        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-4">
            <StatusMessage state={state} />

            <div className="space-y-2">
              <Label htmlFor="email">E-mail cadastrado</Label>
              <Input
                id="email"
                name="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder="voce@empresa.com.br"
                required
              />
            </div>
          </CardContent>

          <CardFooter className="flex flex-col gap-4 pt-3">
            <Button
              type="submit"
              size="lg"
              className="w-full"
              disabled={isPending}
            >
              {isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Enviando link...
                </>
              ) : (
                <>
                  <Mail className="h-4 w-4" />
                  Enviar link de recuperação
                </>
              )}
            </Button>

            <p className="text-center text-sm text-muted-foreground">
              Lembrou sua senha?{" "}
              <Link
                href="/login"
                className="font-semibold text-accent-foreground hover:underline"
              >
                Voltar para o login
              </Link>
            </p>
          </CardFooter>
        </form>
      </Card>
    </MotionFade>
  );
}

export function UpdatePasswordForm() {
  const [state, setState] = React.useState<AuthActionResult | null>(null);
  const [isPending, startTransition] = React.useTransition();

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setState(null);
    startTransition(async () => {
      const result = await updatePasswordAction(formData);
      if (result) setState(result);
    });
  }

  return (
    <MotionFade>
      <Card featured className="p-1">
        <CardHeader className="space-y-2 pb-5">
          <CardTitle className="text-2xl sm:text-[30px] font-bold tracking-[-0.055em]">
            Definir nova senha
          </CardTitle>
          <CardDescription>
            Escolha uma nova senha segura para acessar suas trilhas.
          </CardDescription>
        </CardHeader>

        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-4">
            <StatusMessage state={state} />

            <div className="space-y-2">
              <Label htmlFor="password">Nova senha</Label>
              <PasswordInput
                id="password"
                name="password"
                placeholder="Mínimo de 6 caracteres"
                autoComplete="new-password"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Confirmar nova senha</Label>
              <PasswordInput
                id="confirmPassword"
                name="confirmPassword"
                placeholder="Repita a nova senha"
                autoComplete="new-password"
              />
            </div>
          </CardContent>

          <CardFooter className="flex flex-col gap-4 pt-3">
            <Button
              type="submit"
              size="lg"
              className="w-full"
              disabled={isPending}
            >
              {isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Salvando senha...
                </>
              ) : (
                <>
                  <KeyRound className="h-4 w-4" />
                  Salvar nova senha
                </>
              )}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </MotionFade>
  );
}
