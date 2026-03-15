import { Link } from "wouter";
import { useGetPatientMe, useGetAppointmentRequests } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { formatDate } from "@/lib/utils";
import { CalendarClock, MessageCircle, CalendarPlus, User2, Clock, CalendarX } from "lucide-react";

function statusBadge(status: string) {
  if (status === "approved") return <Badge variant="success">Approved</Badge>;
  if (status === "rejected") return <Badge variant="destructive">Declined</Badge>;
  return <Badge variant="warning">Pending</Badge>;
}

export default function PatientDashboard() {
  const { data: patient } = useGetPatientMe();
  const { data: requests = [] } = useGetAppointmentRequests();

  const upcoming = requests.filter((r) => r.status === "approved");
  const pending = requests.filter((r) => r.status === "pending");

  return (
    <div className="space-y-8">
      {/* Welcome */}
      <div className="bg-gradient-to-r from-emerald-600 to-teal-600 rounded-3xl p-8 text-white">
        <p className="text-emerald-100 text-sm font-medium uppercase tracking-wider mb-1">Welcome back</p>
        <h1 className="text-3xl font-display font-bold mb-3">{patient?.name}</h1>
        {patient?.therapistName ? (
          <div className="flex items-center gap-2 text-emerald-100 text-sm">
            <User2 className="w-4 h-4" />
            Your therapist: <span className="font-semibold text-white">{patient.therapistName}</span>
          </div>
        ) : (
          <p className="text-emerald-100 text-sm">No therapist assigned yet. Please contact the clinic.</p>
        )}
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Link href="/patient/chat">
          <Card className="cursor-pointer hover:border-emerald-400 hover:shadow-md transition-all group">
            <CardContent className="p-6 flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center group-hover:bg-emerald-200 transition-colors">
                <MessageCircle className="w-7 h-7" />
              </div>
              <div>
                <h3 className="font-display font-bold text-lg">Chat</h3>
                <p className="text-sm text-muted-foreground">Message your therapist</p>
              </div>
            </CardContent>
          </Card>
        </Link>

        <Link href="/patient/booking">
          <Card className="cursor-pointer hover:border-emerald-400 hover:shadow-md transition-all group">
            <CardContent className="p-6 flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center group-hover:bg-blue-200 transition-colors">
                <CalendarPlus className="w-7 h-7" />
              </div>
              <div>
                <h3 className="font-display font-bold text-lg">Book Appointment</h3>
                <p className="text-sm text-muted-foreground">Request a new session</p>
              </div>
            </CardContent>
          </Card>
        </Link>
      </div>

      {/* Approved upcoming sessions */}
      <div>
        <h2 className="text-xl font-display font-bold mb-4 flex items-center gap-2">
          <CalendarClock className="w-5 h-5 text-emerald-600" /> Upcoming Appointments
        </h2>

        {upcoming.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-2xl border border-dashed border-border">
            <CalendarX className="w-12 h-12 mx-auto text-muted-foreground/30 mb-3" />
            <p className="font-medium text-foreground">No upcoming appointments</p>
            <p className="text-sm text-muted-foreground mt-1">
              <Link href="/patient/booking" className="text-emerald-600 hover:underline">Request one here</Link>
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {upcoming.map((r) => (
              <Card key={r.id}>
                <CardContent className="p-5 flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center flex-shrink-0">
                    <Clock className="w-6 h-6" />
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-foreground">{formatDate(r.requestedDate)}</p>
                    {r.reason && <p className="text-sm text-muted-foreground">{r.reason}</p>}
                    {r.responseNote && <p className="text-sm text-emerald-700 italic mt-1">"{r.responseNote}"</p>}
                  </div>
                  {statusBadge(r.status)}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Pending requests */}
      {pending.length > 0 && (
        <div>
          <h2 className="text-xl font-display font-bold mb-4">Pending Requests</h2>
          <div className="space-y-3">
            {pending.map((r) => (
              <Card key={r.id} className="border-amber-200 bg-amber-50/50">
                <CardContent className="p-5 flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center flex-shrink-0">
                    <Clock className="w-6 h-6" />
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-foreground">{formatDate(r.requestedDate)}</p>
                    {r.reason && <p className="text-sm text-muted-foreground">{r.reason}</p>}
                    <p className="text-xs text-muted-foreground mt-0.5">Waiting for therapist confirmation</p>
                  </div>
                  {statusBadge(r.status)}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
