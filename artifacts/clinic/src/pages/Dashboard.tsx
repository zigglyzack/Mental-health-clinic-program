import { useGetCurrentUser, useGetPatients, useGetUsers } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Users, UserSquare2, CalendarDays, Activity } from "lucide-react";

export default function Dashboard() {
  const { data: user } = useGetCurrentUser();
  const { data: patients = [] } = useGetPatients();
  const { data: users = [] } = useGetUsers({ query: { enabled: user?.role === 'admin' } });

  if (!user) return null;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-4xl font-display font-bold text-foreground">Welcome back, {user.name}</h1>
        <p className="text-muted-foreground mt-2 text-lg">Here's what's happening at the clinic today.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {user.role === 'admin' && (
          <Card className="bg-gradient-to-br from-primary/5 to-primary/10 border-primary/20">
            <CardContent className="p-6 flex items-center gap-4">
              <div className="w-14 h-14 bg-primary text-primary-foreground rounded-2xl flex items-center justify-center shadow-lg shadow-primary/30">
                <Users className="w-7 h-7" />
              </div>
              <div>
                <p className="text-sm font-semibold text-muted-foreground">Total Staff</p>
                <p className="text-3xl font-display font-bold text-foreground">{users.length}</p>
              </div>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardContent className="p-6 flex items-center gap-4">
            <div className="w-14 h-14 bg-secondary text-secondary-foreground rounded-2xl flex items-center justify-center">
              <UserSquare2 className="w-7 h-7" />
            </div>
            <div>
              <p className="text-sm font-semibold text-muted-foreground">Accessible Patients</p>
              <p className="text-3xl font-display font-bold text-foreground">{patients.length}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6 flex items-center gap-4">
            <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-2xl flex items-center justify-center">
              <CalendarDays className="w-7 h-7" />
            </div>
            <div>
              <p className="text-sm font-semibold text-muted-foreground">Recent Sessions</p>
              <p className="text-3xl font-display font-bold text-foreground">--</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Card className="h-full">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="w-5 h-5 text-primary" />
              Recent Activity
            </CardTitle>
          </CardHeader>
          <CardContent>
            {patients.length > 0 ? (
              <div className="space-y-4">
                {patients.slice(0, 5).map(p => (
                  <div key={p.id} className="flex items-center gap-4 p-4 rounded-xl border border-border/50 bg-secondary/20 hover:bg-secondary/40 transition-colors">
                    <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm">
                      {p.name[0]}
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold text-foreground">{p.name}</p>
                      <p className="text-xs text-muted-foreground">Added recently</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-muted-foreground">
                <p>No recent activity found.</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="h-full bg-primary text-primary-foreground border-transparent overflow-hidden relative">
          <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent pointer-events-none" />
          <CardHeader className="relative z-10">
            <CardTitle>Your Role: <span className="capitalize">{user.role}</span></CardTitle>
          </CardHeader>
          <CardContent className="relative z-10 space-y-4">
            <p className="text-primary-foreground/80 leading-relaxed">
              {user.role === 'admin' && "You have full access to manage users, patients, and view all records. Use the sidebar to navigate to management sections."}
              {user.role === 'supervisor' && "You can view patients assigned to your student therapists, review their session notes, and provide supervision comments."}
              {user.role === 'student' && "You can view your assigned patients, document new therapy sessions, and schedule follow-ups."}
            </p>
            <img 
              src={`${import.meta.env.BASE_URL}images/logo-icon.png`} 
              alt="Logo" 
              className="w-24 h-24 opacity-20 absolute bottom-4 right-4 mix-blend-overlay"
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
