import { useState, useEffect } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "./lib/queryClient";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Navigation from "./components/navigation";
import OrderPage from "./pages/order";
import BaristaPage from "./pages/barista";
import AdminPage from "./pages/admin";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { apiRequest } from "./lib/queryClient";
import { useToast } from "./hooks/use-toast";

function PasswordPrompt({ type, onAuthenticated }: { type: 'barista' | 'admin', onAuthenticated: () => void }) {
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await apiRequest("POST", "/api/verify-password", { type, password });
      onAuthenticated();
    } catch (error) {
      toast({
        title: "Authentication Failed",
        description: "Incorrect password. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center p-8">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Password Protected</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <p className="text-sm text-gray-500">
                Please enter the password to access the {type === 'admin' ? 'Admin Panel' : 'Barista Dashboard'}.
              </p>
              <Input
                type="password"
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoFocus
                data-testid={`input-password-${type}`}
              />
            </div>
            <Button 
              type="submit" 
              className="w-full" 
              disabled={isLoading}
              data-testid={`button-login-${type}`}
            >
              {isLoading ? "Verifying..." : "Access"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

function App() {
  const [activeTab, setActiveTab] = useState('order');
  const [isBaristaAuthed, setIsBaristaAuthed] = useState(false);
  const [isAdminAuthed, setIsAdminAuthed] = useState(false);

  // Force re-auth on every tab access by not persisting in sessionStorage
  const handleTabChange = (tab: string) => {
    if (tab === 'barista') {
      setIsBaristaAuthed(false);
      setIsAdminAuthed(false);
    } else if (tab === 'admin') {
      setIsAdminAuthed(false);
      setIsBaristaAuthed(false);
    }
    setActiveTab(tab);
  };

  const renderCurrentPage = () => {
    switch (activeTab) {
      case 'order':
        return <OrderPage />;
      case 'barista':
        if (!isBaristaAuthed) {
          return <PasswordPrompt type="barista" onAuthenticated={() => setIsBaristaAuthed(true)} />;
        }
        return <BaristaPage />;
      case 'admin':
        if (!isAdminAuthed) {
          return <PasswordPrompt type="admin" onAuthenticated={() => setIsAdminAuthed(true)} />;
        }
        return <AdminPage />;
      default:
        return <OrderPage />;
    }
  };

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <div className="min-h-screen bg-gray-50 font-sans">
          <Navigation activeTab={activeTab} onTabChange={handleTabChange} />
          {renderCurrentPage()}
        </div>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
