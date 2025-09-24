import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthGuard } from "@/components/AuthGuard";
import { AdminGuard } from "@/components/AdminGuard";
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import KYC from "./pages/KYC";
import Wallet from "./pages/Wallet";
import OfferRide from "./pages/OfferRide";
import FindRides from "./pages/FindRides";
import AdminDashboard from "./pages/admin/AdminDashboard";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/auth" element={<Auth />} />
          <Route path="/" element={
            <AuthGuard>
              <Dashboard />
            </AuthGuard>
          } />
          <Route path="/kyc" element={
            <AuthGuard>
              <KYC />
            </AuthGuard>
          } />
          <Route path="/wallet" element={
            <AuthGuard>
              <Wallet />
            </AuthGuard>
          } />
          <Route path="/offer-ride" element={
            <AuthGuard>
              <OfferRide />
            </AuthGuard>
          } />
          <Route path="/rides" element={
            <AuthGuard>
              <FindRides />
            </AuthGuard>
          } />
          <Route path="/admin" element={
            <AuthGuard>
              <AdminGuard>
                <AdminDashboard />
              </AdminGuard>
            </AuthGuard>
          } />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
