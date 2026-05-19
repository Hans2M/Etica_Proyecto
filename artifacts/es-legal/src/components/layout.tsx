import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { ShieldCheck, Search, BarChart3, Home, Activity, MessageSquare, Sun, Moon } from "lucide-react";
import { cn } from "@/lib/utils";
import { useHealthCheck } from "@workspace/api-client-react";
import { useTheme } from "@/hooks/use-theme";
import { Button } from "@/components/ui/button";

export function Layout({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const { data: health } = useHealthCheck();
  const { theme, setTheme } = useTheme();

  const navItems = [
    { href: "/", label: "Inicio", icon: Home },
    { href: "/jugar", label: "Jugar", icon: ShieldCheck },
    { href: "/buscar", label: "Buscar", icon: Search },
    { href: "/estadisticas", label: "Estadísticas", icon: BarChart3 },
    { href: "/foro", label: "Foro", icon: MessageSquare },
  ];

  return (
    <div className="min-h-[100dvh] flex flex-col relative overflow-hidden">
      {/* Navbar */}
      <header className="sticky top-0 z-50 w-full border-b bg-background/80 backdrop-blur-md">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-display font-bold text-xl text-primary hover:opacity-80 transition-opacity">
            <ShieldCheck className="w-6 h-6" />
            <span>Ética CIP</span>
          </Link>

          <nav className="hidden md:flex items-center gap-6">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-2 text-sm font-medium transition-colors hover:text-primary",
                  location === item.href ? "text-primary" : "text-muted-foreground"
                )}
              >
                <item.icon className="w-4 h-4" />
                {item.label}
              </Link>
            ))}

            <Button
              variant="ghost"
              size="icon"
              onClick={() => setTheme(theme === "light" ? "dark" : "light")}
              className="ml-2 rounded-full"
              data-testid="btn-theme-toggle"
            >
              {theme === "light" ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
              <span className="sr-only">Toggle theme</span>
            </Button>
          </nav>

          <div className="md:hidden flex items-center">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setTheme(theme === "light" ? "dark" : "light")}
              className="rounded-full"
              data-testid="btn-theme-toggle-mobile"
            >
              {theme === "light" ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
              <span className="sr-only">Toggle theme</span>
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col">
        {children}
      </main>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden sticky bottom-0 z-50 border-t bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="grid grid-cols-5 h-16">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center gap-1 text-xs font-medium transition-colors hover:text-primary",
                location === item.href ? "text-primary" : "text-muted-foreground"
              )}
            >
              <item.icon className="w-5 h-5" />
              <span>{item.label}</span>
            </Link>
          ))}
        </div>
      </nav>

      {/* Footer */}
      <footer className="py-6 md:py-8 border-t bg-card mt-auto text-center px-4">
        <div className="flex flex-col items-center justify-center gap-4">
          <p className="text-sm text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            © 2025 – Ética CIP · Simulador de Ética Profesional para Ingenieros del Perú <br className="md:hidden" />
            <span className="hidden md:inline"> | </span>
            Basado en el Reglamento de Ética Profesional del Colegio de Ingenieros del Perú <br className="md:hidden" />
            <span className="hidden md:inline"> | </span>
            Desarrollado por TeamBross
          </p>

          {health?.status === "ok" && (
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground bg-muted/50 px-2 py-1 rounded-full border">
              <Activity className="w-3 h-3 text-success" />
              <span>Sistemas en línea</span>
            </div>
          )}
        </div>
      </footer>
    </div>
  );
}
