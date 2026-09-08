import { useState } from "react";
import { useLocation } from "wouter";
import { useLogin } from "@workspace/api-client-react";
import useAuth from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";

export default function LoginPage() {
  const [, setLocation] = useLocation();
  const { login } = useAuth();
  const { toast } = useToast();
  const loginRequest = useLogin();

  const [employeeId, setEmployeeId] = useState("");
  const [password, setPassword] = useState("");

  const handleLogin = (event: React.FormEvent) => {
    event.preventDefault();

    loginRequest.mutate(
      {
        data: {
          employeeId: employeeId.trim().toUpperCase(),
          password,
        },
      },
      {
        onSuccess: (result) => {
          login(result.token, result.employee);
          setLocation("/dashboard");
        },
        onError: () => {
          toast({
            title: "Sign-in failed",
            description: "Please check your User ID and password and try again.",
            variant: "destructive",
          });
        },
      },
    );
  };

  return (
    <div className="min-h-[100dvh] flex w-full">
      <div
        className="hidden lg:flex flex-1 relative flex-col justify-between p-12 overflow-hidden"
        style={{ background: "linear-gradient(120deg, #E2231A 0%, #C81E16 60%, #A8170F 100%)" }}
      >
        <div className="absolute inset-0 opacity-5 pointer-events-none flex items-center justify-center">
          <svg width="800" height="800" viewBox="0 0 48 48" fill="none">
            <path d="M16 4H30L42 16V32L30 44H16L4 32V16L16 4Z" fill="#fff" />
          </svg>
        </div>

        <div className="relative z-10">
          <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center mb-8 shadow-xl">
            <svg width="40" height="40" viewBox="0 0 48 48" fill="none">
              <path d="M16 4H30L42 16V32L30 44H16L4 32V16L16 4Z" fill="#E2231A" />
              <path d="M14 14H22L28 20H20L14 14Z" fill="#fff" />
              <path d="M14 14L28 20L22 32H14L20 20L14 14Z" fill="#fff" fillOpacity="0.55" />
            </svg>
          </div>
          <h1 className="text-4xl font-bold text-white tracking-tight leading-tight max-w-md">Snapdeal Learning Hub</h1>
          <p className="text-white/80 text-lg mt-4 max-w-sm font-medium">Empowering CS Ops to deliver excellence at scale.</p>
        </div>

        <div className="relative z-10 flex gap-8">
          <div>
            <p className="text-white font-bold text-2xl">Live</p>
            <p className="text-white/70 text-sm font-medium">Training Videos</p>
          </div>
          <div>
            <p className="text-white font-bold text-2xl">AI</p>
            <p className="text-white/70 text-sm font-medium">Practice Coach</p>
          </div>
          <div>
            <p className="text-white font-bold text-2xl">Daily</p>
            <p className="text-white/70 text-sm font-medium">Progress Tracking</p>
          </div>
        </div>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center p-8 bg-white relative">
        <div className="w-full max-w-[400px]">
          <div className="lg:hidden flex items-center gap-3 mb-8">
            <svg width="34" height="34" viewBox="0 0 48 48" fill="none">
              <path d="M16 4H30L42 16V32L30 44H16L4 32V16L16 4Z" fill="#E2231A" />
              <path d="M14 14H22L28 20H20L14 14Z" fill="#fff" />
              <path d="M14 14L28 20L22 32H14L20 20L14 14Z" fill="#fff" fillOpacity="0.55" />
            </svg>
            <span className="font-bold text-xl tracking-tight">Snapdeal Learning</span>
          </div>

          <div className="animate-in fade-in slide-in-from-bottom-4 duration-400">
            <h2 className="text-3xl font-bold tracking-tight text-[#16181D]">CX Login</h2>
            <p className="text-[#4B505C] mt-2 mb-8">Use the User ID and password shared with you to access your training.</p>

            <form onSubmit={handleLogin} className="space-y-5">
              <div className="space-y-1.5">
                <label htmlFor="employeeId" className="text-sm font-bold text-[#16181D]">User ID</label>
                <Input
                  id="employeeId"
                  value={employeeId}
                  onChange={(event) => setEmployeeId(event.target.value)}
                  placeholder="e.g. CX-7KQ2M9"
                  className="h-12 bg-white"
                  required
                  autoComplete="username"
                  data-testid="input-user-id"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="password" className="text-sm font-bold text-[#16181D]">Password</label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  className="h-12 bg-white"
                  required
                  autoComplete="current-password"
                  data-testid="input-password"
                />
              </div>

              <Button
                type="submit"
                className="w-full h-12 text-base font-bold bg-[#E2231A] hover:bg-[#B91C12] mt-2"
                disabled={loginRequest.isPending}
                data-testid="button-login"
              >
                {loginRequest.isPending ? "Signing in..." : "Sign In"}
              </Button>
            </form>
          </div>
        </div>

        <div className="absolute bottom-8 text-center w-full text-xs font-medium text-[#878D99]">
          Powered by Snapdeal Learning
        </div>
      </div>
    </div>
  );
}