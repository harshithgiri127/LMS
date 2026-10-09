import { Switch, Route, Router as WouterRouter, Redirect, useLocation } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import useAuth, { ProvideAuth } from "@/hooks/use-auth";

// Pages
import LoginPage from "@/pages/LoginPage";
import DashboardPage from "@/pages/DashboardPage";
import VideosPage from "@/pages/VideosPage";
import PktPage from "@/pages/PktPage";
import DownloadsPage from "@/pages/DownloadsPage";
import AchievementsPage from "@/pages/AchievementsPage";
import CertificationsPage from "@/pages/CertificationsPage";
import NotificationsPage from "@/pages/NotificationsPage";
import AiCoachPage from "@/pages/AiCoachPage";
import AiCoachLandingPage from "@/pages/AiCoachLandingPage";
import ArcadeGamePage from "@/pages/ArcadeGamePage";
import EDBotPage from "@/pages/EDBotPage";
import ProfilePage from "@/pages/ProfilePage";
import VoicePracticeResultsPage from "@/components/voice-practice-results";
import TrainerDashboardPage from "@/pages/TrainerDashboardPage";
import AdminProgressPage from "@/pages/AdminProgressPage";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient();

function ProtectedRoute({ component: Component, ...rest }: any) {
  const { token, isLoading } = useAuth();
  const [location] = useLocation();

  if (isLoading) {
    return <div className="h-screen w-full flex items-center justify-center">Loading...</div>;
  }

  if (!token) {
    return <Redirect to="/login" />;
  }

  return <Component {...rest} />;
}

function Router() {
  return (
    <Switch>
      <Route path="/login" component={LoginPage} />
      <Route path="/">
        {() => {
          const { token, isLoading } = useAuth();
          if (isLoading) return <div className="h-screen w-full flex items-center justify-center">Loading...</div>;
          return token ? <Redirect to="/dashboard" /> : <Redirect to="/login" />;
        }}
      </Route>
      <Route path="/dashboard"><ProtectedRoute component={DashboardPage} /></Route>
      <Route path="/courses"><Redirect to="/videos" /></Route>
      <Route path="/videos"><ProtectedRoute component={VideosPage} /></Route>
      <Route path="/downloads"><ProtectedRoute component={DownloadsPage} /></Route>
      <Route path="/pkt"><ProtectedRoute component={PktPage} /></Route>
      <Route path="/achievements"><ProtectedRoute component={AchievementsPage} /></Route>
      <Route path="/certifications"><ProtectedRoute component={CertificationsPage} /></Route>
      <Route path="/notifications"><ProtectedRoute component={NotificationsPage} /></Route>
      {/* Voice Coach temporarily locked -- /ai-coach now shows the Saarthi external-tool link
          plus a "coming soon" card for Voice Coach. Restore AiCoachPage on this route later
          to bring Voice Coach itself back. */}
      <Route path="/ai-coach"><ProtectedRoute component={AiCoachLandingPage} /></Route>
      <Route path="/arcade"><ProtectedRoute component={ArcadeGamePage} /></Route>
      <Route path="/ed-bot"><ProtectedRoute component={EDBotPage} /></Route>
      <Route path="/voice-practice-results"><ProtectedRoute component={VoicePracticeResultsPage} /></Route>
      <Route path="/trainer-dashboard"><ProtectedRoute component={TrainerDashboardPage} /></Route>
      <Route path="/admin-progress"><ProtectedRoute component={AdminProgressPage} /></Route>
      <Route path="/profile"><ProtectedRoute component={ProfilePage} /></Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ProvideAuth>
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </ProvideAuth>
    </QueryClientProvider>
  );
}

export default App;
