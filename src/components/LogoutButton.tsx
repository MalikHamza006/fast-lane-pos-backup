import { Button } from "@/components/ui/button";
import { LogOut } from "lucide-react";
import { useLogout } from "@/hooks/useLogout";

interface LogoutButtonProps {
  variant?: "default" | "destructive" | "outline" | "secondary" | "ghost" | "link";
  size?: "default" | "sm" | "lg" | "icon";
  className?: string;
  showIcon?: boolean;
  label?: string;
}

export function LogoutButton({
  variant = "default",
  size = "default",
  className = "",
  showIcon = true,
  label = "Logout"
}: LogoutButtonProps) {
  const { logout } = useLogout();

  return (
    <Button
      variant={variant}
      size={size}
      onClick={logout}
      className={className}
    >
      {showIcon && <LogOut className="w-4 h-4 mr-2" />}
      {label}
    </Button>
  );
}