import { Link, useLocation } from "wouter";
import { HeartPulse, CalendarClock, MessageCircle, LogOut, CalendarPlus } from "lucide-react";
import { cn, getInitials } from "@/lib/utils";
import { useGetPatientMe, useLogout } from "@workspace/api-client-react";
import { queryClient } from "@/App";
import { useEffect } from "react";

const NAV_LINKS = [
  { href: "/patient/dashboard", label: "Dashboard", icon: CalendarClock },
  { href: "/patient/chat", label: "Chat", icon: MessageCircle },
  { href: "/patient/booking", label: "Book Appointment", icon: CalendarPlus },
];

export function PatientLayout({ children }: { children: React.ReactNode }) {
  const [location, setLocation] = useLocation();
  const { data: patient, isLoading, error } = useGetPatientMe({ query: { retry: false } });
  const logoutMutation = useLogout();

  useEffect(() => {
    if (!isLoading && (error || !patient) && !location.startsWith("/patient-login")) {
      setLocation("/patient-login");
    }
  }, [isLoading, error, patient, location, setLocation]);

  const handleLogout = () => {
    logoutMutation.mutate(undefined, {
      onSuccess: () => {
        queryClient.clear();
        window.location.href = `${import.meta.env.BASE_URL}patient-login`;
      },
    });
  };

  if (isLoading || !patient) return null;

  return (
    <div className="min-h-screen bg-background flex">
      {/* Sidebar */}
      <aside className="w-64 bg-emerald-700 text-white flex flex-col h-screen fixed left-0 top-0 hidden md:flex">
        <div className="p-6 flex items-center gap-3 border-b border-emerald-600">
          <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center">
            <HeartPulse className="w-6 h-6 text-white" />
          </div>
          <div className="font-display font-bold text-lg leading-tight">
            Patient<br /><span className="text-emerald-200">Portal</span>
          </div>
        </div>

        <div className="px-4 py-4 border-b border-emerald-600">
          <div className="p-3 rounded-xl bg-white/10 flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center font-bold text-sm">
              {getInitials(patient.name)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold truncate">{patient.name}</p>
              <p className="text-xs text-emerald-200 truncate">{patient.email}</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 px-4 py-6 space-y-1">
          {NAV_LINKS.map((link) => {
            const isActive = location.startsWith(link.href);
            return (
              <Link key={link.href} href={link.href} className={cn(
                "flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200",
                isActive
                  ? "bg-white/20 text-white shadow-sm"
                  : "text-emerald-100 hover:bg-white/10 hover:text-white"
              )}>
                <link.icon className="w-5 h-5" />
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-emerald-600">
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 w-full px-4 py-3 rounded-xl text-sm font-medium text-emerald-100 hover:bg-white/10 hover:text-white transition-colors"
          >
            <LogOut className="w-5 h-5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile bottom nav */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-emerald-700 border-t border-emerald-600 z-40 px-4 py-2 flex justify-around items-center">
        {NAV_LINKS.map((link) => {
          const isActive = location.startsWith(link.href);
          return (
            <Link key={link.href} href={link.href} className={cn(
              "flex flex-col items-center gap-1 p-2 rounded-lg transition-colors",
              isActive ? "text-white" : "text-emerald-200"
            )}>
              <link.icon className="w-6 h-6" />
              <span className="text-[10px] font-medium">{link.label}</span>
            </Link>
          );
        })}
        <button
          onClick={handleLogout}
          className="flex flex-col items-center gap-1 p-2 rounded-lg text-emerald-200 hover:text-white transition-colors"
        >
          <LogOut className="w-6 h-6" />
          <span className="text-[10px] font-medium">Out</span>
        </button>
      </div>

      {/* Main content */}
      <main className="flex-1 md:ml-64 pb-20 md:pb-0">
        <div className="max-w-4xl mx-auto p-4 md:p-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
          {children}
        </div>
      </main>
    </div>
  );
}
