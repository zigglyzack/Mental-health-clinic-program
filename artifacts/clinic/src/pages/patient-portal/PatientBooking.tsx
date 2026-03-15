import { useState } from "react";
import { useGetPatientMe, useGetAppointmentRequests, useCreateAppointmentRequest } from "@workspace/api-client-react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { Input, Label, Textarea } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { toast } from "@/hooks/use-toast";
import { queryClient } from "@/App";
import { formatDate } from "@/lib/utils";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { CalendarPlus, Clock, CalendarX, CheckCircle2, XCircle, Hourglass } from "lucide-react";

const requestSchema = z.object({
  requestedDate: z.string().min(1, "Please select a date and time"),
  reason: z.string().optional().nullable(),
});
type RequestForm = z.infer<typeof requestSchema>;

function StatusIcon({ status }: { status: string }) {
  if (status === "approved") return <CheckCircle2 className="w-5 h-5 text-emerald-500" />;
  if (status === "rejected") return <XCircle className="w-5 h-5 text-destructive" />;
  return <Hourglass className="w-5 h-5 text-amber-500" />;
}

function StatusBadge({ status }: { status: string }) {
  if (status === "approved") return <Badge variant="success">Approved</Badge>;
  if (status === "rejected") return <Badge variant="destructive">Declined</Badge>;
  return <Badge variant="warning">Awaiting Confirmation</Badge>;
}

export default function PatientBooking() {
  const { data: patient } = useGetPatientMe();
  const { data: requests = [], isLoading } = useGetAppointmentRequests();
  const createMutation = useCreateAppointmentRequest();

  const [isModalOpen, setIsModalOpen] = useState(false);

  const { register, handleSubmit, reset, formState: { errors } } = useForm<RequestForm>({
    resolver: zodResolver(requestSchema),
  });

  const onSubmit = (data: RequestForm) => {
    createMutation.mutate(
      { data: { requestedDate: data.requestedDate, reason: data.reason ?? null } },
      {
        onSuccess: () => {
          toast({ title: "Appointment request sent!", type: "success" });
          queryClient.invalidateQueries({ queryKey: ["/api/appointment-requests"] });
          setIsModalOpen(false);
          reset();
        },
        onError: (e) => toast({ title: "Failed", description: e.response?.data?.error, type: "error" }),
      }
    );
  };

  if (!patient?.therapistName) {
    return (
      <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-border">
        <CalendarX className="w-16 h-16 mx-auto text-muted-foreground/30 mb-4" />
        <h3 className="text-xl font-display font-bold">No Therapist Assigned</h3>
        <p className="text-muted-foreground mt-2 text-sm max-w-xs mx-auto">
          You need an assigned therapist before you can book appointments. Please contact the clinic.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold">Appointments</h1>
          <p className="text-muted-foreground mt-1">Request sessions with {patient.therapistName}.</p>
        </div>
        <Button className="bg-emerald-600 hover:bg-emerald-700" onClick={() => setIsModalOpen(true)}>
          <CalendarPlus className="w-5 h-5 mr-2" />
          Request Appointment
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2].map((i) => <div key={i} className="h-24 rounded-2xl bg-secondary/50 animate-pulse" />)}
        </div>
      ) : requests.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-3xl border border-dashed border-border">
          <CalendarX className="w-14 h-14 mx-auto text-muted-foreground/30 mb-3" />
          <p className="font-medium text-foreground">No appointment requests yet</p>
          <p className="text-sm text-muted-foreground mt-1">Use the button above to request your first session.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {requests.map((req) => (
            <Card key={req.id} className={
              req.status === "approved" ? "border-emerald-200" :
              req.status === "rejected" ? "border-red-200 bg-red-50/30" :
              "border-amber-200 bg-amber-50/30"
            }>
              <CardContent className="p-5">
                <div className="flex items-start gap-4">
                  <div className="mt-0.5">
                    <StatusIcon status={req.status} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className="font-semibold text-foreground flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-muted-foreground" />
                        {formatDate(req.requestedDate)}
                      </span>
                      <StatusBadge status={req.status} />
                    </div>
                    {req.reason && <p className="text-sm text-muted-foreground">{req.reason}</p>}
                    {req.responseNote && (
                      <p className={`text-sm mt-1 italic ${req.status === "approved" ? "text-emerald-700" : "text-destructive"}`}>
                        Therapist note: "{req.responseNote}"
                      </p>
                    )}
                    <p className="text-xs text-muted-foreground mt-1">
                      Requested {new Date(req.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Request Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => { setIsModalOpen(false); reset(); }}
        title="Request an Appointment"
        description={`Your request will be sent to ${patient.therapistName} for approval.`}
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div className="space-y-2">
            <Label>Preferred Date & Time</Label>
            <Input type="datetime-local" {...register("requestedDate")} />
            {errors.requestedDate && <p className="text-sm text-destructive">{errors.requestedDate.message}</p>}
          </div>
          <div className="space-y-2">
            <Label>Reason / Notes (Optional)</Label>
            <Textarea
              {...register("reason")}
              placeholder="What would you like to discuss? Any specific concerns?"
              className="min-h-[100px]"
            />
          </div>
          <div className="pt-2 flex justify-end gap-3">
            <Button type="button" variant="ghost" onClick={() => setIsModalOpen(false)}>Cancel</Button>
            <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700" isLoading={createMutation.isPending}>
              Send Request
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
