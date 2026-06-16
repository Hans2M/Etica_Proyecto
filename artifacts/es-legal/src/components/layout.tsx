import { ReactNode, useState } from "react";
import { Link, useLocation } from "wouter";
import {
  ShieldCheck, Search, BarChart3, Home, Activity, MessageSquare,
  Sun, Moon, Users, PlusCircle, LogIn, LogOut, User, ChevronDown
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useHealthCheck } from "@workspace/api-client-react";
import { useTheme } from "@/hooks/use-theme";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function Layout({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const { data: health } = useHealthCheck();
  const { theme, setTheme } = useTheme();
  const { user, logout } = useAuth();

  const navItems = [
    { href: "/", label: "Inicio", icon: Home },
    { href: "/jugar", label: "Jugar", icon: ShieldCheck },
    { href: "/buscar", label: "Buscar", icon: Search },
    { href: "/estadisticas", label: "Estadísticas", icon: BarChart3 },
    { href: "/foro", label: "Foro", icon: MessageSquare },
    { href: "/comunidad", label: "Comunidad", icon: Users },
  ];

  const mobileNavItems = [
    { href: "/", label: "Inicio", icon: Home },
    { href: "/jugar", label: "Jugar", icon: ShieldCheck },
    { href: "/buscar", label: "Buscar", icon: Search },
    { href: "/comunidad", label: "Comunidad", icon: Users },
    { href: "/estadisticas", label: "Stats", icon: BarChart3 },
  ];

  return (
    <div className="min-h-[100dvh] flex flex-col relative overflow-hidden">
      <header className="sticky top-0 z-50 w-full border-b bg-background/80 backdrop-blur-md">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-display font-bold text-xl text-primary hover:opacity-80 transition-opacity">
            <ShieldCheck className="w-6 h-6" />
            <span>Ética CIP</span>
          </Link>

          <nav className="hidden md:flex items-center gap-5">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-1.5 text-sm font-medium transition-colors hover:text-primary",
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
              className="ml-1 rounded-full"
            >
              {theme === "light" ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
            </Button>

            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm" className="gap-1.5 font-bold">
                    <User className="w-4 h-4" />
                    {user.username}
                    <ChevronDown className="w-3 h-3" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-44">
                  <DropdownMenuItem asChild>
                    <Link href="/proponer" className="flex items-center gap-2 cursor-pointer">
                      <PlusCircle className="w-4 h-4" /> Proponer caso
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => logout()}
                    className="text-destructive focus:text-destructive cursor-pointer"
                  >
                    <LogOut className="w-4 h-4 mr-2" /> Cerrar sesión
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <div className="flex items-center gap-2">
                <Button asChild variant="ghost" size="sm" className="font-bold">
                  <Link href="/login"><LogIn className="w-4 h-4 mr-1.5" />Entrar</Link>
                </Button>
                <Button asChild size="sm" className="font-bold">
                  <Link href="/registro">Registrarse</Link>
                </Button>
              </div>
            )}
          </nav>

          <div className="md:hidden flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setTheme(theme === "light" ? "dark" : "light")}
              className="rounded-full"
            >
              {theme === "light" ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
            </Button>
            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm" className="gap-1 font-bold">
                    <User className="w-4 h-4" />
                    <ChevronDown className="w-3 h-3" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-44">
                  <div className="px-2 py-1.5 text-sm font-bold text-foreground">{user.username}</div>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link href="/proponer" className="flex items-center gap-2 cursor-pointer">
                      <PlusCircle className="w-4 h-4" /> Proponer caso
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => logout()} className="text-destructive focus:text-destructive cursor-pointer">
                    <LogOut className="w-4 h-4 mr-2" /> Salir
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button asChild size="sm" className="font-bold">
                <Link href="/login">Entrar</Link>
              </Button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 flex flex-col">
        {children}
      </main>

      <nav className="md:hidden sticky bottom-0 z-50 border-t bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="grid grid-cols-5 h-16">
          {mobileNavItems.map((item) => (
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
