"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, Package, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteKitAction, saveKitAction } from "@/actions/admin";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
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
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import type { Kit, KitTrail, Trail } from "@/types/database";

interface KitsManagerProps {
  kits: Kit[];
  trails: Trail[];
  kitTrails: KitTrail[];
}

export function KitsManager({ kits, trails, kitTrails }: KitsManagerProps) {
  const router = useRouter();
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingKit, setEditingKit] = React.useState<Kit | null>(null);
  const [name, setName] = React.useState("");
  const [slug, setSlug] = React.useState("");
  const [badgeLabel, setBadgeLabel] = React.useState("Kit");
  const [description, setDescription] = React.useState("");
  const [isActive, setIsActive] = React.useState(true);
  const [selectedTrailIds, setSelectedTrailIds] = React.useState<string[]>([]);
  const [isPending, startTransition] = React.useTransition();

  function openNew() {
    setEditingKit(null);
    setName("");
    setSlug("");
    setBadgeLabel(`Kit ${kits.length + 1}`);
    setDescription("");
    setIsActive(true);
    setSelectedTrailIds([]);
    setDialogOpen(true);
  }

  function openEdit(kit: Kit) {
    setEditingKit(kit);
    setName(kit.name);
    setSlug(kit.slug);
    setBadgeLabel(kit.badge_label);
    setDescription(kit.description);
    setIsActive(kit.is_active);
    setSelectedTrailIds(
      kitTrails.filter((kt) => kt.kit_id === kit.id).map((kt) => kt.trail_id)
    );
    setDialogOpen(true);
  }

  function toggleTrail(trailId: string) {
    setSelectedTrailIds((prev) =>
      prev.includes(trailId)
        ? prev.filter((id) => id !== trailId)
        : [...prev, trailId]
    );
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await saveKitAction({
        id: editingKit?.id,
        name,
        slug,
        description,
        badge_label: badgeLabel,
        is_active: isActive,
        trail_ids: selectedTrailIds,
      });

      if (res.error) {
        toast.error(res.error);
        return;
      }

      toast.success(res.message || "Kit salvo!");
      setDialogOpen(false);
      router.refresh();
    });
  }

  function handleDelete(kit: Kit) {
    if (!window.confirm(`Excluir "${kit.name}"? Códigos vinculados também serão removidos.`)) {
      return;
    }

    startTransition(async () => {
      const res = await deleteKitAction(kit.id);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success("Kit excluído.");
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-[-0.045em] text-foreground">
            Kits e Vínculos de Trilhas
          </h1>
          <p className="text-sm text-muted-foreground">
            Cada kit libera uma ou mais trilhas. Um aluno pode acumular vários kits.
          </p>
        </div>

        <Button onClick={openNew}>
          <Plus className="h-4 w-4" />
          Novo Kit
        </Button>
      </div>

      {kits.length === 0 ? (
        <EmptyState
          icon={Package}
          title="Nenhum kit cadastrado"
          description="Crie seu primeiro kit e vincule as trilhas que ele deve liberar."
          action={
            <Button onClick={openNew}>
              <Plus className="h-4 w-4" />
              Criar primeiro kit
            </Button>
          }
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2">
          {kits.map((kit) => {
            const linkedTrails = kitTrails
              .filter((kt) => kt.kit_id === kit.id)
              .map((kt) => trails.find((t) => t.id === kt.trail_id))
              .filter((t): t is Trail => Boolean(t));

            return (
              <Card key={kit.id} className="flex flex-col">
                <CardHeader className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge variant="accent">{kit.badge_label}</Badge>
                    <Badge variant={kit.is_active ? "success" : "secondary"}>
                      {kit.is_active ? "Ativo" : "Inativo"}
                    </Badge>
                  </div>
                  <CardTitle className="text-xl">{kit.name}</CardTitle>
                  <CardDescription>{kit.description || "Sem descrição."}</CardDescription>
                </CardHeader>

                <CardContent className="flex-1 space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Trilhas liberadas ({linkedTrails.length})
                  </p>
                  {linkedTrails.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      Nenhuma trilha vinculada ainda.
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {linkedTrails.map((t) => (
                        <Badge key={t.id} variant="outline">
                          {t.title}
                        </Badge>
                      ))}
                    </div>
                  )}
                </CardContent>

                <CardFooter className="gap-2 pt-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => openEdit(kit)}
                    disabled={isPending}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Editar
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDelete(kit)}
                    disabled={isPending}
                    className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Excluir
                  </Button>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{editingKit ? "Editar Kit" : "Criar novo Kit"}</DialogTitle>
            <DialogDescription>
              Defina as informações do kit e marque todas as trilhas que serão
              liberadas quando um aluno ativar este kit.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="kit-name">Nome do kit</Label>
                <Input
                  id="kit-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex.: Kit 1 — Essencial"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="kit-badge">Etiqueta curta (Badge)</Label>
                <Input
                  id="kit-badge"
                  value={badgeLabel}
                  onChange={(e) => setBadgeLabel(e.target.value)}
                  placeholder="Ex.: Kit 1"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="kit-slug">Identificador (slug, opcional)</Label>
              <Input
                id="kit-slug"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="gerado automaticamente se vazio"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="kit-desc">Descrição</Label>
              <Textarea
                id="kit-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Explique o que este kit libera para o aluno."
              />
            </div>

            <div className="space-y-2.5">
              <Label>Trilhas incluídas neste kit</Label>
              {trails.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  Cadastre trilhas em &quot;Trilhas e Aulas&quot; primeiro.
                </p>
              ) : (
                <div className="max-h-48 space-y-2 overflow-y-auto rounded-xl border border-border bg-secondary/25 p-3">
                  {trails.map((trail) => {
                    const checked = selectedTrailIds.includes(trail.id);
                    return (
                      <label
                        key={trail.id}
                        className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 text-sm hover:bg-secondary/60"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleTrail(trail.id)}
                          className="h-4 w-4 accent-primary"
                        />
                        <span className="flex-1 text-foreground">{trail.title}</span>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between rounded-xl border border-border bg-secondary/25 px-4 py-3">
              <div>
                <p className="text-sm font-medium text-foreground">Kit ativo</p>
                <p className="text-xs text-muted-foreground">
                  Kits inativos não liberam acesso nem aceitam novos resgates.
                </p>
              </div>
              <Switch checked={isActive} onCheckedChange={setIsActive} />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setDialogOpen(false)}
                disabled={isPending}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                Salvar kit
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
