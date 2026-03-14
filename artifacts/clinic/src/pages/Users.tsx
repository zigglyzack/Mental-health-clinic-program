import { useState } from "react";
import { 
  useGetUsers, 
  useGetCurrentUser, 
  useCreateUser, 
  useGetSupervisors,
  useDeleteUser
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { Input, Label, Select } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { Plus, ShieldAlert, BookOpen, Search, Trash2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "@/hooks/use-toast";
import { queryClient } from "@/App";

const createUserSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Valid email required"),
  password: z.string().min(6, "Min 6 chars"),
  role: z.enum(["admin", "supervisor", "student"]),
  supervisorId: z.coerce.number().optional().nullable(),
});

type CreateUserForm = z.infer<typeof createUserSchema>;

export default function Users() {
  const { data: currentUser } = useGetCurrentUser();
  const { data: users = [], isLoading } = useGetUsers({ query: { enabled: currentUser?.role === 'admin' }});
  const { data: supervisors = [] } = useGetSupervisors({ query: { enabled: currentUser?.role === 'admin' }});
  
  const [searchTerm, setSearchTerm] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [deleteUserId, setDeleteUserId] = useState<number | null>(null);

  const createMutation = useCreateUser();
  const deleteMutation = useDeleteUser();
  
  const { register, handleSubmit, watch, reset, formState: { errors } } = useForm<CreateUserForm>({
    resolver: zodResolver(createUserSchema),
    defaultValues: { role: "student" }
  });

  const selectedRole = watch("role");

  if (currentUser?.role !== 'admin') {
    return <div className="text-center p-10 text-destructive font-bold">Unauthorized Access</div>;
  }

  const filteredUsers = users.filter(u => 
    u.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    u.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const userToDelete = users.find(u => u.id === deleteUserId);

  const onSubmit = (data: CreateUserForm) => {
    const cleanData = {
      ...data,
      supervisorId: data.role === 'student' && data.supervisorId ? data.supervisorId : null
    };

    createMutation.mutate({ data: cleanData }, {
      onSuccess: () => {
        toast({ title: "User created", type: "success" });
        queryClient.invalidateQueries({ queryKey: ["/api/users"] });
        setIsModalOpen(false);
        reset();
      },
      onError: (e) => toast({ title: "Error", description: e.response?.data?.error, type: "error" })
    });
  };

  const onConfirmDelete = () => {
    if (!deleteUserId) return;
    deleteMutation.mutate({ id: deleteUserId }, {
      onSuccess: () => {
        toast({ title: "User removed", type: "success" });
        queryClient.invalidateQueries({ queryKey: ["/api/users"] });
        setDeleteUserId(null);
      },
      onError: (e) => toast({ title: "Error", description: e.response?.data?.error, type: "error" })
    });
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold">Staff Directory</h1>
          <p className="text-muted-foreground mt-1">Manage system access and roles.</p>
        </div>
        <Button onClick={() => setIsModalOpen(true)}>
          <Plus className="w-5 h-5 mr-2" />
          Add Staff Member
        </Button>
      </div>

      <div className="relative max-w-md">
        <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input 
          placeholder="Search by name or email..." 
          className="pl-10 bg-white"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {isLoading ? (
        <div className="animate-pulse h-64 bg-secondary/50 rounded-2xl" />
      ) : (
        <div className="bg-white rounded-2xl border border-border overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-secondary/50 text-muted-foreground font-medium border-b border-border">
                <tr>
                  <th className="px-6 py-4">Name</th>
                  <th className="px-6 py-4">Role</th>
                  <th className="px-6 py-4">Email</th>
                  <th className="px-6 py-4">Supervisor (if Student)</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {filteredUsers.map(user => (
                  <tr key={user.id} className="hover:bg-secondary/20 transition-colors">
                    <td className="px-6 py-4 font-semibold text-foreground">{user.name}</td>
                    <td className="px-6 py-4">
                      <Badge variant={user.role === 'admin' ? 'destructive' : user.role === 'supervisor' ? 'default' : 'success'} className="capitalize px-3">
                        {user.role}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 text-muted-foreground">{user.email}</td>
                    <td className="px-6 py-4 text-muted-foreground">
                      {user.role === 'student' ? (user.supervisorName || "Unassigned") : "—"}
                    </td>
                    <td className="px-6 py-4 text-right">
                      {user.id !== currentUser?.id && (
                        <button
                          onClick={() => setDeleteUserId(user.id)}
                          className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                          title={`Remove ${user.name}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create User Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => { setIsModalOpen(false); reset(); }}
        title="Add Staff Member"
        description="Create a new account and assign roles."
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div className="space-y-2">
            <Label>Full Name</Label>
            <Input {...register("name")} placeholder="John Smith" />
            {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
          </div>

          <div className="space-y-2">
            <Label>Email</Label>
            <Input type="email" {...register("email")} placeholder="email@university.edu" />
            {errors.email && <p className="text-sm text-destructive">{errors.email.message}</p>}
          </div>

          <div className="space-y-2">
            <Label>Password</Label>
            <Input type="password" {...register("password")} placeholder="••••••••" />
            {errors.password && <p className="text-sm text-destructive">{errors.password.message}</p>}
          </div>

          <div className="space-y-2">
            <Label>System Role</Label>
            <Select {...register("role")}>
              <option value="student">Student Therapist</option>
              <option value="supervisor">Clinical Supervisor</option>
              <option value="admin">Administrator</option>
            </Select>
          </div>

          {selectedRole === 'student' && (
            <div className="space-y-2 p-4 bg-secondary/50 rounded-xl border border-border">
              <Label className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-primary" />
                Assign Clinical Supervisor
              </Label>
              <Select {...register("supervisorId")}>
                <option value="">-- Select Supervisor (Optional) --</option>
                {supervisors.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </Select>
            </div>
          )}

          <div className="pt-4 flex justify-end gap-3">
            <Button type="button" variant="ghost" onClick={() => setIsModalOpen(false)}>Cancel</Button>
            <Button type="submit" isLoading={createMutation.isPending}>Create Account</Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={!!deleteUserId}
        onClose={() => setDeleteUserId(null)}
        title="Remove Staff Member"
        description={`Are you sure you want to remove ${userToDelete?.name} (${userToDelete?.role})? This cannot be undone.`}
      >
        <div className="pt-2 flex justify-end gap-3">
          <Button type="button" variant="ghost" onClick={() => setDeleteUserId(null)}>Cancel</Button>
          <Button
            variant="destructive"
            onClick={onConfirmDelete}
            isLoading={deleteMutation.isPending}
          >
            Yes, Remove
          </Button>
        </div>
      </Modal>
    </div>
  );
}
