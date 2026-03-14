import { useState } from "react";
import { Link } from "wouter";
import { useGetPatients, useGetCurrentUser, useCreatePatient, useGetStudents, useGetSupervisors, useDeletePatient } from "@workspace/api-client-react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { Input, Label, Select } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { Plus, Search, ChevronRight, UserCircle2, Trash2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "@/hooks/use-toast";
import { queryClient } from "@/App";
import { getInitials } from "@/lib/utils";

const createPatientSchema = z.object({
  name: z.string().min(1, "Name is required"),
  age: z.coerce.number().min(1, "Valid age required"),
  phone: z.string().min(1, "Phone is required"),
  studentId: z.coerce.number().optional().nullable(),
  supervisorId: z.coerce.number().optional().nullable(),
});

type CreatePatientForm = z.infer<typeof createPatientSchema>;

export default function Patients() {
  const { data: user } = useGetCurrentUser();
  const { data: patients = [], isLoading } = useGetPatients();
  const { data: students = [] } = useGetStudents({ query: { enabled: user?.role === 'admin' }});
  const { data: supervisors = [] } = useGetSupervisors({ query: { enabled: user?.role === 'admin' }});
  
  const [searchTerm, setSearchTerm] = useState("");
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [deletePatientId, setDeletePatientId] = useState<number | null>(null);

  const createPatientMutation = useCreatePatient();
  const deletePatientMutation = useDeletePatient();

  const { register, handleSubmit, reset, formState: { errors } } = useForm<CreatePatientForm>({
    resolver: zodResolver(createPatientSchema),
  });

  const filteredPatients = patients.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const patientToDelete = patients.find(p => p.id === deletePatientId);

  const onSubmitCreate = (data: CreatePatientForm) => {
    const cleanData = {
      ...data,
      studentId: data.studentId ? data.studentId : null,
      supervisorId: data.supervisorId ? data.supervisorId : null,
    };

    createPatientMutation.mutate({ data: cleanData }, {
      onSuccess: () => {
        toast({ title: "Patient created successfully", type: "success" });
        queryClient.invalidateQueries({ queryKey: ["/api/patients"] });
        setIsCreateModalOpen(false);
        reset();
      },
      onError: (error) => {
        toast({ title: "Failed to create patient", description: error.response?.data?.error, type: "error" });
      }
    });
  };

  const onConfirmDelete = () => {
    if (!deletePatientId) return;
    deletePatientMutation.mutate({ id: deletePatientId }, {
      onSuccess: () => {
        toast({ title: "Patient removed", type: "success" });
        queryClient.invalidateQueries({ queryKey: ["/api/patients"] });
        setDeletePatientId(null);
      },
      onError: (e) => {
        toast({ title: "Failed to remove patient", description: e.response?.data?.error, type: "error" });
      }
    });
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold">Patients</h1>
          <p className="text-muted-foreground mt-1">Manage and view patient records.</p>
        </div>
        {user?.role === 'admin' && (
          <Button onClick={() => setIsCreateModalOpen(true)} className="w-full sm:w-auto">
            <Plus className="w-5 h-5 mr-2" />
            Add Patient
          </Button>
        )}
      </div>

      <div className="relative max-w-md">
        <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input 
          placeholder="Search patients by name..." 
          className="pl-10 bg-white"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1,2,3].map(i => <div key={i} className="h-48 rounded-2xl bg-secondary/50 animate-pulse" />)}
        </div>
      ) : filteredPatients.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-3xl border border-border shadow-sm">
          <UserCircle2 className="w-16 h-16 mx-auto text-muted-foreground/50 mb-4" />
          <h3 className="text-xl font-bold font-display">No patients found</h3>
          <p className="text-muted-foreground mt-2">
            {searchTerm ? "Try adjusting your search query." : "There are no patients accessible to you yet."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPatients.map((patient) => (
            <div key={patient.id} className="relative group">
              {user?.role === 'admin' && (
                <button
                  onClick={(e) => { e.preventDefault(); setDeletePatientId(patient.id); }}
                  className="absolute top-3 right-3 z-10 w-8 h-8 bg-white border border-border rounded-full flex items-center justify-center text-muted-foreground hover:text-destructive hover:border-destructive transition-colors opacity-0 group-hover:opacity-100 shadow-sm"
                  title="Remove patient"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
              <Link href={`/patients/${patient.id}`}>
                <Card className="h-full hover:border-primary/50 cursor-pointer transition-all duration-300">
                  <CardContent className="p-6 flex flex-col h-full">
                    <div className="flex justify-between items-start mb-4">
                      <div className="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-lg">
                        {getInitials(patient.name)}
                      </div>
                      <div className="bg-secondary/50 p-2 rounded-full text-muted-foreground">
                        <ChevronRight className="w-4 h-4" />
                      </div>
                    </div>
                    
                    <h3 className="font-display text-xl font-bold text-foreground mb-1">{patient.name}</h3>
                    <div className="text-sm text-muted-foreground mb-4 space-x-3">
                      <span>{patient.age} yrs</span>
                      <span>•</span>
                      <span>{patient.phone}</span>
                    </div>

                    <div className="mt-auto space-y-2 pt-4 border-t border-border/50">
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Therapist</span>
                        <span className="font-medium text-foreground">{patient.studentName || "Unassigned"}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Supervisor</span>
                        <span className="font-medium text-foreground">{patient.supervisorName || "Unassigned"}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            </div>
          ))}
        </div>
      )}

      {/* Create Patient Modal */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => { setIsCreateModalOpen(false); reset(); }}
        title="Add New Patient"
        description="Enter patient details and assign staff."
      >
        <form onSubmit={handleSubmit(onSubmitCreate)} className="space-y-5">
          <div className="space-y-2">
            <Label>Full Name</Label>
            <Input {...register("name")} placeholder="Jane Doe" />
            {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Age</Label>
              <Input type="number" {...register("age")} placeholder="21" />
              {errors.age && <p className="text-sm text-destructive">{errors.age.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>Phone</Label>
              <Input {...register("phone")} placeholder="555-0100" />
              {errors.phone && <p className="text-sm text-destructive">{errors.phone.message}</p>}
            </div>
          </div>

          <div className="space-y-2">
            <Label>Assign Student Therapist (Optional)</Label>
            <Select {...register("studentId")}>
              <option value="">-- Unassigned --</option>
              {students.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Assign Supervisor (Optional)</Label>
            <Select {...register("supervisorId")}>
              <option value="">-- Unassigned --</option>
              {supervisors.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </Select>
          </div>

          <div className="pt-4 flex justify-end gap-3">
            <Button type="button" variant="ghost" onClick={() => setIsCreateModalOpen(false)}>Cancel</Button>
            <Button type="submit" isLoading={createPatientMutation.isPending}>Create Patient</Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={!!deletePatientId}
        onClose={() => setDeletePatientId(null)}
        title="Remove Patient"
        description={`Are you sure you want to remove ${patientToDelete?.name}? This will also delete all their session records and cannot be undone.`}
      >
        <div className="pt-2 flex justify-end gap-3">
          <Button type="button" variant="ghost" onClick={() => setDeletePatientId(null)}>Cancel</Button>
          <Button
            variant="destructive"
            onClick={onConfirmDelete}
            isLoading={deletePatientMutation.isPending}
          >
            Yes, Remove Patient
          </Button>
        </div>
      </Modal>
    </div>
  );
}
