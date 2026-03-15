import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/Toaster";
import { AppLayout } from "@/components/layout/AppLayout";

// Pages
import Login from "@/pages/Login";
import Dashboard from "@/pages/Dashboard";
import Patients from "@/pages/Patients";
import PatientDetail from "@/pages/PatientDetail";
import Users from "@/pages/Users";
import Schedule from "@/pages/Schedule";
import AppointmentRequests from "@/pages/AppointmentRequests";
import StaffChat from "@/pages/StaffChat";
import PatientLogin from "@/pages/patient-portal/PatientLogin";
import PatientDashboard from "@/pages/patient-portal/PatientDashboard";
import PatientChat from "@/pages/patient-portal/PatientChat";
import PatientBooking from "@/pages/patient-portal/PatientBooking";
import { PatientLayout } from "@/components/layout/PatientLayout";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4">
      <h1 className="text-6xl font-display font-bold text-primary mb-4">404</h1>
      <p className="text-xl text-muted-foreground">Page not found</p>
    </div>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/login" component={Login} />
      
      {/* Protected Routes wrapped in Layout */}
      <Route path="/">
        <AppLayout><Dashboard /></AppLayout>
      </Route>
      <Route path="/patients">
        <AppLayout><Patients /></AppLayout>
      </Route>
      <Route path="/patients/:id">
        <AppLayout><PatientDetail /></AppLayout>
      </Route>
      <Route path="/users">
        <AppLayout><Users /></AppLayout>
      </Route>
      <Route path="/schedule">
        <AppLayout><Schedule /></AppLayout>
      </Route>
      
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
        <Router />
      </WouterRouter>
      <Toaster />
    </QueryClientProvider>
  );
}

export default App;
