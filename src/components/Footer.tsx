import idsLogo from "@/assets/ids-logo.png";

export function Footer() {
  return (
    <footer className="bg-background border-t mt-auto">
      <div className="container mx-auto px-4 py-6">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img src={idsLogo} alt="IDS Logo" className="h-8" />
            <div className="text-sm">
              <p className="font-semibold">Powered by IDS Inventor Design Studio</p>
              <p className="text-muted-foreground">Enterprise Restaurant Management Solutions</p>
            </div>
          </div>
          <div className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} All rights reserved
          </div>
        </div>
      </div>
    </footer>
  );
}
