import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Settings, Building2, Utensils, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

interface SetupWizardProps {
  open: boolean;
  onComplete: () => void;
}

export function SetupWizard({ open, onComplete }: SetupWizardProps) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [step, setStep] = useState(1);
  const [branchName, setBranchName] = useState("");
  const [branchCode, setBranchCode] = useState("");
  const [branchAddress, setBranchAddress] = useState("");
  const [categoryName, setCategoryName] = useState("");

  const createBranchMutation = useMutation({
    mutationFn: async () => {
      const { data: branch, error } = await supabase
        .from("branches")
        .insert({
          branch_name: branchName,
          branch_code: branchCode,
          address: branchAddress,
        })
        .select()
        .single();
      
      if (error) throw error;
      return branch;
    },
    onSuccess: () => {
      toast.success("Branch created successfully");
      setStep(2);
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to create branch");
    },
  });

  const createCategoryMutation = useMutation({
    mutationFn: async () => {
      const categories = categoryName.split(",").map(name => name.trim()).filter(Boolean);
      const { error } = await supabase
        .from("categories")
        .insert(categories.map((name, index) => ({
          name,
          display_order: index,
          color: ['#FF6B35', '#004E89', '#F77F00', '#06A77D', '#A23B72'][index % 5],
        })));
      
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Categories created successfully");
      queryClient.invalidateQueries();
      setStep(3);
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to create categories");
    },
  });

  const handleComplete = () => {
    onComplete();
    navigate("/admin");
  };

  return (
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogContent className="max-w-2xl" onPointerDownOutside={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-2xl">
            <Settings className="h-6 w-6 text-primary" />
            System Setup Wizard
          </DialogTitle>
        </DialogHeader>

        {step === 1 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="h-5 w-5 text-primary" />
                Step 1: Create Your First Branch
              </CardTitle>
              <CardDescription>
                Set up your main branch location
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="branchName">Branch Name *</Label>
                <Input
                  id="branchName"
                  placeholder="Main Branch"
                  value={branchName}
                  onChange={(e) => setBranchName(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="branchCode">Branch Code *</Label>
                <Input
                  id="branchCode"
                  placeholder="MB001"
                  value={branchCode}
                  onChange={(e) => setBranchCode(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="branchAddress">Address *</Label>
                <Input
                  id="branchAddress"
                  placeholder="123 Main Street, City"
                  value={branchAddress}
                  onChange={(e) => setBranchAddress(e.target.value)}
                />
              </div>
              <Button
                onClick={() => createBranchMutation.mutate()}
                disabled={!branchName || !branchCode || !branchAddress || createBranchMutation.isPending}
                className="w-full"
              >
                {createBranchMutation.isPending ? "Creating..." : "Continue"}
              </Button>
            </CardContent>
          </Card>
        )}

        {step === 2 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Utensils className="h-5 w-5 text-primary" />
                Step 2: Create Menu Categories
              </CardTitle>
              <CardDescription>
                Add your initial menu categories (comma-separated)
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="categories">Categories *</Label>
                <Input
                  id="categories"
                  placeholder="Burgers, Pizza, Drinks, Desserts, Appetizers"
                  value={categoryName}
                  onChange={(e) => setCategoryName(e.target.value)}
                />
                <p className="text-sm text-muted-foreground">
                  Separate multiple categories with commas
                </p>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => setStep(1)}
                  className="flex-1"
                >
                  Back
                </Button>
                <Button
                  onClick={() => createCategoryMutation.mutate()}
                  disabled={!categoryName || createCategoryMutation.isPending}
                  className="flex-1"
                >
                  {createCategoryMutation.isPending ? "Creating..." : "Continue"}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {step === 3 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-success" />
                Setup Complete!
              </CardTitle>
              <CardDescription>
                Your system is ready to use
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-lg bg-muted p-4 space-y-2">
                <p className="text-sm">✓ Admin account configured</p>
                <p className="text-sm">✓ First branch created</p>
                <p className="text-sm">✓ Menu categories added</p>
              </div>
              <p className="text-muted-foreground">
                You can now start adding menu items, employees, and managing your restaurant operations.
              </p>
              <Button onClick={handleComplete} className="w-full">
                Go to Admin Dashboard
              </Button>
            </CardContent>
          </Card>
        )}
      </DialogContent>
    </Dialog>
  );
}
