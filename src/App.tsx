import { Suspense, lazy } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";

// Lazy load all page components
const Index = lazy(() => import("./pages/Index"));
const Auth = lazy(() => import("./pages/Auth"));
const POS = lazy(() => import("./pages/POS"));
const KDS = lazy(() => import("./pages/KDS"));
const Manager = lazy(() => import("./pages/Manager"));
const Admin = lazy(() => import("./pages/Admin"));
const CustomerDisplay = lazy(() => import("./pages/CustomerDisplay"));
const CustomerApp = lazy(() => import("./pages/CustomerApp"));
const MenuBoard = lazy(() => import("./pages/MenuBoard"));
const QROrdering = lazy(() => import("./pages/QROrdering"));
const TimeClock = lazy(() => import("./pages/TimeClock"));
const PayrollDashboard = lazy(() => import("./pages/PayrollDashboard"));
const SupportPortal = lazy(() => import("./pages/SupportPortal"));
const AnalyticsHub = lazy(() => import("./pages/AnalyticsHub"));
const Blog = lazy(() => import("./pages/Blog"));
const NotFound = lazy(() => import("./pages/NotFound"));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

// Loading fallback component
const LoadingFallback = () => (
  <div className="flex items-center justify-center min-h-screen bg-background">
    <div className="flex flex-col items-center gap-4">
      <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      <p className="text-sm text-muted-foreground">Loading...</p>
    </div>
  </div>
);

const App = () => (
  <HelmetProvider>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Suspense fallback={<LoadingFallback />}>
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<Index />} />
              <Route path="/auth" element={<Auth />} />
              <Route path="/customer" element={<CustomerApp />} />
              <Route path="/menu-board" element={<MenuBoard />} />
              <Route path="/qr-order" element={<QROrdering />} />
              <Route path="/blog" element={<Blog />} />
              
              {/* Protected Routes */}
              <Route path="/pos" element={<POS />} />
              <Route path="/kds" element={<KDS />} />
              <Route path="/manager" element={<Manager />} />
              <Route path="/admin" element={<Admin />} />
              <Route path="/display" element={<CustomerDisplay />} />
              <Route path="/time-clock" element={<TimeClock />} />
              <Route path="/hr/payroll" element={<PayrollDashboard />} />
              <Route path="/support-portal" element={<SupportPortal />} />
              <Route path="/analytics-hub" element={<AnalyticsHub />} />
              
              {/* 404 Fallback */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  </HelmetProvider>
);

export default App;