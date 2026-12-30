"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Loader2,
  Plus,
  Search,
  ShieldCheck,
  User as UserIcon,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  grantUserKitAction,
  revokeUserKitAction,
  updateUserRoleAction,
} from "@/actions/admin";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { formatDatePtBr } from "@/lib/utils";
import type { Kit, UserRole } from "@/types/database";

export interface AdminUserRow {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  created_at: string;
  kit_ids: string[];
}

interface UsersManagerProps {
  users: AdminUserRow[];
  kits: Kit[];
  currentAdminId: string;
}

export function UsersManager({
  users,
  kits,
  currentAdminId,
}: UsersManagerProps) {
  const router = useRouter();
  const [search, setSearch] = React.useState("");
  const [busyKey, setBusyKey] = React.useState<string | null>(null);
  const [selectedKitByUser, setSelectedKitByUser] = React.useState<Record<string, string>>({});

  const query = search.trim().toLowerCase();
  const filtered = users.filter((u) => {
    if (!query) return true;
    return (
      u.full_name.toLowerCase().includes(query) ||
      u.email.toLowerCase().includes(query)
    );
  });

  async function handleGrantKit(userId: string) {
    const owned = users.find((u) => u.id === userId)?.kit_ids || [];
    const available = kits.filter((k) => !owned.includes(k.id));
    const chosenKitId = selectedKitByUser[userId] || available[0]?.id;
    if (!chosenKitId) return;

    setBusyKey(`grant-${userId}`);
    const res = await grantUserKitAction(userId, chosenKitId);
    setBusyKey(null);

    if (res.error) toast.error(res.error);
    else {
      toast.success(res.message || "Kit concedido!");
      router.refresh();
    }
  }

  async function handleRevokeKit(userId: string, kitId: string, kitName: string) {
    if (!window.confirm(`Revogar "${kitName}" deste usuário?`)) return;
    setBusyKey(`revoke-${userId}-${kitId}`);
    const res = await revokeUserKitAction(userId, kitId);
    setBusyKey(null);

    if (res.error) toast.error(res.error);
    else {
      toast.success(res.message || "Kit revogado.");
      router.refresh();
    }
  }

  async function handleToggleRole(user: AdminUserRow) {
    const nextRole: UserRole = user.role === "admin" ? "aluno" : "admin";
    const confirmText =
      nextRole === "admin"
        ? `Promover "${user.full_name}" a Administrador?`
        : `Remover privilégio de administrador de "${user.full_name}"?`;
    if (!window.confirm(confirmText)) return;

    setBusyKey(`role-${user.id}`);
    const res = await updateUserRoleAction(user.id, nextRole);
    setBusyKey(null);

    if (res.error) toast.error(res.error);
    else {
      toast.success(res.message || "Perfil atualizado.");
      router.refresh();
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-[-0.045em] text-foreground">
          Usuários e Acessos
        </h1>
        <p className="text-sm text-muted-foreground">
          Consulte alunos cadastrados, conceda ou revogue kits manualmente e gerencie permissões.
        </p>
      </div>

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar por nome ou e-mail..."
          className="pl-10"
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={UserIcon}
          title="Nenhum usuário encontrado"
          description="Tente buscar por outro nome ou e-mail."
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((user) => {
            const ownedKits = kits.filter((k) => user.kit_ids.includes(k.id));
            const availableKits = kits.filter((k) => !user.kit_ids.includes(k.id));
            const isSelf = user.id === currentAdminId;

            return (
              <Card key={user.id}>
                <CardContent className="flex flex-col gap-4 p-5 lg:flex-row lg:items-center lg:justify-between">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-base font-semibold text-foreground">
                        {user.full_name}
                      </p>
                      <Badge variant={user.role === "admin" ? "accent" : "secondary"}>
                        {user.role === "admin" ? (
                          <>
                            <ShieldCheck className="h-3 w-3" />
                            Admin
                          </>
                        ) : (
                          "Aluno"
                        )}
                      </Badge>
                      {isSelf && <Badge variant="outline">Você</Badge>}
                    </div>

                    <p className="text-xs text-muted-foreground">
                      {user.email || "Sem e-mail"} • Cadastro em {formatDatePtBr(user.created_at)}
                    </p>

                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      {ownedKits.length === 0 ? (
                        <span className="text-xs text-muted-foreground">
                          Nenhum kit ativo
                        </span>
                      ) : (
                        ownedKits.map((kit) => (
                          <span
                            key={kit.id}
                            className="inline-flex items-center gap-1.5 rounded-full border border-success/35 bg-success/10 px-2.5 py-0.5 text-xs font-medium text-success"
                          >
                            {kit.badge_label}
                            <button
                              type="button"
                              onClick={() => handleRevokeKit(user.id, kit.id, kit.name)}
                              disabled={busyKey === `revoke-${user.id}-${kit.id}`}
                              aria-label={`Revogar ${kit.name}`}
                              className="rounded-full p-0.5 hover:bg-success/20 cursor-pointer"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </span>
                        ))
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {availableKits.length > 0 && (
                      <div className="flex items-center gap-2">
                        <select
                          aria-label={`Selecionar kit para ${user.full_name}`}
                          value={selectedKitByUser[user.id] || availableKits[0]?.id}
                          onChange={(e) =>
                            setSelectedKitByUser((prev) => ({
                              ...prev,
                              [user.id]: e.target.value,
                            }))
                          }
                          className="h-9 rounded-lg border border-input bg-background/85 px-2.5 text-xs text-foreground"
                        >
                          {availableKits.map((k) => (
                            <option key={k.id} value={k.id}>
                              {k.badge_label}
                            </option>
                          ))}
                        </select>
                        <Button
                          size="sm"
                          onClick={() => handleGrantKit(user.id)}
                          disabled={busyKey === `grant-${user.id}`}
                        >
                          {busyKey === `grant-${user.id}` ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Plus className="h-3.5 w-3.5" />
                          )}
                          Conceder
                        </Button>
                      </div>
                    )}

                    {!isSelf && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleToggleRole(user)}
                        disabled={busyKey === `role-${user.id}`}
                      >
                        {user.role === "admin" ? "Tornar aluno" : "Tornar admin"}
                      </Button>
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
