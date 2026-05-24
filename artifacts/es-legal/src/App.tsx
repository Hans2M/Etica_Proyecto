import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { GameProvider } from "@/hooks/use-game";
import { ThemeProvider } from "@/hooks/use-theme";
import { Layout } from "@/components/layout";
import { AsistenteIA } from "@/components/asistente-ia";

import Home from "@/pages/home";
import Game from "@/pages/game";
import Search from "@/pages/search";
import Stats from "@/pages/stats";
import Foro from "@/pages/foro";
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
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider defaultTheme="system" storageKey="es-legal-theme">
        <TooltipProvider>
          <GameProvider>
            <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
              <Layout>
                <Router />
              </Layout>
              <AsistenteIA />
            </WouterRouter>
          </GameProvider>
          <Toaster />
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;