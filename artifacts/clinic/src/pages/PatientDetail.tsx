import { useState } from "react";
import { useParams, Link, useLocation } from "wouter";
import { 
  useGetPatientById, 
  useGetCurrentUser, 
  useCreateSession, 
  useAddSupervisionComment,
  useDeletePatient
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Input, Label, Textarea } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { toast } from "@/hooks/use-toast";
import { queryClient } from "@/App";
import { formatDate } from "@/lib/utils";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { 
  ArrowLeft, Calendar, FileText, User2, ShieldAlert, 
  MessageSquare, Plus, Clock, Trash2
} from "lucide-react";

// Schemas
const createSessionSchema = z.object({
  sessionDate: z.string().min(1, "Date is required"),
  notes: z.string().optional().nullable(),
  nextSessionDate: z.string().optional().nullable(),
});
type CreateSessionForm = z.infer<typeof createSessionSchema>;

const commentSchema = z.object({
  comment: z.string().min(1, "Comment is required"),
});
type CommentForm = z.infer<typeof commentSchema>;

export default function PatientDetail() {
  const params = useParams();
  const id = parseInt(params.id || "0");
  
  const { data: user } = useGetCurrentUser();
  const { data: patient, isLoading, error } = useGetPatientById(id);
  
  const [, setLocation] = useLocation();
  const [isSessionModalOpen, setIsSessionModalOpen] = useState(false);
  const [commentModalSessionId, setCommentModalSessionId] = useState<number | null>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  // Mutations
  const createSessionMutation = useCreateSession();
  const commentMutation = useAddSupervisionComment();
  const deletePatientMutation = useDeletePatient();

  // Forms
  const sessionForm = useForm<CreateSessionForm>({ resolver: zodResolver(createSessionSchema) });
  const commentForm = useForm<CommentForm>({ resolver: zodResolver(commentSchema) });

  if (isLoading) return <div className="animate-pulse h-96 bg-secondary/50 rounded-3xl" />;
  if (error || !patient) return <div className="text-destructive font-bold text-center mt-20 text-xl">Patient not found or access denied.</div>;

  const onSessionSubmit = (data: CreateSessionForm) => {
    // Ensure empty strings are null for optional dates
    const cleanData = {
      ...data,
      nextSessionDate: data.nextSessionDate || null,
      notes: data.notes || null
    };
    
    // API expects ISO string, input type="datetime-local" provides almost ISO but might need timezone handling.
    // Assuming API accepts standard HTML5 datetime-local format as a string.
    createSessionMutation.mutate({ id, data: cleanData }, {
      onSuccess: () => {
        toast({ title: "Session recorded", type: "success" });
        queryClient.invalidateQueries({ queryKey: [`/api/patients/${id}`] });
        setIsSessionModalOpen(false);
        sessionForm.reset();
      },
      onError: (e) => toast({ title: "Failed", description: e.response?.data?.error, type: "error" })
    });
  };

  const onCommentSubmit = (data: CommentForm) => {
    if (!commentModalSessionId) return;
    commentMutation.mutate({ id: commentModalSessionId, data }, {
      onSuccess: () => {
        toast({ title: "Comment added", type: "success" });
        queryClient.invalidateQueries({ queryKey: [`/api/patients/${id}`] });
        setCommentModalSessionId(null);
        commentForm.reset();
      },
      onError: (e) => toast({ title: "Failed", description: e.response?.data?.error, type: "error" })
    });
  };

  return (
    <div className="space-y-8">
      <Link href="/patients" className="inline-flex items-center text-sm font-medium text-muted-foreground hover:text-primary transition-colors">
        <ArrowLeft className="w-4 h-4 mr-2" /> Back to Patients
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Col: Patient Info */}
        <div className="space-y-6">
          <Card className="border-t-4 border-t-primary shadow-lg overflow-hidden">
            <CardHeader className="bg-secondary/20 border-b border-border/50 pb-8">
              <div className="w-20 h-20 rounded-2xl bg-white shadow-sm flex items-center justify-center text-primary text-3xl font-display font-bold mb-4">
                {patient.name[0]}
              </div>
              <CardTitle className="text-3xl">{patient.name}</CardTitle>
              <div className="flex gap-4 mt-2 text-sm text-muted-foreground font-medium">
                <span>{patient.age} years old</span>
                <span>•</span>
                <span>{patient.phone}</span>
              </div>
              {user?.role === 'admin' && (
                <Button
                  variant="destructive"
                  size="sm"
                  className="mt-4 w-full"
                  onClick={() => setIsDeleteModalOpen(true)}
                >
                  <Trash2 className="w-4 h-4 mr-2" /> Remove Patient
                </Button>
              )}
            </CardHeader>
            <CardContent className="p-6 space-y-6 bg-white">
              <div>
                <Label className="text-xs uppercase tracking-wider text-muted-foreground mb-2 block">Assigned Therapist</Label>
                <div className="flex items-center gap-3">
                  <User2 className="w-5 h-5 text-primary" />
                  <span className="font-semibold text-foreground">{patient.studentName || "None assigned"}</span>
                </div>
              </div>
              <div>
                <Label className="text-xs uppercase tracking-wider text-muted-foreground mb-2 block">Clinical Supervisor</Label>
                <div className="flex items-center gap-3">
                  <ShieldAlert className="w-5 h-5 text-indigo-500" />
                  <span className="font-semibold text-foreground">{patient.supervisorName || "None assigned"}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Col: Sessions */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-display font-bold flex items-center gap-2">
              <Calendar className="w-6 h-6 text-primary" /> 
              Session History
            </h2>
            {user?.role === 'student' && (
              <Button onClick={() => setIsSessionModalOpen(true)} size="sm">
                <Plus className="w-4 h-4 mr-1" /> Record Session
              </Button>
            )}
          </div>

          {patient.sessions.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-3xl border border-dashed border-border">
              <FileText className="w-12 h-12 mx-auto text-muted-foreground/30 mb-3" />
              <p className="text-lg font-medium text-foreground">No sessions recorded yet</p>
              <p className="text-muted-foreground text-sm mt-1">When sessions occur, they will appear here.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Sort sessions by date descending */}
              {[...patient.sessions].sort((a,b) => new Date(b.sessionDate).getTime() - new Date(a.sessionDate).getTime()).map(session => (
                <Card key={session.id} className="relative overflow-hidden group hover:border-primary/30 transition-colors">
                  <div className="absolute top-0 left-0 w-1 h-full bg-primary/20 group-hover:bg-primary transition-colors" />
                  <CardContent className="p-6 pl-8">
                    <div className="flex justify-between items-start mb-4">
                      <div className="flex items-center gap-2 text-sm font-semibold text-primary">
                        <Clock className="w-4 h-4" />
                        {formatDate(session.sessionDate)}
                      </div>
                      {session.nextSessionDate && (
                        <div className="text-xs font-medium px-3 py-1 bg-secondary rounded-full text-secondary-foreground">
                          Next: {formatDate(session.nextSessionDate)}
                        </div>
                      )}
                    </div>
                    
                    <div className="prose prose-sm max-w-none text-foreground/90 mb-6 whitespace-pre-wrap">
                      {session.notes || "No clinical notes provided."}
                    </div>

                    <div className="bg-slate-50 rounded-xl p-4 border border-slate-100">
                      <div className="flex items-center justify-between mb-2">
                        <Label className="text-xs uppercase tracking-wider text-indigo-600 flex items-center gap-1">
                          <ShieldAlert className="w-3 h-3" /> Supervision Comment
                        </Label>
                        {user?.role === 'supervisor' && !session.supervisionComment && (
                          <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => setCommentModalSessionId(session.id)}>
                            <MessageSquare className="w-3 h-3 mr-1" /> Add Comment
                          </Button>
                        )}
                      </div>
                      
                      {session.supervisionComment ? (
                        <p className="text-sm font-medium text-slate-700 italic border-l-2 border-indigo-200 pl-3 py-1">
                          "{session.supervisionComment}"
                        </p>
                      ) : (
                        <p className="text-sm text-slate-400 italic">No supervisor comments yet.</p>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Record Session Modal */}
      <Modal
        isOpen={isSessionModalOpen}
        onClose={() => { setIsSessionModalOpen(false); sessionForm.reset(); }}
        title="Record Therapy Session"
        description={`Documenting session for ${patient.name}`}
      >
        <form onSubmit={sessionForm.handleSubmit(onSessionSubmit)} className="space-y-5">
          <div className="space-y-2">
            <Label>Date & Time</Label>
            <Input type="datetime-local" {...sessionForm.register("sessionDate")} />
            {sessionForm.formState.errors.sessionDate && <p className="text-sm text-destructive">{sessionForm.formState.errors.sessionDate.message}</p>}
          </div>
          
          <div className="space-y-2">
            <Label>Clinical Notes</Label>
            <Textarea 
              {...sessionForm.register("notes")} 
              placeholder="Session summary, observations, progress..."
              className="min-h-[150px]"
            />
          </div>

          <div className="space-y-2">
            <Label>Schedule Next Session (Optional)</Label>
            <Input type="datetime-local" {...sessionForm.register("nextSessionDate")} />
          </div>

          <div className="pt-4 flex justify-end gap-3">
            <Button type="button" variant="ghost" onClick={() => setIsSessionModalOpen(false)}>Cancel</Button>
            <Button type="submit" isLoading={createSessionMutation.isPending}>Save Session Record</Button>
          </div>
        </form>
      </Modal>

      {/* Add Comment Modal */}
      <Modal
        isOpen={!!commentModalSessionId}
        onClose={() => { setCommentModalSessionId(null); commentForm.reset(); }}
        title="Supervision Comment"
        description="Add a clinical note or feedback for the student therapist."
      >
        <form onSubmit={commentForm.handleSubmit(onCommentSubmit)} className="space-y-5">
          <div className="space-y-2">
            <Label>Comment</Label>
            <Textarea 
              {...commentForm.register("comment")} 
              placeholder="Provide constructive feedback or clinical direction..."
              className="min-h-[120px]"
            />
            {commentForm.formState.errors.comment && <p className="text-sm text-destructive">{commentForm.formState.errors.comment.message}</p>}
          </div>

          <div className="pt-4 flex justify-end gap-3">
            <Button type="button" variant="ghost" onClick={() => setCommentModalSessionId(null)}>Cancel</Button>
            <Button type="submit" isLoading={commentMutation.isPending}>Post Comment</Button>
          </div>
        </form>
      </Modal>

      {/* Delete Patient Confirmation */}
      <Modal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        title="Remove Patient"
        description={`Are you sure you want to permanently remove ${patient.name}? All session records will also be deleted.`}
      >
        <div className="pt-2 flex justify-end gap-3">
          <Button type="button" variant="ghost" onClick={() => setIsDeleteModalOpen(false)}>Cancel</Button>
          <Button
            variant="destructive"
            isLoading={deletePatientMutation.isPending}
            onClick={() => {
              deletePatientMutation.mutate({ id }, {
                onSuccess: () => {
                  toast({ title: "Patient removed", type: "success" });
                  queryClient.invalidateQueries({ queryKey: ["/api/patients"] });
                  setLocation("/patients");
                },
                onError: (e) => toast({ title: "Failed", description: e.response?.data?.error, type: "error" })
              });
            }}
          >
            Yes, Remove Patient
          </Button>
        </div>
      </Modal>
    </div>
  );
}
