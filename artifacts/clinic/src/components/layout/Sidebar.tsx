import { Link, useLocation } from "wouter";
import { 
  Users, 
  UserSquare2, 
  LayoutDashboard, 
  LogOut, 
  ShieldAlert,
  CalendarHeart
} from "lucide-react";
import { cn, getInitials } from "@/lib/utils";
import { useGetCurrentUser, useLogout } from "@workspace/api-client-react";
import { queryClient } from "@/App";

export function Sidebar() {
  const [location] = useLocation();
  const { data: user } = useGetCurrentUser();
  const logoutMutation = useLogout();

  const handleLogout = () => {
    logoutMutation.mutate(undefined, {
      onSuccess: () => {
        queryClient.clear();
        window.location.href = `${import.meta.env.BASE_URL}login`;
      }
    });
  };

  if (!user) return null;

  const links = [
    { href: "/", label: "Dashboard", icon: LayoutDashboard, roles: ["admin", "supervisor", "student"] },
    { href: "/patients", label: "Patients", icon: UserSquare2, roles: ["admin", "supervisor", "student"] },
    { href: "/users", label: "Users & Staff", icon: Users, roles: ["admin"] },
  ];

  const visibleLinks = links.filter(link => link.roles.includes(user.role));

  return (
    <aside className="w-64 bg-card border-r border-border flex flex-col h-screen fixed left-0 top-0 hidden md:flex">
      <div className="p-6 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
          <CalendarHeart className="w-6 h-6" />
        </div>
        <div className="font-display font-bold text-lg leading-tight">
          Campus<br/><span className="text-primary">Mental Health</span>
        </div>
      </div>

      <div className="px-4 py-2">
        <div className="p-4 rounded-xl bg-secondary/50 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold text-sm shadow-sm">
            {getInitials(user.name)}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold truncate">{user.name}</p>
            <p className="text-xs text-muted-foreground capitalize flex items-center gap-1">
              {user.role === 'admin' && <ShieldAlert className="w-3 h-3 text-destructive" />}
              {user.role}
            </p>
          </div>
        </div>
      </div>

      <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto">
        {visibleLinks.map((link) => {
          const isActive = location === link.href || (link.href !== '/' && location.startsWith(link.href));
          return (
            <Link key={link.href} href={link.href} className={cn(
              "flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 group",
              isActive 
                ? "bg-primary text-primary-foreground shadow-md shadow-primary/20" 
                : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
            )}>
              <link.icon className={cn("w-5 h-5", isActive ? "text-primary-foreground" : "text-muted-foreground group-hover:text-primary")} />
              {link.label}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 mt-auto border-t border-border/50">
        <button 
          onClick={handleLogout}
          className="flex items-center gap-3 w-full px-4 py-3 rounded-xl text-sm font-medium text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors"
        >
          <LogOut className="w-5 h-5" />
          Sign Out
        </button>
      </div>
    </aside>
  );
}

export function MobileNav() {
  const [location] = useLocation();
  const { data: user } = useGetCurrentUser();
  const logoutMutation = useLogout();

  if (!user) return null;

  const links = [
    { href: "/", label: "Dashboard", icon: LayoutDashboard, roles: ["admin", "supervisor", "student"] },
    { href: "/patients", label: "Patients", icon: UserSquare2, roles: ["admin", "supervisor", "student"] },
    { href: "/users", label: "Users", icon: Users, roles: ["admin"] },
  ].filter(link => link.roles.includes(user.role));

  return (
    <div className="md:hidden fixed bottom-0 left-0 right-0 bg-background border-t border-border z-40 px-6 py-3 flex justify-between items-center pb-safe">
      {links.map((link) => {
        const isActive = location === link.href || (link.href !== '/' && location.startsWith(link.href));
        return (
          <Link key={link.href} href={link.href} className={cn(
            "flex flex-col items-center gap-1 p-2 rounded-lg transition-colors",
            isActive ? "text-primary" : "text-muted-foreground hover:text-foreground"
          )}>
            <link.icon className={cn("w-6 h-6", isActive && "fill-primary/20")} />
            <span className="text-[10px] font-medium">{link.label}</span>
          </Link>
        );
      })}
      <button 
        onClick={() => {
          logoutMutation.mutate(undefined, {
            onSuccess: () => {
              queryClient.clear();
              window.location.href = `${import.meta.env.BASE_URL}login`;
            }
          });
        }}
        className="flex flex-col items-center gap-1 p-2 rounded-lg text-muted-foreground hover:text-destructive transition-colors"
      >
        <LogOut className="w-6 h-6" />
        <span className="text-[10px] font-medium">Out</span>
      </button>
    </div>
  );
}
