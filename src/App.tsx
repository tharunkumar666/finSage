
import React, { Suspense } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { AuthProvider } from "./contexts/AuthContext";
import { ThemeProvider } from "./contexts/ThemeContext";
import { Loader2 } from "lucide-react";
import { MotionConfig } from "framer-motion";
import { loadPage } from "@/lib/loadPage";

// Critical path — static imports
import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";
import ProtectedRoute from "./components/ProtectedRoute";
import BottomNav from "./components/layout/BottomNav";
import CommandPalette from "./components/CommandPalette";

const ROUTE_TITLES: Record<string, string> = {
  "/auth/login": "Sign in", "/auth/register": "Create account", "/auth/forgot-password": "Reset password", "/auth/reset-password": "Set a new password",
  "/profile-completion": "Complete your profile", "/quiz": "Risk assessment", "/investment-journey": "Investment journey", "/dashboard": "Your money picture",
  "/investments": "Investments", "/debt": "Debt payoff", "/calculators": "Calculators", "/history": "Activity history", "/profile": "Profile",
  "/settings": "Settings", "/premium": "Premium", "/reports": "Reports", "/goals": "Goals", "/about": "About", "/contact": "Contact",
  "/features": "Features", "/privacy": "Privacy policy", "/terms": "Terms of service", "/help": "Help",
};

function RouteTitle() {
  const { pathname } = useLocation();
  React.useEffect(() => {
    const page = ROUTE_TITLES[pathname];
    document.title = page ? `${page} | FinSage` : "FinSage | See the whole picture";
  }, [pathname]);
  return null;
}

// Lazy-loaded pages
const Index = React.lazy(() => loadPage(() => import("./pages/Index")));
const ForgotPassword = React.lazy(() => loadPage(() => import("./pages/auth/ForgotPassword")));
const ResetPassword = React.lazy(() => loadPage(() => import("./pages/auth/ResetPassword")));
const RiskQuiz = React.lazy(() => loadPage(() => import("./pages/RiskQuiz")));
const Dashboard = React.lazy(() => loadPage(() => import("./pages/Dashboard")));
const Investments = React.lazy(() => loadPage(() => import("./pages/Investments")));
const DebtAdvisor = React.lazy(() => loadPage(() => import("./pages/DebtAdvisor")));
const Calculators = React.lazy(() => loadPage(() => import("./pages/Calculators")));
const History = React.lazy(() => loadPage(() => import("./pages/History")));
const Profile = React.lazy(() => loadPage(() => import("./pages/Profile")));
const Settings = React.lazy(() => loadPage(() => import("./pages/Settings")));
const Premium = React.lazy(() => loadPage(() => import("./pages/Premium")));
const Reports = React.lazy(() => loadPage(() => import("./pages/Reports")));
const NotFound = React.lazy(() => loadPage(() => import("./pages/NotFound")));
const About = React.lazy(() => loadPage(() => import("./pages/About")));
const Contact = React.lazy(() => loadPage(() => import("./pages/Contact")));
const Features = React.lazy(() => loadPage(() => import("./pages/Features")));
const Goals = React.lazy(() => loadPage(() => import("./pages/Goals")));
const ProfileCompletion = React.lazy(() => loadPage(() => import("./pages/ProfileCompletion")));
const InvestmentJourney = React.lazy(() => loadPage(() => import("./pages/InvestmentJourney")));
const Privacy = React.lazy(() => loadPage(() => import("./pages/Privacy")));
const Terms = React.lazy(() => loadPage(() => import("./pages/Terms")));
const Help = React.lazy(() => loadPage(() => import("./pages/Help")));

const queryClient = new QueryClient();

const SuspenseFallback = () => (
  <div className="flex min-h-dvh items-center justify-center bg-background">
    <Loader2 className="h-8 w-8 motion-safe:animate-spin text-primary" aria-label="Loading" />
  </div>
);

const App = () => (
  <MotionConfig reducedMotion="user">
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthProvider>
          <ThemeProvider>
            <Toaster />
            <Sonner />
            <BrowserRouter>
              <RouteTitle />
              <Suspense fallback={<SuspenseFallback />}>
                <Routes>
                <Route path="/" element={<Index />} />
                <Route path="/auth/login" element={<Login />} />
                <Route path="/auth/register" element={<Register />} />
                <Route path="/auth/forgot-password" element={<ForgotPassword />} />
                <Route path="/auth/reset-password" element={<ResetPassword />} />
                <Route path="/profile-completion" element={<ProtectedRoute><ProfileCompletion /></ProtectedRoute>} />
                <Route path="/quiz" element={<ProtectedRoute><RiskQuiz /></ProtectedRoute>} />
                <Route path="/investment-journey" element={<ProtectedRoute><InvestmentJourney /></ProtectedRoute>} />
                <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
                <Route path="/investments" element={<ProtectedRoute><Investments /></ProtectedRoute>} />
                <Route path="/debt" element={<ProtectedRoute><DebtAdvisor /></ProtectedRoute>} />
                <Route path="/calculators" element={<ProtectedRoute><Calculators /></ProtectedRoute>} />
                <Route path="/history" element={<ProtectedRoute><History /></ProtectedRoute>} />
                <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
                <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
                <Route path="/premium" element={<ProtectedRoute><Premium /></ProtectedRoute>} />
                <Route path="/reports" element={<ProtectedRoute><Reports /></ProtectedRoute>} />
                <Route path="/goals" element={<ProtectedRoute><Goals /></ProtectedRoute>} />
                <Route path="/about" element={<About />} />
                <Route path="/contact" element={<Contact />} />
                <Route path="/features" element={<Features />} />
                <Route path="/privacy" element={<Privacy />} />
                <Route path="/terms" element={<Terms />} />
                <Route path="/help" element={<Help />} />
                {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
                <Route path="*" element={<NotFound />} />
                </Routes>
              </Suspense>
              <BottomNav />
              <CommandPalette />
            </BrowserRouter>
          </ThemeProvider>
        </AuthProvider>
      </TooltipProvider>
    </QueryClientProvider>
  </MotionConfig>
);

export default App;
