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

  // Fixed branch creation with duplicate handling
  const createBranchMutation = useMutation({
    mutationFn: async () => {
      // First, check if branch already exists
      const { data: existingBranch, error: checkError } = await supabase
        .from('branches')
        .select('*')
        .eq('branch_code', branchCode.toUpperCase())
        .maybeSingle();

      if (checkError && checkError.code !== 'PGRST116') { // PGRST116 = not found
        throw checkError;
      }

      let branch;

      if (existingBranch) {
        // Branch exists - use it or update it
        console.log('Branch already exists, using existing branch:', existingBranch);
        branch = existingBranch;
        
        // Optionally update the branch if needed
        const { data: updatedBranch, error: updateError } = await supabase
          .from('branches')
          .update({
            branch_name: branchName,
            address: branchAddress,
            updated_at: new Date().toISOString()
          })
          .eq('id', existingBranch.id)
          .select()
          .single();

        if (updateError) {
          console.error('Error updating branch:', updateError);
        } else {
          branch = updatedBranch;
        }
      } else {
        // Branch doesn't exist - create new one
        const { data: newBranch, error: insertError } = await supabase
          .from('branches')
          .insert([{
            branch_code: branchCode.toUpperCase(),
            branch_name: branchName,
            address: branchAddress,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          }])
          .select()
          .single();

        if (insertError) {
          if (insertError.code === '23505') { // Unique violation
            // Handle duplicate key error gracefully
            console.log('Branch code already exists, fetching existing...');
            const { data: existing } = await supabase
              .from('branches')
              .select('*')
              .eq('branch_code', branchCode.toUpperCase())
              .single();
            branch = existing;
          } else {
            throw insertError;
          }
        } else {
          branch = newBranch;
        }
      }

      // Store branch info in localStorage for persistence
      localStorage.setItem('branchCode', branch.branch_code);
      localStorage.setItem('branchId', branch.id);
      
      return branch;
    },
    onSuccess: () => {
      toast.success(`Branch ${branchCode} set up successfully!`);
      setStep(2);
    },
    onError: (error: any) => {
      console.error('Error setting up branch:', error);
      toast.error(error.message || "Failed to create branch");
    },
  });

  const createCategoryMutation = useMutation({
    mutationFn: async () => {
      const categories = categoryName.split(",").map(name => name.trim()).filter(Boolean);
      
      // First, check if categories already exist to avoid duplicates
      const { data: existingCategories } = await supabase
        .from("categories")
        .select("name");

      const existingNames = new Set(existingCategories?.map(c => c.name.toLowerCase()) || []);
      
      // Filter out categories that already exist
      const newCategories = categories.filter(name => !existingNames.has(name.toLowerCase()));
      
      if (newCategories.length === 0) {
        toast.info("All categories already exist");
        return;
      }

      const { error } = await supabase
        .from("categories")
        .insert(newCategories.map((name, index) => ({
          name,
          display_order: index,
          color: ['#FF6B35', '#004E89', '#F77F00', '#06A77D', '#A23B72'][index % 5],
        })));
      
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Categories created successfully");
      queryClient.invalidateQueries({ queryKey: ["categories"] });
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
                  onChange={(e) => setBranchCode(e.target.value.toUpperCase())}
                />
                <p className="text-sm text-muted-foreground">
                  Branch code will be automatically converted to uppercase
                </p>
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
                {createBranchMutation.isPending ? "Setting up..." : "Continue"}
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