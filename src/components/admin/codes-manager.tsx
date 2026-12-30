"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Ban,
  CheckCircle2,
  Copy,
  KeyRound,
  Loader2,
  MessageCircle,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  deleteActivationCodeAction,
  generateActivationCodesAction,
  toggleActivationCodeStatusAction,
} from "@/actions/admin";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatDatePtBr } from "@/lib/utils";
import type { ActivationCode, Kit } from "@/types/database";

export interface EnrichedCode extends ActivationCode {
  kit_name: string;
  kit_badge: string;
  redeemed_by_name: string | null;
}

interface CodesManagerProps {
  codes: EnrichedCode[];
  kits: Kit[];
  siteUrl: string;
}

export function CodesManager({ codes, kits, siteUrl }: CodesManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = React.useTransition();

  const [kitId, setKitId] = React.useState(kits[0]?.id || "");
  const [quantity, setQuantity] = React.useState("5");
  const [prefix, setPrefix] = React.useState("VP");
  const [customCode, setCustomCode] = React.useState("");
  const [expiresAt, setExpiresAt] = React.useState("");
  const [filter, setFilter] = React.useState<"todos" | "disponiveis" | "usados" | "inativos">("todos");

  const filtered = codes.filter((c) => {
    const isExpired = c.expires_at ? new Date(c.expires_at) <= new Date() : false;
    const isUsed = Boolean(c.redeemed_by);

    if (filter === "disponiveis") return !isUsed && c.is_active && !isExpired;
    if (filter === "usados") return isUsed;
    if (filter === "inativos") return !isUsed && (!c.is_active || isExpired);
    return true;
  });

  function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await generateActivationCodesAction({
        kit_id: kitId,
        quantity: Number(quantity) || 1,
        prefix,
        custom_code: customCode || undefined,
        expires_at: expiresAt || null,
      });

      if (res.error) {
        toast.error(res.error);
        return;
      }

      toast.success(res.message || "Códigos gerados!");
      setCustomCode("");
      router.refresh();
    });
  }

  function handleCopyCode(code: string) {
    navigator.clipboard?.writeText(code);
    toast.success(`Código ${code} copiado!`);
  }

  function handleCopyWhatsAppMessage(item: EnrichedCode) {
    const base =
      (typeof window !== "undefined" ? window.location.origin : siteUrl) ||
      siteUrl;
    const link = `${base.replace(/\/$/, "")}/ativar?codigo=${encodeURIComponent(item.code)}`;
    const text =
      `Olá! Aqui está seu acesso à *Vendpago Academy* (${item.kit_name}):\n\n` +
      `🔑 Código de ativação (uso único): *${item.code}*\n` +
      `👉 Clique para liberar agora: ${link}`;

    navigator.clipboard?.writeText(text);
    toast.success("Mensagem pronta para WhatsApp copiada!");
  }

  function handleToggleActive(item: EnrichedCode) {
    startTransition(async () => {
      const res = await toggleActivationCodeStatusAction(item.id, !item.is_active);
      if (res.error) toast.error(res.error);
      else {
        toast.success(res.message || "Status atualizado.");
        router.refresh();
      }
    });
  }

  function handleDelete(item: EnrichedCode) {
    if (!window.confirm(`Remover o código ${item.code}?`)) return;
    startTransition(async () => {
      const res = await deleteActivationCodeAction(item.id);
      if (res.error) toast.error(res.error);
      else {
        toast.success("Código removido.");
        router.refresh();
      }
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-[-0.045em] text-foreground">
          Códigos de Ativação
        </h1>
        <p className="text-sm text-muted-foreground">
          Gere códigos de uso único vinculados a um kit e copie a mensagem pronta
          com link direto para enviar pelo WhatsApp.
        </p>
      </div>

      {/* Formulário gerador */}
      <Card featured>
        <CardHeader>
          <CardTitle className="text-lg">Gerar novos códigos</CardTitle>
          <CardDescription>
            Você pode gerar um lote automático ou digitar um código personalizado.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleGenerate} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <div className="space-y-2 lg:col-span-2">
              <Label htmlFor="code-kit">Kit liberado</Label>
              <select
                id="code-kit"
                value={kitId}
                onChange={(e) => setKitId(e.target.value)}
                required
                className="flex h-12 sm:h-11 w-full rounded-xl border border-input bg-background/85 px-3.5 text-sm text-foreground focus-visible:border-primary/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
              >
                {kits.map((kit) => (
                  <option key={kit.id} value={kit.id}>
                    {kit.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="code-qty">Quantidade (lote)</Label>
              <Input
                id="code-qty"
                type="number"
                min={1}
                max={100}
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                disabled={Boolean(customCode.trim())}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="code-prefix">Prefixo</Label>
              <Input
                id="code-prefix"
                value={prefix}
                onChange={(e) => setPrefix(e.target.value.toUpperCase())}
                placeholder="Ex.: KIT1"
                maxLength={8}
                disabled={Boolean(customCode.trim())}
                className="font-mono uppercase"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="code-expires">Validade (opcional)</Label>
              <Input
                id="code-expires"
                type="date"
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
              />
            </div>

            <div className="space-y-2 sm:col-span-2 lg:col-span-3">
              <Label htmlFor="code-custom">Código personalizado (opcional — cria 1 único)</Label>
              <Input
                id="code-custom"
                value={customCode}
                onChange={(e) => setCustomCode(e.target.value.toUpperCase())}
                placeholder="Ex.: CLIENTE-JOAO-2026"
                className="font-mono uppercase"
              />
            </div>

            <div className="flex items-end sm:col-span-2">
              <Button
                type="submit"
                className="w-full"
                disabled={isPending || kits.length === 0}
              >
                {isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
                {customCode.trim() ? "Criar código personalizado" : "Gerar códigos"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Filtros e listagem */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs value={filter} onValueChange={(v) => setFilter(v as typeof filter)}>
          <TabsList>
            <TabsTrigger value="todos">Todos ({codes.length})</TabsTrigger>
            <TabsTrigger value="disponiveis">Disponíveis</TabsTrigger>
            <TabsTrigger value="usados">Usados</TabsTrigger>
            <TabsTrigger value="inativos">Inativos</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={KeyRound}
          title="Nenhum código encontrado neste filtro"
          description="Gere novos códigos no formulário acima para liberar kits aos seus alunos."
        />
      ) : (
        <div className="space-y-2.5">
          {filtered.map((item) => {
            const isUsed = Boolean(item.redeemed_by);
            const isExpired = item.expires_at
              ? new Date(item.expires_at) <= new Date()
              : false;

            let statusBadge: { label: string; variant: "success" | "secondary" | "warning" | "destructive" } = {
              label: "Disponível",
              variant: "success",
            };
            if (isUsed) {
              statusBadge = { label: "Utilizado", variant: "secondary" };
            } else if (!item.is_active) {
              statusBadge = { label: "Desativado", variant: "destructive" };
            } else if (isExpired) {
              statusBadge = { label: "Expirado", variant: "warning" };
            }

            return (
              <Card key={item.id}>
                <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <code className="rounded-lg border border-border bg-secondary/70 px-2.5 py-1 font-mono text-sm font-bold tracking-wider text-foreground">
                        {item.code}
                      </code>
                      <Badge variant="accent">{item.kit_badge}</Badge>
                      <Badge variant={statusBadge.variant}>{statusBadge.label}</Badge>
                    </div>

                    <p className="text-xs text-muted-foreground">
                      {item.kit_name}
                      {item.expires_at && ` • Vence em ${formatDatePtBr(item.expires_at)}`}
                      {isUsed &&
                        ` • Resgatado por ${item.redeemed_by_name || "Aluno"} em ${formatDatePtBr(item.redeemed_at)}`}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {!isUsed && (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleCopyCode(item.code)}
                        >
                          <Copy className="h-3.5 w-3.5" />
                          Copiar
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => handleCopyWhatsAppMessage(item)}
                          title="Copiar mensagem pronta com link para WhatsApp"
                        >
                          <MessageCircle className="h-3.5 w-3.5 text-success" />
                          WhatsApp
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleToggleActive(item)}
                          title={item.is_active ? "Desativar código" : "Reativar código"}
                          disabled={isPending}
                        >
                          {item.is_active ? (
                            <Ban className="h-3.5 w-3.5" />
                          ) : (
                            <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                          )}
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleDelete(item)}
                          disabled={isPending}
                          className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
