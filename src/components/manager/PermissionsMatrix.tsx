import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CheckCircle2, XCircle, Shield, ShoppingCart, BarChart3, Settings, Monitor } from "lucide-react";

export function PermissionsMatrix() {
  const permissions = [
    {
      feature: "Point of Sale (POS)",
      icon: ShoppingCart,
      description: "Process orders, payments, and receipts",
      admin: true,
      manager: true,
      cashier: true,
    },
    {
      feature: "Kitchen Display System (KDS)",
      icon: Monitor,
      description: "View and update order preparation status",
      admin: true,
      manager: true,
      cashier: true,
    },
    {
      feature: "Manager Dashboard",
      icon: BarChart3,
      description: "Analytics, inventory, menu, and operations management",
      admin: true,
      manager: true,
      cashier: false,
    },
    {
      feature: "Admin Control Panel",
      icon: Settings,
      description: "System-wide configuration, branches, security, and users",
      admin: true,
      manager: false,
      cashier: false,
    },
    {
      feature: "User Role Management",
      icon: Shield,
      description: "Assign and revoke roles for employees",
      admin: true,
      manager: false,
      cashier: false,
    },
    {
      feature: "Financial Reports",
      icon: BarChart3,
      description: "View sales, tax, and financial analytics",
      admin: true,
      manager: true,
      cashier: false,
    },
    {
      feature: "Inventory Management",
      icon: BarChart3,
      description: "Manage stock levels, suppliers, and purchase orders",
      admin: true,
      manager: true,
      cashier: false,
    },
    {
      feature: "Employee Management",
      icon: Shield,
      description: "Manage employee profiles and schedules",
      admin: true,
      manager: true,
      cashier: false,
    },
    {
      feature: "Menu Management",
      icon: Settings,
      description: "Create and modify menu items, categories, and pricing",
      admin: true,
      manager: true,
      cashier: false,
    },
    {
      feature: "Branch Management",
      icon: Settings,
      description: "Create and configure multiple branch locations",
      admin: true,
      manager: false,
      cashier: false,
    },
    {
      feature: "Security Monitoring",
      icon: Shield,
      description: "View audit logs and security events",
      admin: true,
      manager: false,
      cashier: false,
    },
    {
      feature: "Data Retention",
      icon: Settings,
      description: "Configure data archival and cleanup policies",
      admin: true,
      manager: false,
      cashier: false,
    },
  ];

  const AccessIcon = ({ hasAccess }: { hasAccess: boolean }) => (
    hasAccess ? (
      <CheckCircle2 className="h-5 w-5 text-success" />
    ) : (
      <XCircle className="h-5 w-5 text-muted-foreground/30" />
    )
  );

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Shield className="h-6 w-6 text-primary" />
          <div>
            <CardTitle>Permissions Matrix</CardTitle>
            <CardDescription>
              Complete overview of feature access by role
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="mb-6 flex gap-4">
          <Badge variant="destructive" className="gap-2">
            <Shield className="h-4 w-4" />
            Admin - Full System Access
          </Badge>
          <Badge variant="default" className="gap-2">
            <Shield className="h-4 w-4" />
            Manager - Operations & Analytics
          </Badge>
          <Badge variant="secondary" className="gap-2">
            <Shield className="h-4 w-4" />
            Cashier - POS & KDS Only
          </Badge>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[300px]">Feature</TableHead>
              <TableHead className="w-[400px]">Description</TableHead>
              <TableHead className="text-center">Admin</TableHead>
              <TableHead className="text-center">Manager</TableHead>
              <TableHead className="text-center">Cashier</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {permissions.map((perm) => {
              const Icon = perm.icon;
              return (
                <TableRow key={perm.feature}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Icon className="h-4 w-4 text-primary" />
                      <span className="font-medium">{perm.feature}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {perm.description}
                  </TableCell>
                  <TableCell className="text-center">
                    <div className="flex justify-center">
                      <AccessIcon hasAccess={perm.admin} />
                    </div>
                  </TableCell>
                  <TableCell className="text-center">
                    <div className="flex justify-center">
                      <AccessIcon hasAccess={perm.manager} />
                    </div>
                  </TableCell>
                  <TableCell className="text-center">
                    <div className="flex justify-center">
                      <AccessIcon hasAccess={perm.cashier} />
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
