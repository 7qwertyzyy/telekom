"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatCurrency } from "@/lib/utils";
import {
  Users, Plus, Pencil, Trash2, Trophy, Euro, FileText, ChevronRight, X, UserPlus,
} from "lucide-react";

interface UserBrief {
  id: string;
  name: string;
  email: string;
  role: string;
  active: boolean;
}

interface TeamMember {
  id: string;
  userId: string;
  joinedAt: string;
  user: UserBrief;
}

interface Team {
  id: string;
  name: string;
  description: string | null;
  managerId: string | null;
  manager: UserBrief | null;
  members: TeamMember[];
  createdAt: string;
}

interface TeamStats {
  totalSalesCommission: number;
  totalProviderCommission: number;
  wonDeals: number;
  contractCount: number;
}

interface TeamWithStats extends Team {
  stats: TeamStats;
}

const emptyForm = { name: "", description: "", managerId: "" };

export function TeamsView({ userRole }: { userRole: string }) {
  const isAdmin = userRole === "ADMIN";
  const [teams, setTeams] = useState<Team[]>([]);
  const [allUsers, setAllUsers] = useState<UserBrief[]>([]);
  const [loading, setLoading] = useState(true);

  const [createOpen, setCreateOpen] = useState(false);
  const [editTeam, setEditTeam] = useState<Team | null>(null);
  const [detailTeam, setDetailTeam] = useState<TeamWithStats | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [form, setForm] = useState(emptyForm);
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([
      fetch("/api/admin/teams").then((r) => r.json()),
      fetch("/api/admin/vertriebler").then((r) => r.json()),
    ]).then(([teamsData, usersData]) => {
      if (!teamsData.error) setTeams(teamsData);
      if (!usersData.error) setAllUsers(usersData);
      setLoading(false);
    });
  }, []);

  function openCreate() {
    setForm(emptyForm);
    setSelectedMemberIds([]);
    setCreateOpen(true);
  }

  function openEdit(team: Team) {
    setForm({ name: team.name, description: team.description ?? "", managerId: team.managerId ?? "" });
    setSelectedMemberIds(team.members.map((m) => m.userId));
    setEditTeam(team);
  }

  async function openDetail(team: Team) {
    setDetailLoading(true);
    setDetailTeam({ ...team, stats: { totalSalesCommission: 0, totalProviderCommission: 0, wonDeals: 0, contractCount: 0 } });
    const res = await fetch(`/api/admin/teams/${team.id}`);
    const data = await res.json();
    if (!data.error) setDetailTeam(data);
    setDetailLoading(false);
  }

  async function handleCreate() {
    setSaving(true);
    const res = await fetch("/api/admin/teams", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, managerId: form.managerId || null }),
    });
    const created = await res.json();
    if (!created.error) {
      // add members
      if (selectedMemberIds.length > 0) {
        await fetch(`/api/admin/teams/${created.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ memberIds: selectedMemberIds }),
        });
        const updated = await fetch(`/api/admin/teams/${created.id}`).then((r) => r.json());
        setTeams((prev) => [updated, ...prev]);
      } else {
        setTeams((prev) => [created, ...prev]);
      }
      setCreateOpen(false);
    }
    setSaving(false);
  }

  async function handleEdit() {
    if (!editTeam) return;
    setSaving(true);
    const res = await fetch(`/api/admin/teams/${editTeam.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, managerId: form.managerId || null, memberIds: selectedMemberIds }),
    });
    const updated = await res.json();
    if (!updated.error) {
      setTeams((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      if (detailTeam?.id === updated.id) setDetailTeam((d) => d ? { ...updated, stats: d.stats } : null);
    }
    setEditTeam(null);
    setSaving(false);
  }

  async function handleDelete(id: string) {
    if (!confirm("Team wirklich löschen?")) return;
    await fetch(`/api/admin/teams/${id}`, { method: "DELETE" });
    setTeams((prev) => prev.filter((t) => t.id !== id));
    if (detailTeam?.id === id) setDetailTeam(null);
  }

  function toggleMember(userId: string) {
    setSelectedMemberIds((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    );
  }

  const managerOptions = allUsers.filter((u) => u.role === "MANAGER" || u.role === "ADMIN");
  const salesOptions = allUsers.filter((u) => u.role === "SALES");

  if (loading) return <div className="text-center py-16 text-gray-400">Lade Teams...</div>;

  return (
    <div className="flex gap-6 h-full">
      {/* ── Left: Team List ── */}
      <div className="flex-1 min-w-0 space-y-4">
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-500">{teams.length} Team{teams.length !== 1 ? "s" : ""}</p>
          {isAdmin && (
            <Button onClick={openCreate} size="sm">
              <Plus className="h-4 w-4 mr-1.5" />
              Team erstellen
            </Button>
          )}
        </div>

        {teams.length === 0 ? (
          <Card>
            <CardContent className="py-16 text-center text-gray-400">
              <Users className="h-10 w-10 mx-auto mb-3 opacity-30" />
              <p className="text-sm">Noch keine Teams. Erstelle das erste Team.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {teams.map((team) => (
              <Card
                key={team.id}
                className={`cursor-pointer transition-shadow hover:shadow-md ${detailTeam?.id === team.id ? "ring-2 ring-[var(--primary)]" : ""}`}
                onClick={() => openDetail(team)}
              >
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-semibold text-gray-900 text-sm">{team.name}</h3>
                        <Badge variant="secondary" className="text-[10px]">
                          {team.members.length} Vertriebler
                        </Badge>
                        {team.manager && (
                          <Badge className="text-[10px] bg-purple-100 text-purple-700 border-0">
                            TL: {team.manager.name}
                          </Badge>
                        )}
                      </div>
                      {team.description && (
                        <p className="text-xs text-gray-400 mt-1 truncate">{team.description}</p>
                      )}
                      <div className="flex flex-wrap gap-1 mt-2">
                        {team.members.slice(0, 5).map((m) => (
                          <span key={m.id} className="text-[10px] bg-gray-100 text-gray-600 rounded-full px-2 py-0.5">
                            {m.user.name}
                          </span>
                        ))}
                        {team.members.length > 5 && (
                          <span className="text-[10px] text-gray-400">+{team.members.length - 5} mehr</span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 flex-shrink-0">
                      {isAdmin && (
                        <>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-8 w-8 p-0"
                            onClick={(e) => { e.stopPropagation(); openEdit(team); }}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-8 w-8 p-0 text-red-500 hover:text-red-700 hover:bg-red-50"
                            onClick={(e) => { e.stopPropagation(); handleDelete(team.id); }}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </>
                      )}
                      <ChevronRight className="h-4 w-4 text-gray-300" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* ── Right: Team Detail ── */}
      {detailTeam && (
        <div className="w-80 flex-shrink-0 space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-start justify-between">
                <CardTitle className="text-base">{detailTeam.name}</CardTitle>
                <button onClick={() => setDetailTeam(null)} className="text-gray-400 hover:text-gray-600">
                  <X className="h-4 w-4" />
                </button>
              </div>
              {detailTeam.description && (
                <p className="text-xs text-gray-400">{detailTeam.description}</p>
              )}
            </CardHeader>
            <CardContent className="space-y-4">
              {detailTeam.manager && (
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400 mb-1">Teamleiter</p>
                  <div className="flex items-center gap-2">
                    <div className="h-7 w-7 rounded-full bg-purple-100 flex items-center justify-center text-purple-700 text-xs font-bold">
                      {detailTeam.manager.name.charAt(0)}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">{detailTeam.manager.name}</p>
                      <p className="text-[10px] text-gray-400">{detailTeam.manager.email}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Stats */}
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400 mb-2">Statistiken (dieses Jahr)</p>
                {detailLoading ? (
                  <p className="text-xs text-gray-400">Lade...</p>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <div className="bg-green-50 rounded-lg p-2.5">
                      <Euro className="h-4 w-4 text-green-600 mb-1" />
                      <p className="text-xs text-gray-500">Provision</p>
                      <p className="text-sm font-bold text-green-700">{formatCurrency(detailTeam.stats.totalSalesCommission)}</p>
                    </div>
                    <div className="bg-yellow-50 rounded-lg p-2.5">
                      <Trophy className="h-4 w-4 text-yellow-600 mb-1" />
                      <p className="text-xs text-gray-500">Deals gewonnen</p>
                      <p className="text-sm font-bold text-yellow-700">{detailTeam.stats.wonDeals}</p>
                    </div>
                    <div className="bg-blue-50 rounded-lg p-2.5">
                      <FileText className="h-4 w-4 text-blue-600 mb-1" />
                      <p className="text-xs text-gray-500">Verträge</p>
                      <p className="text-sm font-bold text-blue-700">{detailTeam.stats.contractCount}</p>
                    </div>
                    <div className="bg-gray-50 rounded-lg p-2.5">
                      <Euro className="h-4 w-4 text-gray-500 mb-1" />
                      <p className="text-xs text-gray-500">Anbieter</p>
                      <p className="text-sm font-bold text-gray-700">{formatCurrency(detailTeam.stats.totalProviderCommission)}</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Members */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                    Vertriebler ({detailTeam.members.length})
                  </p>
                  {isAdmin && (
                    <button
                      onClick={() => openEdit(detailTeam)}
                      className="text-[11px] text-[var(--primary)] hover:underline flex items-center gap-1"
                    >
                      <UserPlus className="h-3 w-3" />
                      Bearbeiten
                    </button>
                  )}
                </div>
                {detailTeam.members.length === 0 ? (
                  <p className="text-xs text-gray-400">Keine Vertriebler zugewiesen.</p>
                ) : (
                  <div className="space-y-1.5">
                    {detailTeam.members.map((m) => (
                      <div key={m.id} className="flex items-center gap-2">
                        <div className="h-6 w-6 rounded-full bg-[var(--primary)]/10 flex items-center justify-center text-[var(--primary)] text-[10px] font-bold flex-shrink-0">
                          {m.user.name.charAt(0)}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-gray-900 truncate">{m.user.name}</p>
                          <p className="text-[10px] text-gray-400 truncate">{m.user.email}</p>
                        </div>
                        {!m.user.active && (
                          <Badge variant="secondary" className="text-[9px] ml-auto">inaktiv</Badge>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* ── Create Dialog ── */}
      <Dialog open={isAdmin && createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Neues Team erstellen</DialogTitle>
          </DialogHeader>
          <TeamForm
            form={form}
            setForm={setForm}
            selectedMemberIds={selectedMemberIds}
            toggleMember={toggleMember}
            managerOptions={managerOptions}
            salesOptions={salesOptions}
            onSave={handleCreate}
            onCancel={() => setCreateOpen(false)}
            saving={saving}
          />
        </DialogContent>
      </Dialog>

      {/* ── Edit Dialog ── */}
      <Dialog open={isAdmin && !!editTeam} onOpenChange={(o) => { if (!o) setEditTeam(null); }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Team bearbeiten</DialogTitle>
          </DialogHeader>
          <TeamForm
            form={form}
            setForm={setForm}
            selectedMemberIds={selectedMemberIds}
            toggleMember={toggleMember}
            managerOptions={managerOptions}
            salesOptions={salesOptions}
            onSave={handleEdit}
            onCancel={() => setEditTeam(null)}
            saving={saving}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}

interface TeamFormProps {
  form: { name: string; description: string; managerId: string };
  setForm: React.Dispatch<React.SetStateAction<{ name: string; description: string; managerId: string }>>;
  selectedMemberIds: string[];
  toggleMember: (id: string) => void;
  managerOptions: UserBrief[];
  salesOptions: UserBrief[];
  onSave: () => void;
  onCancel: () => void;
  saving: boolean;
}

function TeamForm({
  form, setForm, selectedMemberIds, toggleMember,
  managerOptions, salesOptions, onSave, onCancel, saving,
}: TeamFormProps) {
  return (
    <div className="space-y-4">
      <div>
        <Label>Name *</Label>
        <Input
          value={form.name}
          onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
          placeholder="z.B. Team Nord"
          className="mt-1"
        />
      </div>
      <div>
        <Label>Beschreibung</Label>
        <Input
          value={form.description}
          onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
          placeholder="Optional"
          className="mt-1"
        />
      </div>
      <div>
        <Label>Teamleiter</Label>
        <Select
          value={form.managerId || "none"}
          onValueChange={(v) => setForm((f) => ({ ...f, managerId: v === "none" ? "" : v }))}
        >
          <SelectTrigger className="mt-1">
            <SelectValue placeholder="Kein Teamleiter" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none">Kein Teamleiter</SelectItem>
            {managerOptions.map((u) => (
              <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div>
        <Label>Vertriebler</Label>
        <div className="mt-1 border rounded-lg divide-y max-h-48 overflow-y-auto">
          {salesOptions.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-4">Keine Vertriebler vorhanden</p>
          ) : (
            salesOptions.map((u) => {
              const checked = selectedMemberIds.includes(u.id);
              return (
                <label key={u.id} className="flex items-center gap-3 px-3 py-2 cursor-pointer hover:bg-gray-50">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleMember(u.id)}
                    className="accent-[var(--primary)]"
                  />
                  <div>
                    <p className="text-sm font-medium text-gray-900">{u.name}</p>
                    <p className="text-[10px] text-gray-400">{u.email}</p>
                  </div>
                </label>
              );
            })
          )}
        </div>
        {selectedMemberIds.length > 0 && (
          <p className="text-[11px] text-gray-400 mt-1">{selectedMemberIds.length} ausgewählt</p>
        )}
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <Button variant="ghost" onClick={onCancel} disabled={saving}>Abbrechen</Button>
        <Button onClick={onSave} disabled={saving || !form.name}>
          {saving ? "Speichern..." : "Speichern"}
        </Button>
      </div>
    </div>
  );
}
