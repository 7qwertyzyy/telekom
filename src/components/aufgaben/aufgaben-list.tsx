"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { TaskFormDialog } from "./task-form-dialog";
import { CheckSquare, Clock, AlertTriangle, Plus, Phone, MessageSquare, Mail } from "lucide-react";
import { formatDate, taskTypeLabels } from "@/lib/utils";

interface Task {
  id: string;
  title: string;
  taskType: string;
  status: string;
  priority: string;
  dueDate: string | null;
  autoCreated: boolean;
  resultNote: string | null;
  customer: { id: string; firstName: string; lastName: string; phone: string | null } | null;
  assignedUser: { name: string } | null;
  contract: { tariffName: string; contractType: string } | null;
}

const priorityBg: Record<string, string> = {
  SEHR_HOCH: "border-l-red-500",
  HOCH: "border-l-orange-400",
  MITTEL: "border-l-blue-400",
  NIEDRIG: "border-l-gray-300",
};

const taskIcons: Record<string, React.ReactNode> = {
  ANRUF: <Phone className="h-4 w-4" />,
  WHATSAPP: <MessageSquare className="h-4 w-4 text-green-500" />,
  EMAIL: <Mail className="h-4 w-4" />,
};

export function AufgabenList({ userRole, userId }: { userRole: string; userId: string }) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<"today" | "overdue" | "all">("today");
  const [showNewTask, setShowNewTask] = useState(false);

  async function fetchTasks() {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        ...(view === "today" ? { today: "true" } : {}),
        ...(view === "overdue" ? { overdue: "true" } : {}),
        ...(view === "all" ? { allOpen: "true" } : {}),
      });
      const res = await fetch(`/api/aufgaben?${params}`);
      const data = await res.json();
      setTasks(Array.isArray(data) ? data : []);
    } finally {
      setLoading(false);
    }
  }

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { fetchTasks(); }, [view]);

  async function completeTask(taskId: string) {
    const res = await fetch(`/api/aufgaben/${taskId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "ERLEDIGT" }),
    });
    if (res.ok) {
      setTasks((prev) => prev.filter((t) => t.id !== taskId));
    }
  }

  async function snoozeTask(taskId: string) {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const res = await fetch(`/api/aufgaben/${taskId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "VERSCHOBEN", dueDate: tomorrow }),
    });
    if (res.ok) {
      fetchTasks();
    }
  }

  const overdueCount = tasks.filter((t) => t.status === "UEBERFAELLIG").length;
  const isAdmin = userRole === "ADMIN" || userRole === "MANAGER";

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex gap-2">
          {["today", "overdue", "all"].map((v) => (
            <button
              key={v}
              onClick={() => setView(v as typeof view)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                view === v
                  ? "bg-[var(--primary)] text-white"
                  : "bg-white border border-gray-200 text-gray-700 hover:bg-gray-50"
              }`}
            >
              {v === "today" ? "Heute" : v === "overdue" ? `Überfällig (${overdueCount})` : "Alle offen"}
            </button>
          ))}
        </div>
        <Button size="sm" onClick={() => setShowNewTask(true)}>
          <Plus className="h-4 w-4 mr-1" /> Neue Aufgabe
        </Button>
      </div>

      {/* Überfällig-Banner */}
      {overdueCount > 0 && view === "today" && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-center gap-3">
          <AlertTriangle className="h-5 w-5 text-red-500 flex-shrink-0" />
          <div>
            <p className="font-semibold text-red-800">
              {overdueCount} überfällige Aufgabe{overdueCount !== 1 ? "n" : ""}
            </p>
            <p className="text-sm text-red-600">Diese Aufgaben sind dringend zu erledigen!</p>
          </div>
        </div>
      )}

      {/* Aufgaben */}
      {loading ? (
        <div className="text-center py-12 text-gray-400">Lade Aufgaben...</div>
      ) : tasks.length === 0 ? (
        <Card>
          <CardContent className="text-center py-12">
            <CheckSquare className="h-12 w-12 text-green-300 mx-auto mb-3" />
            <p className="text-gray-500">
              {view === "today" ? "Keine Aufgaben für heute!" :
               view === "overdue" ? "Keine überfälligen Aufgaben!" :
               "Keine offenen Aufgaben!"}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {tasks.map((task) => (
            <div
              key={task.id}
              className={`bg-white border border-gray-200 border-l-4 rounded-xl p-4 hover:shadow-sm transition-shadow ${priorityBg[task.priority]}`}
            >
              <div className="flex items-start gap-3">
                <div className={`p-2 rounded-lg flex-shrink-0 ${
                  task.status === "UEBERFAELLIG" ? "bg-red-100" :
                  task.priority === "SEHR_HOCH" ? "bg-red-50" :
                  task.priority === "HOCH" ? "bg-orange-50" :
                  "bg-gray-50"
                }`}>
                  {taskIcons[task.taskType] || <Clock className="h-4 w-4" />}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-medium text-gray-900">{task.title}</p>
                    <div className="flex items-center gap-1 flex-shrink-0">
                      {task.status === "UEBERFAELLIG" && (
                        <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full font-medium">
                          Überfällig
                        </span>
                      )}
                      {task.autoCreated && (
                        <span className="text-xs bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full">Auto</span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 mt-1 flex-wrap">
                    {task.customer && (
                      <Link
                        href={`/kunden/${task.customer.id}`}
                        className="text-xs text-[var(--primary)] hover:underline font-medium"
                      >
                        {task.customer.firstName} {task.customer.lastName}
                      </Link>
                    )}
                    {task.contract && (
                      <span className="text-xs text-gray-500">{task.contract.tariffName}</span>
                    )}
                    {task.dueDate && (
                      <span className={`text-xs ${
                        task.status === "UEBERFAELLIG" ? "text-red-600 font-medium" : "text-gray-400"
                      }`}>
                        Fällig: {formatDate(task.dueDate)}
                      </span>
                    )}
                    {task.assignedUser && isAdmin && (
                      <span className="text-xs text-gray-400">→ {task.assignedUser.name}</span>
                    )}
                  </div>

                  {task.customer?.phone && (
                    <a
                      href={`tel:${task.customer.phone}`}
                      className="text-xs text-gray-400 hover:text-[var(--primary)] mt-1 flex items-center gap-1 w-fit"
                    >
                      <Phone className="h-3 w-3" />
                      {task.customer.phone}
                    </a>
                  )}
                </div>

                <div className="flex flex-col gap-1 flex-shrink-0">
                  <Button size="sm" onClick={() => completeTask(task.id)} className="text-xs h-7">
                    Erledigt
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => snoozeTask(task.id)} className="text-xs h-7">
                    Morgen
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showNewTask && (
        <TaskFormDialog
          onClose={() => setShowNewTask(false)}
          onSaved={() => { setShowNewTask(false); fetchTasks(); }}
        />
      )}
    </div>
  );
}
