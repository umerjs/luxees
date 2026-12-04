"use client";

import { useState, useMemo, useCallback } from "react";
import AdminLayout from "@/app/layouts/AdminLayout";
import { RouteGuard } from "@/app/router/RouteGuard";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/shared/lib/supabase/client";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { Textarea } from "@/shared/ui/textarea";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/ui/card";
import { Badge } from "@/shared/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import { Separator } from "@/shared/ui/separator";
import {
  Users,
  Shield,
  UserPlus,
  Trash2,
  Truck,
  Package,
  MessageSquare,
  Briefcase,
  Mail,
  Phone,
  Calendar,
  StickyNote,
  Power,
  PowerOff,
  UserCheck,
  Pen,
  Clock,
  Eye,
  ChevronRight,
} from "lucide-react";
import { SearchInput } from "@/shared/ui/SearchInput";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/shared/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/shared/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { format } from "date-fns";

interface EmployeeNote {
  id: string;
  employee_user_id: string;
  author_user_id: string;
  author_name: string;
  note: string;
  note_type: string;
  created_at: string;
}

interface Employee {
  id: string;
  email: string;
  full_name: string | null;
  phone: string | null;
  role: string;
  active: boolean;
  hired_at: string | null;
  hired_from_application_id: string | null;
  profile_created_at: string;
  notes: EmployeeNote[];
}

const ROLE_CONFIG: Record<
  string,
  { icon: React.ElementType; label: string; description: string }
> = {
  admin: { icon: Shield, label: "Admin", description: "Full system access" },
  delivery: {
    icon: Truck,
    label: "Delivery",
    description: "Manage shipments & deliveries",
  },
  warehouse: {
    icon: Package,
    label: "Warehouse",
    description: "Inventory & stock management",
  },
  support: {
    icon: MessageSquare,
    label: "Support",
    description: "Customer support & tickets",
  },
  product_manager: {
    icon: Briefcase,
    label: "Product Manager",
    description: "Products, collections & pricing",
  },
  content_creator: {
    icon: Pen,
    label: "Content Creator",
    description: "Blog, content & media",
  },
  employee: {
    icon: UserCheck,
    label: "Employee",
    description: "General employee access",
  },
};

const NOTE_TYPES = [
  { value: "general", label: "General" },
  { value: "performance", label: "Performance" },
  { value: "warning", label: "Warning" },
  { value: "praise", label: "Praise" },
];

function getRoleBadgeClasses(role: string, active: boolean): string {
  if (!active) return "bg-muted text-muted-foreground border-border";
  switch (role) {
    case "admin":
      return "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30";
    case "delivery":
      return "bg-blue-500/15 text-blue-700 dark:text-blue-400 border-blue-500/30";
    case "warehouse":
      return "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30";
    case "support":
      return "bg-rose-500/15 text-rose-700 dark:text-rose-400 border-rose-500/30";
    case "product_manager":
      return "bg-violet-500/15 text-violet-700 dark:text-violet-400 border-violet-500/30";
    case "content_creator":
      return "bg-orange-500/15 text-orange-700 dark:text-orange-400 border-orange-500/30";
    default:
      return "bg-primary/10 text-primary border-primary/20";
  }
}

function getNoteTypeBadge(type: string): string {
  switch (type) {
    case "warning":
      return "bg-destructive/15 text-destructive border-destructive/30";
    case "praise":
      return "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30";
    case "performance":
      return "bg-blue-500/15 text-blue-700 dark:text-blue-400 border-blue-500/30";
    default:
      return "bg-muted text-muted-foreground border-border";
  }
}

export default function AdminEmployees() {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("active");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(
    null,
  );
  const [detailOpen, setDetailOpen] = useState(false);
  const [newEmail, setNewEmail] = useState("");
  const [newRole, setNewRole] = useState("delivery");
  const [noteText, setNoteText] = useState("");
  const [noteType, setNoteType] = useState("general");

  const queryClient = useQueryClient();

  const { data: employees = [], isLoading } = useQuery({
    queryKey: ["admin-employees"],
    queryFn: async () => {
      const { data, error } =
        await supabase.functions.invoke("get-admin-users");
      if (error) throw error;
      // Normalize data for backward compatibility with older edge function
      return ((data || []) as Record<string, unknown>[]).map(
        (emp): Employee => ({
          id: emp.id as string,
          email: emp.email as string,
          full_name: (emp.full_name as string | null) ?? null,
          phone: (emp.phone as string | null) ?? null,
          role: (emp.role as string) || "user",
          active: (emp.active as boolean) ?? true,
          hired_at: (emp.hired_at as string | null) ?? null,
          hired_from_application_id:
            (emp.hired_from_application_id as string | null) ?? null,
          profile_created_at: (emp.profile_created_at as string) || "",
          notes: (emp.notes as EmployeeNote[]) || [],
        }),
      );
    },
  });

  const manageRoleMutation = useMutation({
    mutationFn: async ({
      userId,
      email,
      role,
    }: {
      userId?: string;
      email?: string;
      role: string;
    }) => {
      const { data, error } = await supabase.functions.invoke(
        "manage-employee-role",
        {
          body: { userId, email, role },
        },
      );
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-employees"] });
      setIsAddDialogOpen(false);
      setNewEmail("");
      toast("Success", { description: "Employee role updated." });
    },
    onError: (error: Error) => {
      toast.error("Error", { description: error.message });
    },
  });

  const toggleActiveMutation = useMutation({
    mutationFn: async ({
      userId,
      active,
    }: {
      userId: string;
      active: boolean;
    }) => {
      const { error } = await supabase
        .from("user_roles")
        .update({ active })
        .eq("user_id", userId);
      if (error) throw error;
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ["admin-employees"] });
      toast(vars.active ? "Employee Activated" : "Employee Deactivated", {
        description: vars.active
          ? "Employee access restored."
          : "Employee access suspended.",
      });
      if (selectedEmployee) {
        setSelectedEmployee({ ...selectedEmployee, active: vars.active });
      }
    },
    onError: (error: Error) => {
      toast.error("Error", { description: error.message });
    },
  });

  const addNoteMutation = useMutation({
    mutationFn: async ({
      employeeId,
      note,
      noteType: type,
    }: {
      employeeId: string;
      note: string;
      noteType: string;
    }) => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");
      const { error } = await supabase
        .from("employee_notes")
        .insert({
          employee_user_id: employeeId,
          author_user_id: user.id,
          note,
          note_type: type,
        });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-employees"] });
      setNoteText("");
      setNoteType("general");
      toast("Note Added", { description: "Employee note saved." });
    },
    onError: (error: Error) => {
      toast.error("Error", { description: error.message });
    },
  });

  const deleteNoteMutation = useMutation({
    mutationFn: async (noteId: string) => {
      const { error } = await supabase
        .from("employee_notes")
        .delete()
        .eq("id", noteId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-employees"] });
      toast("Note Deleted");
    },
    onError: (error: Error) => {
      toast.error("Error", { description: error.message });
    },
  });

  const filteredEmployees = useMemo(() => {
    return employees.filter((emp) => {
      const matchesSearch =
        emp.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
        emp.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        emp.role.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesTab = activeTab === "active" ? emp.active : !emp.active;
      return matchesSearch && matchesTab;
    });
  }, [employees, searchQuery, activeTab]);

  const stats = useMemo(() => {
    const active = employees.filter((e) => e.active).length;
    const inactive = employees.filter((e) => !e.active).length;
    const roleBreakdown: Record<string, number> = {};
    employees
      .filter((e) => e.active)
      .forEach((e) => {
        roleBreakdown[e.role] = (roleBreakdown[e.role] || 0) + 1;
      });
    return { active, inactive, total: employees.length, roleBreakdown };
  }, [employees]);

  const openDetail = useCallback((emp: Employee) => {
    setSelectedEmployee(emp);
    setDetailOpen(true);
    setNoteText("");
    setNoteType("general");
  }, []);

  return (
    <RouteGuard requiredRole="admin">
      <AdminLayout>
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
          {/* Header */}
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <h1 className="text-3xl font-bold text-foreground flex items-center gap-3">
                <Users className="h-8 w-8 text-primary" />
                Employee Management
              </h1>
              <p className="text-muted-foreground mt-1">
                Manage your team, assign roles, and track performance
              </p>
            </div>
            <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
              <DialogTrigger asChild>
                <Button className="gap-2">
                  <UserPlus className="h-4 w-4" />
                  Add Employee
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add New Employee</DialogTitle>
                  <DialogDescription>
                    Enter the email of an existing user to assign them an
                    employee role.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label>User Email</Label>
                    <Input
                      placeholder="employee@example.com"
                      value={newEmail}
                      onChange={(e) => setNewEmail(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Assign Role</Label>
                    <Select value={newRole} onValueChange={setNewRole}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a role" />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(ROLE_CONFIG).map(([key, config]) => (
                          <SelectItem key={key} value={key}>
                            <span className="flex items-center gap-2">
                              <config.icon className="h-3.5 w-3.5" />
                              {config.label}
                            </span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {ROLE_CONFIG[newRole] && (
                      <p className="text-xs text-muted-foreground">
                        {ROLE_CONFIG[newRole].description}
                      </p>
                    )}
                  </div>
                </div>
                <DialogFooter>
                  <Button
                    variant="outline"
                    onClick={() => setIsAddDialogOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={() =>
                      manageRoleMutation.mutate({
                        email: newEmail,
                        role: newRole,
                      })
                    }
                    disabled={!newEmail || manageRoleMutation.isPending}
                  >
                    {manageRoleMutation.isPending
                      ? "Adding..."
                      : "Add Employee"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-4">
                <p className="text-sm text-muted-foreground">Total Staff</p>
                <p className="text-2xl font-bold text-foreground">
                  {stats.total}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-sm text-muted-foreground">Active</p>
                <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                  {stats.active}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-sm text-muted-foreground">Inactive</p>
                <p className="text-2xl font-bold text-destructive">
                  {stats.inactive}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-sm text-muted-foreground">Roles</p>
                <p className="text-2xl font-bold text-foreground">
                  {Object.keys(stats.roleBreakdown).length}
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Role Breakdown */}
          {Object.keys(stats.roleBreakdown).length > 0 && (
            <div className="flex flex-wrap gap-2">
              {Object.entries(stats.roleBreakdown).map(([role, count]) => {
                const config = ROLE_CONFIG[role];
                if (!config) return null;
                const Icon = config.icon;
                return (
                  <Badge
                    key={role}
                    variant="outline"
                    className={`gap-1.5 px-3 py-1.5 ${getRoleBadgeClasses(role, true)}`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {config.label}: {count}
                  </Badge>
                );
              })}
            </div>
          )}

          {/* Tabs & Search */}
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
              <TabsList>
                <TabsTrigger value="active" className="gap-2">
                  <Power className="h-3.5 w-3.5" />
                  Active ({stats.active})
                </TabsTrigger>
                <TabsTrigger value="inactive" className="gap-2">
                  <PowerOff className="h-3.5 w-3.5" />
                  Inactive ({stats.inactive})
                </TabsTrigger>
              </TabsList>
              <SearchInput
                placeholder="Search by name, email or role..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onClear={() => setSearchQuery("")}
                containerClassName="w-full sm:w-80"
              />
            </div>

            <TabsContent value={activeTab} className="mt-4">
              <Card>
                <CardContent className="p-0">
                  {isLoading ? (
                    <div className="text-center py-12 text-muted-foreground">
                      Loading employees...
                    </div>
                  ) : filteredEmployees.length === 0 ? (
                    <div className="text-center py-12 text-muted-foreground">
                      <Users className="h-10 w-10 mx-auto mb-3 opacity-30" />
                      <p>No {activeTab} employees found</p>
                    </div>
                  ) : (
                    <div className="divide-y divide-border">
                      {filteredEmployees.map((employee) => {
                        const config = ROLE_CONFIG[employee.role] || {
                          icon: Users,
                          label: employee.role,
                          description: "",
                        };
                        const Icon = config.icon;
                        return (
                          <div
                            key={employee.id}
                            className="flex items-center justify-between p-4 hover:bg-muted/50 transition-colors cursor-pointer group"
                            onClick={() => openDetail(employee)}
                          >
                            <div className="flex items-center gap-4 min-w-0">
                              <div
                                className={`h-11 w-11 rounded-full flex items-center justify-center text-sm font-bold shrink-0 ${
                                  employee.active
                                    ? "bg-primary/10 text-primary"
                                    : "bg-muted text-muted-foreground"
                                }`}
                              >
                                {(employee.full_name || employee.email)
                                  .slice(0, 2)
                                  .toUpperCase()}
                              </div>
                              <div className="min-w-0">
                                <p
                                  className={`font-medium truncate ${!employee.active ? "text-muted-foreground" : "text-foreground"}`}
                                >
                                  {employee.full_name || "No Name Set"}
                                </p>
                                <p className="text-sm text-muted-foreground truncate">
                                  {employee.email}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-3 shrink-0">
                              {employee.notes.length > 0 && (
                                <Badge
                                  variant="outline"
                                  className="gap-1 text-xs"
                                >
                                  <StickyNote className="h-3 w-3" />
                                  {employee.notes.length}
                                </Badge>
                              )}
                              <Badge
                                variant="outline"
                                className={`gap-1.5 ${getRoleBadgeClasses(employee.role, employee.active)}`}
                              >
                                <Icon className="h-3.5 w-3.5" />
                                {config.label}
                              </Badge>
                              {!employee.active && (
                                <Badge
                                  variant="outline"
                                  className="bg-destructive/10 text-destructive border-destructive/20 text-xs"
                                >
                                  Inactive
                                </Badge>
                              )}
                              <ChevronRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          {/* Employee Detail Dialog */}
          <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
            <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
              {selectedEmployee && (
                <>
                  <DialogHeader>
                    <DialogTitle className="flex items-center gap-3">
                      <div
                        className={`h-10 w-10 rounded-full flex items-center justify-center text-sm font-bold ${
                          selectedEmployee.active
                            ? "bg-primary/10 text-primary"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {(selectedEmployee.full_name || selectedEmployee.email)
                          .slice(0, 2)
                          .toUpperCase()}
                      </div>
                      <div>
                        <span>
                          {selectedEmployee.full_name || "No Name Set"}
                        </span>
                        {!selectedEmployee.active && (
                          <Badge
                            variant="outline"
                            className="ml-2 bg-destructive/10 text-destructive border-destructive/20 text-xs"
                          >
                            Inactive
                          </Badge>
                        )}
                      </div>
                    </DialogTitle>
                  </DialogHeader>

                  {/* Contact Info */}
                  <div className="space-y-3 pt-2">
                    <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                      <span className="flex items-center gap-1.5">
                        <Mail className="h-3.5 w-3.5" />
                        {selectedEmployee.email}
                      </span>
                      {selectedEmployee.phone && (
                        <span className="flex items-center gap-1.5">
                          <Phone className="h-3.5 w-3.5" />
                          {selectedEmployee.phone}
                        </span>
                      )}
                      {selectedEmployee.hired_at && (
                        <span className="flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5" />
                          Hired{" "}
                          {format(new Date(selectedEmployee.hired_at), "PPP")}
                        </span>
                      )}
                    </div>
                    {selectedEmployee.hired_from_application_id && (
                      <p className="text-xs text-muted-foreground italic">
                        Hired from job application
                      </p>
                    )}
                  </div>

                  <Separator />

                  {/* Role & Status Management */}
                  <div className="space-y-4">
                    <h3 className="text-sm font-semibold text-foreground">
                      Role & Status
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Current Role</Label>
                        <Select
                          value={selectedEmployee.role}
                          onValueChange={(val) => {
                            manageRoleMutation.mutate(
                              { userId: selectedEmployee.id, role: val },
                              {
                                onSuccess: () => {
                                  setSelectedEmployee({
                                    ...selectedEmployee,
                                    role: val,
                                  });
                                },
                              },
                            );
                          }}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {Object.entries(ROLE_CONFIG).map(([key, cfg]) => (
                              <SelectItem key={key} value={key}>
                                <span className="flex items-center gap-2">
                                  <cfg.icon className="h-3.5 w-3.5" />
                                  {cfg.label}
                                </span>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        {ROLE_CONFIG[selectedEmployee.role] && (
                          <p className="text-xs text-muted-foreground">
                            {ROLE_CONFIG[selectedEmployee.role].description}
                          </p>
                        )}
                      </div>
                      <div className="space-y-2">
                        <Label>Status</Label>
                        <div className="flex gap-2">
                          <Button
                            variant={
                              selectedEmployee.active ? "default" : "outline"
                            }
                            size="sm"
                            className="flex-1 gap-1.5"
                            onClick={() =>
                              toggleActiveMutation.mutate({
                                userId: selectedEmployee.id,
                                active: true,
                              })
                            }
                            disabled={
                              selectedEmployee.active ||
                              toggleActiveMutation.isPending
                            }
                          >
                            <Power className="h-3.5 w-3.5" />
                            Active
                          </Button>
                          <Button
                            variant={
                              !selectedEmployee.active
                                ? "destructive"
                                : "outline"
                            }
                            size="sm"
                            className="flex-1 gap-1.5"
                            onClick={() =>
                              toggleActiveMutation.mutate({
                                userId: selectedEmployee.id,
                                active: false,
                              })
                            }
                            disabled={
                              !selectedEmployee.active ||
                              toggleActiveMutation.isPending
                            }
                          >
                            <PowerOff className="h-3.5 w-3.5" />
                            Deactivate
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>

                  <Separator />

                  {/* Notes Section */}
                  <div className="space-y-4">
                    <h3 className="text-sm font-semibold text-foreground">
                      Admin Notes
                    </h3>

                    {/* Add Note */}
                    <div className="space-y-3 p-4 rounded-lg border border-border bg-muted/30">
                      <div className="flex gap-2">
                        <Select value={noteType} onValueChange={setNoteType}>
                          <SelectTrigger className="w-36">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {NOTE_TYPES.map((t) => (
                              <SelectItem key={t.value} value={t.value}>
                                {t.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <Textarea
                        placeholder="Add a note about this employee..."
                        value={noteText}
                        onChange={(e) => setNoteText(e.target.value)}
                        rows={2}
                      />
                      <Button
                        size="sm"
                        onClick={() =>
                          addNoteMutation.mutate({
                            employeeId: selectedEmployee.id,
                            note: noteText,
                            noteType,
                          })
                        }
                        disabled={!noteText.trim() || addNoteMutation.isPending}
                      >
                        {addNoteMutation.isPending ? "Saving..." : "Add Note"}
                      </Button>
                    </div>

                    {/* Existing Notes */}
                    {selectedEmployee.notes.length === 0 ? (
                      <p className="text-sm text-muted-foreground text-center py-4">
                        No notes yet
                      </p>
                    ) : (
                      <div className="space-y-2 max-h-60 overflow-y-auto">
                        {selectedEmployee.notes.map((note) => (
                          <div
                            key={note.id}
                            className="p-3 rounded-lg border border-border bg-card text-sm space-y-1.5"
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <Badge
                                  variant="outline"
                                  className={`text-xs ${getNoteTypeBadge(note.note_type)}`}
                                >
                                  {note.note_type}
                                </Badge>
                                <span className="text-xs text-muted-foreground">
                                  by {note.author_name}
                                </span>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="text-xs text-muted-foreground flex items-center gap-1">
                                  <Clock className="h-3 w-3" />
                                  {format(
                                    new Date(note.created_at),
                                    "MMM d, yyyy",
                                  )}
                                </span>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-6 w-6 text-destructive hover:bg-destructive/10"
                                  onClick={() =>
                                    deleteNoteMutation.mutate(note.id)
                                  }
                                >
                                  <Trash2 className="h-3 w-3" />
                                </Button>
                              </div>
                            </div>
                            <p className="text-foreground">{note.note}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <Separator />

                  {/* Remove Employee */}
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        variant="outline"
                        className="w-full text-destructive hover:bg-destructive/10 border-destructive/30 gap-2"
                      >
                        <Trash2 className="h-4 w-4" />
                        Remove Employee Access
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>
                          Remove Employee Access?
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                          This will remove the {selectedEmployee.role} role from{" "}
                          {selectedEmployee.email}. They will become a regular
                          customer.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() => {
                            manageRoleMutation.mutate(
                              { userId: selectedEmployee.id, role: "user" },
                              { onSuccess: () => setDetailOpen(false) },
                            );
                          }}
                          className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                          Remove Access
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </>
              )}
            </DialogContent>
          </Dialog>
        </main>
      </AdminLayout>
    </RouteGuard>
  );
}
