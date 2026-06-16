import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { GameProvider } from "@/hooks/use-game";
import { ThemeProvider } from "@/hooks/use-theme";
import { AuthProvider } from "@/hooks/use-auth";
import { Layout } from "@/components/layout";
import { AsistenteIA } from "@/components/asistente-ia";

import Home from "@/pages/home";
import Game from "@/pages/game";
import Search from "@/pages/search";
import Stats from "@/pages/stats";
import Foro from "@/pages/foro";
import Login from "@/pages/login";
import Registro from "@/pages/registro";
import Proponer from "@/pages/proponer";
import Comunidad from "@/pages/comunidad";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/jugar" component={Game} />
      <Route path="/buscar" component={Search} />
      <Route path="/estadisticas" component={Stats} />
      <Route path="/foro" component={Foro} />
      <Route path="/login" component={Login} />
      <Route path="/registro" component={Registro} />
      <Route path="/proponer" component={Proponer} />
      <Route path="/comunidad" component={Comunidad} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider defaultTheme="system" storageKey="es-legal-theme">
        <TooltipProvider>
          <AuthProvider>
            <GameProvider>
              <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
                <Layout>
                  <Router />
                </Layout>
                <AsistenteIA />
              </WouterRouter>
            </GameProvider>
          </AuthProvider>
          <Toaster />
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
