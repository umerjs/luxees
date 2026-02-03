import { useState } from "react";
import { AdminNavigation } from "@/components/admin/AdminNavigation";
import { ProtectedAdminRoute } from "@/components/admin/ProtectedAdminRoute";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Users, Search, Shield, UserPlus, Trash2, Truck, Package, MessageSquare, Briefcase, Plus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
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
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface Employee {
  id: string;
  email: string;
  full_name: string | null;
  role: string;
}

const ROLE_CONFIG: Record<string, { icon: any; color: string; label: string }> = {
  admin: { icon: Shield, color: "bg-purple-100 text-purple-700 border-purple-200", label: "Admin" },
  delivery: { icon: Truck, color: "bg-blue-100 text-blue-700 border-blue-200", label: "Delivery" },
  warehouse: { icon: Package, color: "bg-orange-100 text-orange-700 border-orange-200", label: "Warehouse" },
  support: { icon: MessageSquare, color: "bg-pink-100 text-pink-700 border-pink-200", label: "Support" },
  product_manager: { icon: Briefcase, color: "bg-green-100 text-green-700 border-green-200", label: "Product Mgr" },
  content_creator: { icon: Package, color: "bg-indigo-100 text-indigo-700 border-indigo-200", label: "Content" },
};

export default function AdminEmployees() {
  const [searchQuery, setSearchQuery] = useState("");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [newEmail, setNewEmail] = useState("");
  const [newRole, setNewRole] = useState("delivery");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: employees, isLoading } = useQuery({
    queryKey: ["admin-employees"],
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke("get-admin-users");
      if (error) throw error;
      return data as Employee[];
    },
  });

  const manageRoleMutation = useMutation({
    mutationFn: async ({ userId, email, role }: { userId?: string; email?: string; role: string }) => {
      const { data, error } = await supabase.functions.invoke('manage-employee-role', {
        body: { userId, email, role }
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-employees"] });
      setIsAddDialogOpen(false);
      setNewEmail("");
      toast({
        title: "Success",
        description: "Employee role updated successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update role. Please try again.",
        variant: "destructive",
      });
    },
  });

  const filteredEmployees = employees?.filter(emp =>
    emp.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
    emp.full_name?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <ProtectedAdminRoute>
      <div className="min-h-screen bg-gradient-to-br from-background via-muted/20 to-background">
        <AdminNavigation />

        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
            <div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent flex items-center gap-3">
                <Users className="h-8 w-8 text-primary" />
                Staff Management
              </h1>
              <p className="text-muted-foreground mt-2">Manage your team members and their operational roles</p>
            </div>

            <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
              <DialogTrigger asChild>
                <Button className="gap-2">
                  <UserPlus className="h-4 w-4" />
                  Add Staff Member
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add New Employee</DialogTitle>
                  <DialogDescription>
                    Enter the email of an existing user to assign them an employee role.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">User Email</label>
                    <Input
                      placeholder="employee@example.com"
                      value={newEmail}
                      onChange={(e) => setNewEmail(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Assign Role</label>
                    <Select value={newRole} onValueChange={setNewRole}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a role" />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(ROLE_CONFIG).map(([key, config]) => (
                          <SelectItem key={key} value={key}>{config.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>Cancel</Button>
                  <Button
                    onClick={() => manageRoleMutation.mutate({ email: newEmail, role: newRole })}
                    disabled={!newEmail || manageRoleMutation.isPending}
                  >
                    Add Staff
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>

          <Card className="border-primary/20 shadow-lg">
            <CardHeader>
              <CardTitle>Organization Team</CardTitle>
              <CardDescription>View and manage all staff members across different departments</CardDescription>

              <div className="flex gap-2 mt-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search by name, email or role..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="text-center py-8 text-muted-foreground flex flex-col items-center gap-2">
                  <Package className="h-8 w-8 animate-bounce text-muted-foreground opacity-20" />
                  Loading team members...
                </div>
              ) : filteredEmployees?.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">No matching staff found</div>
              ) : (
                <div className="space-y-3">
                  {filteredEmployees?.map((employee) => {
                    const config = ROLE_CONFIG[employee.role] || { icon: Users, color: "bg-gray-100 text-gray-700", label: employee.role };
                    const Icon = config.icon;

                    return (
                      <div
                        key={employee.id}
                        className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                      >
                        <div className="flex items-center gap-4">
                          <div className={`h-12 w-12 rounded-full ${config.color.split(' ')[0]} flex items-center justify-center text-current font-bold border ${config.color.split(' ').pop()}`}>
                            {employee.email.slice(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <p className="font-semibold text-gray-900">{employee.full_name || "No Name Set"}</p>
                            <p className="text-sm text-muted-foreground">{employee.email}</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-4">
                          <Badge variant="outline" className={`gap-1.5 px-3 py-1 ${config.color}`}>
                            <Icon className="h-3.5 w-3.5" />
                            {config.label}
                          </Badge>

                          <div className="flex items-center gap-1">
                            <Select
                              defaultValue={employee.role}
                              onValueChange={(val) => manageRoleMutation.mutate({ userId: employee.id, role: val })}
                            >
                              <SelectTrigger className="h-8 w-[130px] text-xs">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {Object.entries(ROLE_CONFIG).map(([key, cfg]) => (
                                  <SelectItem key={key} value={key} className="text-xs">{cfg.label}</SelectItem>
                                ))}
                                <SelectItem value="user" className="text-xs text-red-600">Remove Staff</SelectItem>
                              </SelectContent>
                            </Select>

                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/10">
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>Remove Staff Access?</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    This will remove the {employee.role} role from {employee.email}. They will return to being a regular customer.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                                  <AlertDialogAction
                                    onClick={() => manageRoleMutation.mutate({ userId: employee.id, role: 'user' })}
                                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                  >
                                    Remove Staff
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </main>
      </div>
    </ProtectedAdminRoute>
  );
}

