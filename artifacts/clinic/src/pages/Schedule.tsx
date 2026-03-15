import { Link } from "wouter";
import { useGetUpcomingAppointments, useGetCurrentUser } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { formatDate } from "@/lib/utils";
import {
  CalendarClock,
  User2,
  ShieldAlert,
  ChevronRight,
  CalendarX,
  Clock,
  UserCircle2,
} from "lucide-react";

function daysUntil(dateStr: string): number {
  const now = new Date();
  const target = new Date(dateStr);
  const diffMs = target.getTime() - now.getTime();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

function urgencyBadge(days: number) {
  if (days <= 1) return <Badge variant="destructive">Today / Tomorrow</Badge>;
  if (days <= 3) return <Badge variant="warning">In {days} days</Badge>;
  if (days <= 7) return <Badge variant="default">This week</Badge>;
  return <Badge variant="outline">In {days} days</Badge>;
}

export default function Schedule() {
  const { data: user } = useGetCurrentUser();
  const { data: appointments = [], isLoading } = useGetUpcomingAppointments();

  const roleDescription = {
    admin: "All upcoming appointments across the clinic.",
    student: "Your patients' upcoming scheduled sessions.",
    supervisor: "Upcoming appointments for your assigned students' patients.",
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-display font-bold flex items-center gap-3">
          <CalendarClock className="w-8 h-8 text-primary" />
          Upcoming Appointments
        </h1>
        <p className="text-muted-foreground mt-1">
          {user ? roleDescription[user.role as keyof typeof roleDescription] : ""}
        </p>
      </div>

      {/* Stats strip */}
      {!isLoading && appointments.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: "Today / Tomorrow", count: appointments.filter(a => daysUntil(a.nextSessionDate) <= 1).length, color: "text-destructive bg-destructive/10" },
            { label: "Next 3 days", count: appointments.filter(a => { const d = daysUntil(a.nextSessionDate); return d > 1 && d <= 3; }).length, color: "text-orange-600 bg-orange-50" },
            { label: "This week", count: appointments.filter(a => { const d = daysUntil(a.nextSessionDate); return d > 3 && d <= 7; }).length, color: "text-primary bg-primary/10" },
            { label: "Later", count: appointments.filter(a => daysUntil(a.nextSessionDate) > 7).length, color: "text-muted-foreground bg-secondary/50" },
          ].map(stat => (
            <div key={stat.label} className={`rounded-2xl p-4 ${stat.color} border border-transparent`}>
              <div className="text-2xl font-display font-bold">{stat.count}</div>
              <div className="text-xs font-medium mt-0.5 opacity-80">{stat.label}</div>
            </div>
          ))}
        </div>
      )}

      {/* Content */}
      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-28 rounded-2xl bg-secondary/50 animate-pulse" />
          ))}
        </div>
      ) : appointments.length === 0 ? (
        <div className="text-center py-24 bg-white rounded-3xl border border-dashed border-border shadow-sm">
          <CalendarX className="w-16 h-16 mx-auto text-muted-foreground/30 mb-4" />
          <h3 className="text-xl font-display font-bold text-foreground">No upcoming appointments</h3>
          <p className="text-muted-foreground text-sm mt-2 max-w-xs mx-auto">
            When sessions are recorded with a next session date, they will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {appointments.map(appt => {
            const days = daysUntil(appt.nextSessionDate);
            return (
              <Link key={appt.sessionId} href={`/patients/${appt.patientId}`}>
                <Card className="hover:border-primary/40 cursor-pointer transition-all duration-200 hover:shadow-md group">
                  <CardContent className="p-5">
                    <div className="flex items-center gap-4">
                      {/* Avatar */}
                      <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center font-bold text-lg flex-shrink-0">
                        {appt.patientName[0]}
                      </div>

                      {/* Main info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <span className="font-display font-bold text-foreground text-lg">{appt.patientName}</span>
                          {urgencyBadge(days)}
                        </div>

                        <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 text-primary/60" />
                            <span className="font-semibold text-foreground">{formatDate(appt.nextSessionDate)}</span>
                          </span>

                          {appt.studentName && (
                            <span className="flex items-center gap-1.5">
                              <User2 className="w-3.5 h-3.5" />
                              {appt.studentName}
                            </span>
                          )}

                          {appt.supervisorName && (
                            <span className="flex items-center gap-1.5">
                              <ShieldAlert className="w-3.5 h-3.5 text-indigo-400" />
                              {appt.supervisorName}
                            </span>
                          )}
                        </div>

                        {appt.notes && (
                          <p className="text-xs text-muted-foreground mt-1.5 line-clamp-1 italic">
                            Last note: {appt.notes}
                          </p>
                        )}
                      </div>

                      {/* Arrow */}
                      <ChevronRight className="w-5 h-5 text-muted-foreground/40 group-hover:text-primary transition-colors flex-shrink-0" />
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
