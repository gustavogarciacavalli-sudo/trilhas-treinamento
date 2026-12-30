"use client";

import * as React from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Mail,
  Sparkles,
  UserPlus,
} from "lucide-react";
import {
  requestPasswordResetAction,
  signInAction,
  signInWithMagicLinkAction,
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
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MotionFade } from "@/components/shared/motion-fade";

const REMEMBERED_EMAIL_KEY = "vendpago_remembered_email";

function extractActivationCodeFromNext(nextPath: string): string | null {
  try {
    if (!nextPath.includes("/ativar")) return null;
    const url = new URL(nextPath, "http://localhost");
    const code = url.searchParams.get("codigo") || url.searchParams.get("code");
    return code ? code.trim().toUpperCase() : null;
  } catch {
    return null;
  }
}

function StatusMessage({ state }: { state: AuthActionResult | null }) {
  if (!state?.error && !state?.success) return null;

  if (state.error) {
    return (
      <motion.div
        role="alert"
        initial={{ opacity: 0, x: -6 }}
        animate={{ opacity: 1, x: [0, 5, -4, 3, 0] }}
        transition={{ duration: 0.35 }}
        className="flex items-start gap-2.5 rounded-xl border border-destructive/35 bg-destructive/10 p-3.5 text-sm text-destructive"
      >
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
        <span>{state.error}</span>
      </motion.div>
    );
  }

  return (
    <motion.div
      role="status"
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.25 }}
      className="flex items-start gap-2.5 rounded-xl border border-success/35 bg-success/10 p-3.5 text-sm text-success"
    >
      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
      <span>{state.success}</span>
    </motion.div>
  );
}

function PasswordInput({
  id,
  name,
  placeholder = "••••••••",
  autoComplete = "current-password",
  onCapsChange,
}: {
  id: string;
  name: string;
  placeholder?: string;
  autoComplete?: string;
  onCapsChange?: (active: boolean) => void;
}) {
  const [visible, setVisible] = React.useState(false);

  function checkCaps(event: React.KeyboardEvent<HTMLInputElement>) {
    if (onCapsChange) {
      onCapsChange(event.getModifierState("CapsLock"));
    }
  }

  return (
    <div className="relative">
      <Input
        id={id}
        name={name}
        type={visible ? "text" : "password"}
        placeholder={placeholder}
        autoComplete={autoComplete}
        onKeyDown={checkCaps}
        onKeyUp={checkCaps}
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
  const [mode, setMode] = React.useState<"password" | "magic">("password");
  const [email, setEmail] = React.useState("");
  const [rememberEmail, setRememberEmail] = React.useState(true);
  const [capsLockOn, setCapsLockOn] = React.useState(false);
  const [state, setState] = React.useState<AuthActionResult | null>(
    initialError ? { error: initialError } : null
  );
  const [isPending, startTransition] = React.useTransition();

  const pendingActivationCode = React.useMemo(
    () => extractActivationCodeFromNext(nextPath),
    [nextPath]
  );

  React.useEffect(() => {
    try {
      const saved = window.localStorage.getItem(REMEMBERED_EMAIL_KEY);
      if (saved) setEmail(saved);
    } catch {
      // ignora
    }
  }, []);

  function persistRememberedEmail(currentEmail: string) {
    try {
      if (rememberEmail && currentEmail.trim()) {
        window.localStorage.setItem(REMEMBERED_EMAIL_KEY, currentEmail.trim());
      } else {
        window.localStorage.removeItem(REMEMBERED_EMAIL_KEY);
      }
    } catch {
      // ignora
    }
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    persistRememberedEmail(String(formData.get("email") || ""));
    setState(null);

    startTransition(async () => {
      const result =
        mode === "magic"
          ? await signInWithMagicLinkAction(formData)
          : await signInAction(formData);
      if (result) setState(result);
    });
  }

  return (
    <MotionFade>
      <Card featured className="auth-sheen-overlay p-1">
        <CardHeader className="space-y-2 pb-4">
          {pendingActivationCode && (
            <div className="mb-1 flex items-start gap-2.5 rounded-xl border border-primary/35 bg-primary/12 p-3 text-xs text-foreground">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <p className="leading-relaxed">
                Entre ou crie sua conta para ativar o código{" "}
                <strong className="font-mono text-accent-foreground">
                  {pendingActivationCode}
                </strong>{" "}
                automaticamente.
              </p>
            </div>
          )}

          <CardTitle className="text-2xl font-bold tracking-[-0.055em] sm:text-[30px]">
            Acessar conta
          </CardTitle>
          <CardDescription>
            Entre com sua senha ou receba um link rápido no seu e-mail.
          </CardDescription>

          <Tabs
            value={mode}
            onValueChange={(v) => {
              setMode(v as "password" | "magic");
              setState(null);
            }}
            className="pt-2"
          >
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="password" className="gap-1.5 text-xs sm:text-sm">
                <KeyRound className="h-3.5 w-3.5" />
                E-mail e senha
              </TabsTrigger>
              <TabsTrigger value="magic" className="gap-1.5 text-xs sm:text-sm">
                <Mail className="h-3.5 w-3.5" />
                Entrar sem senha
              </TabsTrigger>
            </TabsList>
          </Tabs>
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
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="voce@empresa.com.br"
                required
              />
            </div>

            <AnimatePresence mode="wait" initial={false}>
              {mode === "password" ? (
                <motion.div
                  key="password-pane"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-2"
                >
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
                    onCapsChange={setCapsLockOn}
                  />
                  {capsLockOn && (
                    <motion.p
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="flex items-center gap-1.5 text-xs text-warning"
                    >
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                      Caps Lock ativado — atenção às maiúsculas.
                    </motion.p>
                  )}
                </motion.div>
              ) : (
                <motion.p
                  key="magic-pane"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2 }}
                  className="rounded-xl border border-border bg-secondary/40 px-3.5 py-2.5 text-xs leading-relaxed text-muted-foreground"
                >
                  Ideal para acessar pelo celular: enviaremos um link único para o
                  seu e-mail cadastrado. Basta tocar no link para entrar direto.
                </motion.p>
              )}
            </AnimatePresence>

            <label className="flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
              <input
                type="checkbox"
                checked={rememberEmail}
                onChange={(e) => setRememberEmail(e.target.checked)}
                className="h-4 w-4 rounded accent-primary"
              />
              <span>Lembrar meu e-mail neste dispositivo</span>
            </label>
          </CardContent>

          <CardFooter className="flex flex-col gap-4 pt-3">
            <Button
              type="submit"
              size="lg"
              className="group w-full"
              disabled={isPending}
            >
              {isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {mode === "magic" ? "Enviando link..." : "Entrando..."}
                </>
              ) : mode === "magic" ? (
                <>
                  <Mail className="h-4 w-4" />
                  Enviar link de acesso
                </>
              ) : (
                <>
                  Entrar na plataforma
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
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
  const [capsLockOn, setCapsLockOn] = React.useState(false);
  const [isPending, startTransition] = React.useTransition();

  const pendingActivationCode = React.useMemo(
    () => extractActivationCodeFromNext(nextPath),
    [nextPath]
  );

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
      <Card featured className="auth-sheen-overlay p-1">
        <CardHeader className="space-y-2 pb-5">
          {pendingActivationCode && (
            <div className="mb-1 flex items-start gap-2.5 rounded-xl border border-primary/35 bg-primary/12 p-3 text-xs text-foreground">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <p>
                Seu código{" "}
                <strong className="font-mono text-accent-foreground">
                  {pendingActivationCode}
                </strong>{" "}
                será ativado logo após criar sua conta.
              </p>
            </div>
          )}

          <CardTitle className="text-2xl font-bold tracking-[-0.055em] sm:text-[30px]">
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
                onCapsChange={setCapsLockOn}
              />
              {capsLockOn && (
                <p className="flex items-center gap-1.5 text-xs text-warning">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  Caps Lock ativado.
                </p>
              )}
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
                href={
                  nextPath && nextPath !== "/dashboard"
                    ? `/login?next=${encodeURIComponent(nextPath)}`
                    : "/login"
                }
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
      <Card featured className="auth-sheen-overlay p-1">
        <CardHeader className="space-y-2 pb-5">
          <CardTitle className="text-2xl font-bold tracking-[-0.055em] sm:text-[30px]">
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
      <Card featured className="auth-sheen-overlay p-1">
        <CardHeader className="space-y-2 pb-5">
          <CardTitle className="text-2xl font-bold tracking-[-0.055em] sm:text-[30px]">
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
