import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useLogin } from "@workspace/api-client-react";
import { Button } from "@/components/ui/Button";
import { Input, Label } from "@/components/ui/Input";
import { toast } from "@/hooks/use-toast";
import { queryClient } from "@/App";
import { ShieldAlert, ShieldCheck } from "lucide-react";

const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

type LoginForm = z.infer<typeof loginSchema>;

export default function Login() {
  const { register, handleSubmit, formState: { errors } } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  });

  const loginMutation = useLogin();

  const onSubmit = (data: LoginForm) => {
    loginMutation.mutate({ data }, {
      onSuccess: () => {
        toast({ title: "Welcome back!", type: "success" });
        queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
      },
      onError: (error) => {
        toast({ 
          title: "Login failed", 
          description: error.response?.data?.error || "Invalid credentials", 
          type: "error" 
        });
      }
    });
  };

  return (
    <div className="min-h-screen flex">
      {/* Left side - Image */}
      <div className="hidden lg:flex lg:w-1/2 relative bg-primary items-center justify-center overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary via-primary/80 to-secondary/40 mix-blend-multiply z-10" />
        <img 
          src={`${import.meta.env.BASE_URL}images/clinic-hero.png`}
          alt="Clinic Background"
          className="absolute inset-0 w-full h-full object-cover opacity-60"
        />
        <div className="relative z-20 p-12 text-white max-w-lg">
          <div className="w-16 h-16 bg-white/10 rounded-2xl backdrop-blur-md flex items-center justify-center mb-8 border border-white/20">
            <ShieldCheck className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-5xl font-display font-bold mb-6 leading-tight">
            Empowering student wellness.
          </h1>
          <p className="text-lg text-white/80 leading-relaxed">
            The complete management platform for college mental health clinics. Secure, compliant, and easy to use for admins, supervisors, and student therapists.
          </p>
        </div>
      </div>

      {/* Right side - Form */}
      <div className="flex-1 flex flex-col justify-center px-4 sm:px-6 lg:flex-none lg:w-1/2 lg:px-20 xl:px-24 bg-background">
        <div className="mx-auto w-full max-w-sm">
          <div className="text-center lg:text-left mb-10">
            <div className="lg:hidden w-12 h-12 bg-primary/10 text-primary rounded-xl flex items-center justify-center mx-auto mb-6">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <h2 className="text-3xl font-display font-bold text-foreground tracking-tight">Sign in to your account</h2>
            <p className="mt-2 text-muted-foreground">Enter your details to access the portal.</p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="email">Email address</Label>
              <Input 
                id="email" 
                type="email" 
                placeholder="you@university.edu"
                {...register("email")}
              />
              {errors.email && <p className="text-sm text-destructive font-medium">{errors.email.message}</p>}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">Password</Label>
              </div>
              <Input 
                id="password" 
                type="password" 
                placeholder="••••••••"
                {...register("password")}
              />
              {errors.password && <p className="text-sm text-destructive font-medium">{errors.password.message}</p>}
            </div>

            <Button 
              type="submit" 
              className="w-full h-12 text-base" 
              isLoading={loginMutation.isPending}
            >
              Sign in
            </Button>
          </form>
          
          <div className="mt-10 p-4 bg-secondary/50 rounded-xl text-sm text-center text-muted-foreground border border-border">
            <p className="font-semibold text-foreground mb-1">Demo Access Roles:</p>
            <p>Admin, Supervisor, or Student Therapist</p>
          </div>
        </div>
      </div>
    </div>
  );
}
