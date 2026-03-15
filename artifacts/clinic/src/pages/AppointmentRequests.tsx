import { useState } from "react";
import { Link } from "wouter";
import { useGetAppointmentRequests, useUpdateAppointmentRequest, useGetCurrentUser } from "@workspace/api-client-react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Input, Label, Textarea } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { toast } from "@/hooks/use-toast";
import { queryClient } from "@/App";
import { formatDate } from "@/lib/utils";
import { CalendarCheck, CheckCircle2, XCircle, Clock, User2, CalendarX, Filter } from "lucide-react";

type FilterStatus = "all" | "pending" | "approved" | "rejected";

function StatusBadge({ status }: { status: string }) {
  if (status === "approved") return <Badge variant="success">Approved</Badge>;
  if (status === "rejected") return <Badge variant="destructive">Declined</Badge>;
  return <Badge variant="warning">Pending</Badge>;
}

export default function AppointmentRequests() {
  const { data: currentUser } = useGetCurrentUser();
  const { data: requests = [], isLoading } = useGetAppointmentRequests();
  const updateMutation = useUpdateAppointmentRequest();

  const [filter, setFilter] = useState<FilterStatus>("all");
  const [respondingTo, setRespondingTo] = useState<number | null>(null);
  const [action, setAction] = useState<"approved" | "rejected">("approved");
  const [responseNote, setResponseNote] = useState("");

  const filtered = filter === "all" ? requests : requests.filter((r) => r.status === filter);
  const pending = requests.filter((r) => r.status === "pending").length;

  const onRespond = (id: number, act: "approved" | "rejected") => {
    setRespondingTo(id);
    setAction(act);
    setResponseNote("");
  };

  const onConfirm = () => {
    if (!respondingTo) return;
    updateMutation.mutate(
      { id: respondingTo, data: { status: action, responseNote: responseNote || null } },
      {
        onSuccess: () => {
          toast({ title: action === "approved" ? "Appointment approved" : "Request declined", type: "success" });
          queryClient.invalidateQueries({ queryKey: ["/api/appointment-requests"] });
          setRespondingTo(null);
        },
        onError: (e) => toast({ title: "Failed", description: e.response?.data?.error, type: "error" }),
      }
    );
  };

  const respondingRequest = requests.find((r) => r.id === respondingTo);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold flex items-center gap-3">
            <CalendarCheck className="w-8 h-8 text-primary" />
            Appointment Requests
          </h1>
          <p className="text-muted-foreground mt-1">
            {currentUser?.role === "student"
              ? "Booking requests from your patients."
              : "All patient booking requests."}
          </p>
        </div>
        {pending > 0 && (
          <div className="flex items-center gap-2 px-4 py-2 bg-amber-100 text-amber-800 rounded-full text-sm font-semibold">
            <Clock className="w-4 h-4" />
            {pending} pending
          </div>
        )}
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2 flex-wrap">
        {(["all", "pending", "approved", "rejected"] as FilterStatus[]).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-full text-sm font-medium transition-colors capitalize ${
              filter === f
                ? "bg-primary text-primary-foreground shadow-sm"
                : "bg-secondary text-muted-foreground hover:bg-secondary/80"
            }`}
          >
            {f} {f === "all" ? `(${requests.length})` : f === "pending" ? `(${pending})` : ""}
          </button>
        ))}
      </div>

      {/* List */}
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => <div key={i} className="h-28 rounded-2xl bg-secondary/50 animate-pulse" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-border">
          <CalendarX className="w-14 h-14 mx-auto text-muted-foreground/30 mb-3" />
          <p className="font-medium text-foreground">No requests found</p>
          <p className="text-sm text-muted-foreground mt-1">
            {filter === "pending" ? "No pending requests right now." : "Adjust your filter to see more."}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((req) => (
            <Card key={req.id} className={
              req.status === "approved" ? "border-emerald-200" :
              req.status === "rejected" ? "border-red-100" : "border-amber-200"
            }>
              <CardContent className="p-5">
                <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                  <div className="flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link href={`/patients/${req.patientId}`}>
                        <span className="font-display font-bold text-lg hover:text-primary transition-colors cursor-pointer">
                          {req.patientName}
                        </span>
                      </Link>
                      <StatusBadge status={req.status} />
                    </div>

                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                      <span className="flex items-center gap-1.5 font-medium text-foreground">
                        <Clock className="w-3.5 h-3.5 text-primary/60" />
                        {formatDate(req.requestedDate)}
                      </span>
                      {currentUser?.role !== "student" && (
                        <span className="flex items-center gap-1.5">
                          <User2 className="w-3.5 h-3.5" />
                          {req.therapistName}
                        </span>
                      )}
                    </div>

                    {req.reason && (
                      <p className="text-sm text-muted-foreground italic">"{req.reason}"</p>
                    )}
                    {req.responseNote && (
                      <p className={`text-sm italic ${req.status === "approved" ? "text-emerald-700" : "text-destructive"}`}>
                        Your reply: "{req.responseNote}"
                      </p>
                    )}
                    <p className="text-xs text-muted-foreground">
                      Requested {new Date(req.createdAt).toLocaleDateString()}
                    </p>
                  </div>

                  {req.status === "pending" && currentUser?.role !== "supervisor" && currentUser?.role !== "admin" && (
                    <div className="flex gap-2 flex-shrink-0">
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-destructive hover:bg-destructive/10 border border-red-200"
                        onClick={() => onRespond(req.id, "rejected")}
                      >
                        <XCircle className="w-4 h-4 mr-1" />
                        Decline
                      </Button>
                      <Button
                        size="sm"
                        className="bg-emerald-600 hover:bg-emerald-700 text-white"
                        onClick={() => onRespond(req.id, "approved")}
                      >
                        <CheckCircle2 className="w-4 h-4 mr-1" />
                        Approve
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Response Modal */}
      <Modal
        isOpen={!!respondingTo}
        onClose={() => setRespondingTo(null)}
        title={action === "approved" ? "Approve Appointment" : "Decline Request"}
        description={
          action === "approved"
            ? `Confirm appointment with ${respondingRequest?.patientName} on ${respondingRequest ? formatDate(respondingRequest.requestedDate) : ""}`
            : `Let ${respondingRequest?.patientName} know this slot doesn't work.`
        }
      >
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Reply Note (Optional)</Label>
            <Textarea
              value={responseNote}
              onChange={(e) => setResponseNote(e.target.value)}
              placeholder={action === "approved" ? "e.g. See you then!" : "e.g. That slot is taken, try another date"}
              className="min-h-[80px]"
            />
          </div>
          <div className="flex justify-end gap-3">
            <Button variant="ghost" onClick={() => setRespondingTo(null)}>Cancel</Button>
            <Button
              className={action === "approved" ? "bg-emerald-600 hover:bg-emerald-700" : ""}
              variant={action === "rejected" ? "destructive" : "default"}
              onClick={onConfirm}
              isLoading={updateMutation.isPending}
            >
              {action === "approved" ? "Confirm Approval" : "Decline Request"}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
