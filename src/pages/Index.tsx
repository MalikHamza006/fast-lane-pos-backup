import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  ShoppingCart, 
  Users, 
  TrendingUp, 
  Package, 
  Receipt, 
  BarChart3,
  Store,
  Truck,
  Bell,
  Shield
} from "lucide-react";
import posHero from "@/assets/pos-hero.jpg";
import kdsHero from "@/assets/kds-hero.jpg";
import reportsHero from "@/assets/reports-hero.jpg";
import adminHero from "@/assets/admin-hero.jpg";
import idsLogo from "@/assets/ids-logo.png";
import { Footer } from "@/components/Footer";
import { useAuth } from "@/hooks/useAuth";
import { RoleBadges } from "@/components/RoleBadges";

export default function Index() {
  const { user } = useAuth();

  const features = [
    {
      icon: ShoppingCart,
      title: "Point of Sale",
      description: "Tablet-optimized POS with split payments, promotions, and customer lookup",
      color: "text-primary",
      image: posHero,
      link: "/pos"
    },
    {
      icon: BarChart3,
      title: "Kitchen Display",
      description: "Multi-branch real-time order tracking with prep time management",
      color: "text-accent",
      image: kdsHero,
      link: "/kds"
    },
    {
      icon: TrendingUp,
      title: "Manager Dashboard",
      description: "Complete operations management with inventory, orders, and employee tracking",
      color: "text-success",
      image: reportsHero,
      link: "/manager"
    },
    {
      icon: Shield,
      title: "Admin Panel",
      description: "Complete control over branches, currencies, feedback, and system settings",
      color: "text-secondary",
      image: adminHero,
      link: "/admin"
    }
  ];

  const capabilities = [
    { icon: Store, label: "Multi-Branch", desc: "100+ locations" },
    { icon: Package, label: "Inventory", desc: "Real-time tracking" },
    { icon: Users, label: "Customer Loyalty", desc: "Points & rewards" },
    { icon: Receipt, label: "Bulk Orders", desc: "Branch-to-branch" },
    { icon: Bell, label: "Notifications", desc: "Real-time alerts" },
    { icon: Truck, label: "Order Types", desc: "Dine-in, delivery, takeaway" }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/30 to-background">
      <header className="border-b bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container-responsive py-3 md:py-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 md:gap-3 min-w-0">
            <img src={idsLogo} alt="IDS Logo" className="h-8 md:h-10 flex-shrink-0" />
            <div className="min-w-0">
              <h1 className="text-sm md:text-xl font-bold text-foreground truncate">Restaurant POS Pro</h1>
              <p className="text-xs text-muted-foreground hidden sm:block">by IDS Inventor Design Studio</p>
            </div>
          </div>
          <div className="flex items-center gap-2 md:gap-3 flex-shrink-0">
            {user && <div className="hidden lg:block"><RoleBadges userId={user.id} /></div>}
            <div className="flex gap-1 md:gap-2">
              {!user ? (
                <Button asChild variant="outline" size="sm" className="md:h-10">
                  <Link to="/auth">Login</Link>
                </Button>
              ) : (
                <>
                  <Button asChild variant="outline" size="sm" className="hidden md:flex md:h-10">
                    <Link to="/time-clock">Time Clock</Link>
                  </Button>
                  <Button asChild variant="outline" size="sm" className="hidden sm:flex md:h-10">
                    <Link to="/admin">Admin</Link>
                  </Button>
                  <Button asChild size="sm" className="md:h-10">
                    <Link to="/manager">Dashboard</Link>
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="container-responsive py-8 md:py-12">
        <section className="text-center mb-12 md:mb-16 animate-in fade-in slide-in-from-bottom-4 duration-1000">
          <Badge variant="secondary" className="mb-3 md:mb-4 text-xs md:text-sm">
            Production Ready • Enterprise Scale
          </Badge>
          <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold mb-3 md:mb-4 bg-gradient-to-r from-primary via-accent to-primary bg-clip-text text-transparent px-4">
            Complete Restaurant Management
          </h2>
          <p className="text-base md:text-lg lg:text-xl text-muted-foreground max-w-2xl mx-auto mb-6 md:mb-8 px-4">
            Multi-branch POS system with real-time inventory, customer loyalty, bulk ordering, and comprehensive analytics
          </p>
          <div className="flex flex-col sm:flex-row gap-3 md:gap-4 justify-center px-4">
            <Button asChild size="lg" className="text-base md:text-lg w-full sm:w-auto">
              <Link to="/pos">
                <ShoppingCart className="mr-2 h-4 w-4 md:h-5 md:w-5" />
                Launch POS
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg" className="text-base md:text-lg w-full sm:w-auto">
              <Link to="/display">
                Customer Display
              </Link>
            </Button>
          </div>
        </section>

        <section className="grid sm:grid-cols-2 gap-4 md:gap-6 lg:gap-8 mb-12 md:mb-16">
          {features.map((feature, idx) => (
            <Card 
              key={feature.title} 
              className="group hover:shadow-xl transition-all duration-300 overflow-hidden animate-in fade-in slide-in-from-bottom-8"
              style={{ animationDelay: `${idx * 150}ms` }}
            >
              <div className="aspect-video overflow-hidden">
                <img 
                  src={feature.image} 
                  alt={feature.title}
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                />
              </div>
              <CardHeader>
                <div className="flex items-center gap-3 mb-2">
                  <div className={`p-2 rounded-lg bg-muted ${feature.color}`}>
                    <feature.icon className="h-6 w-6" />
                  </div>
                  <CardTitle className="text-2xl">{feature.title}</CardTitle>
                </div>
                <CardDescription className="text-base">{feature.description}</CardDescription>
              </CardHeader>
              <CardContent>
                <Button asChild variant="outline" className="w-full group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                  <Link to={feature.link}>
                    Access {feature.title} →
                  </Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </section>

        <section className="mb-12 md:mb-16">
          <h3 className="text-2xl md:text-3xl font-bold text-center mb-6 md:mb-8">Enterprise Capabilities</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 md:gap-4">
            {capabilities.map((cap, idx) => (
              <Card 
                key={cap.label}
                className="text-center hover:shadow-lg transition-shadow animate-in fade-in zoom-in-95"
                style={{ animationDelay: `${idx * 100}ms` }}
              >
                <CardContent className="pt-6 pb-4">
                  <cap.icon className="h-8 w-8 mx-auto mb-3 text-primary" />
                  <h4 className="font-semibold mb-1">{cap.label}</h4>
                  <p className="text-xs text-muted-foreground">{cap.desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        <section className="mb-12 md:mb-16">
          <h3 className="text-2xl md:text-3xl font-bold text-center mb-6 md:mb-8">Customer Experience</h3>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
            <Link to="/customer">
              <Card className="group hover:shadow-xl transition-all duration-300 overflow-hidden cursor-pointer h-full">
                <img
                  src="https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800&q=80"
                  alt="Customer App"
                  className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <ShoppingCart className="h-5 w-5" />
                    Customer Mobile App
                  </CardTitle>
                  <CardDescription>
                    Mobile-first ordering experience with cart management
                  </CardDescription>
                </CardHeader>
              </Card>
            </Link>

            <Link to="/menu-board">
              <Card className="group hover:shadow-xl transition-all duration-300 overflow-hidden cursor-pointer h-full">
                <img
                  src="https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800&q=80"
                  alt="Digital Menu Board"
                  className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BarChart3 className="h-5 w-5" />
                    Digital Menu Board
                  </CardTitle>
                  <CardDescription>
                    Large display menu for restaurants and stores
                  </CardDescription>
                </CardHeader>
              </Card>
            </Link>

            <Link to="/display">
              <Card className="group hover:shadow-xl transition-all duration-300 overflow-hidden cursor-pointer h-full">
                <img
                  src="https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=800&q=80"
                  alt="Order Display"
                  className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Bell className="h-5 w-5" />
                    Order Status Display
                  </CardTitle>
                  <CardDescription>
                    Real-time order tracking for customer pickup
                  </CardDescription>
                </CardHeader>
              </Card>
            </Link>
          </div>
        </section>

        <section className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 mb-12 md:mb-16">
          <Card className="bg-gradient-to-br from-primary/10 to-primary/5">
            <CardContent className="pt-6">
              <div className="text-3xl font-bold text-primary mb-1">100+</div>
              <div className="text-sm text-muted-foreground">Branch Support</div>
            </CardContent>
          </Card>
          <Card className="bg-gradient-to-br from-accent/10 to-accent/5">
            <CardContent className="pt-6">
              <div className="text-3xl font-bold text-accent mb-1">Real-time</div>
              <div className="text-sm text-muted-foreground">Sync & Updates</div>
            </CardContent>
          </Card>
          <Card className="bg-gradient-to-br from-success/10 to-success/5">
            <CardContent className="pt-6">
              <div className="text-3xl font-bold text-success mb-1">A to Z</div>
              <div className="text-sm text-muted-foreground">Complete Reports</div>
            </CardContent>
          </Card>
          <Card className="bg-gradient-to-br from-secondary/10 to-secondary/5">
            <CardContent className="pt-6">
              <div className="text-3xl font-bold text-secondary mb-1">Scalable</div>
              <div className="text-sm text-muted-foreground">Cloud-based</div>
            </CardContent>
          </Card>
        </section>

        <section className="text-center py-8 md:py-12 px-4 rounded-xl md:rounded-2xl bg-gradient-to-r from-primary via-accent to-primary">
          <h3 className="text-2xl md:text-3xl font-bold text-primary-foreground mb-3 md:mb-4">
            Ready to Transform Your Operations?
          </h3>
          <p className="text-sm md:text-base text-primary-foreground/90 mb-4 md:mb-6 max-w-2xl mx-auto">
            Start managing your restaurant chain with powerful tools for POS, inventory, reporting, and customer engagement
          </p>
          <div className="flex flex-col sm:flex-row gap-3 md:gap-4 justify-center">
            <Button asChild size="lg" variant="secondary" className="w-full sm:w-auto">
              <Link to="/auth">Get Started</Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="bg-background/10 border-primary-foreground/20 text-primary-foreground hover:bg-background/20 w-full sm:w-auto">
              <Link to="/manager">View Demo</Link>
            </Button>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}