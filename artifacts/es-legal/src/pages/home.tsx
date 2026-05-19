import { Link } from "wouter";
import { useGame } from "@/hooks/use-game";
import { Button } from "@/components/ui/button";
import { ShieldCheck, Play, Award, ArrowRight, HardHat, BookOpen } from "lucide-react";
import { useGetCasosStats } from "@workspace/api-client-react";

export default function Home() {
  const { score, answeredIds } = useGame();
  const { data: stats } = useGetCasosStats();

  const hasSession = answeredIds.length > 0;
  const totalCases = stats?.total || 0;
  const progress = totalCases > 0 ? Math.round((answeredIds.length / totalCases) * 100) : 0;

  return (
    <div className="flex-1 flex items-center justify-center py-12 px-4">
      <div className="max-w-3xl w-full mx-auto flex flex-col items-center text-center space-y-8 animate-in fade-in slide-in-from-bottom-8 duration-700">

        <div className="relative">
          <div className="absolute -inset-4 bg-primary/10 rounded-full blur-3xl -z-10" />
          <div className="w-24 h-24 bg-primary text-primary-foreground rounded-2xl flex items-center justify-center shadow-xl rotate-3 mx-auto mb-6">
            <ShieldCheck className="w-12 h-12 -rotate-3" />
          </div>
        </div>

        <div className="space-y-4">
          <div className="inline-flex items-center gap-2 bg-secondary/20 text-secondary border border-secondary/30 px-4 py-1.5 rounded-full text-sm font-bold tracking-wider uppercase mb-2">
            <HardHat className="w-4 h-4" /> CIP – Colegio de Ingenieros del Perú
          </div>
          <h1 className="text-5xl md:text-7xl font-display font-bold text-foreground">
            ¿Falta <span className="text-destructive">ética</span> o <span className="text-success">no</span>?
          </h1>
          <p className="text-xl md:text-2xl text-muted-foreground max-w-2xl mx-auto font-medium">
            El simulador de ética profesional para ingenieros colegiados del Perú. Aprende el Reglamento de Ética del CIP mediante casos reales.
          </p>
        </div>

        <div className="grid gap-6 w-full max-w-md">
          {hasSession ? (
            <div className="bg-card border-2 border-border p-6 rounded-2xl shadow-sm space-y-6">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm font-bold uppercase tracking-wider text-muted-foreground">
                  <span>Tu progreso</span>
                  <span className="text-primary">{progress}%</span>
                </div>
                <div className="h-3 w-full bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary transition-all duration-1000"
                    style={{ width: `${progress}%` }}
                  />
                </div>
                <div className="flex justify-between text-sm font-medium mt-2">
                  <span>Casos: {answeredIds.length} / {totalCases}</span>
                  <span className="flex items-center gap-1 text-secondary font-bold">
                    <Award className="w-4 h-4" /> {score} pts
                  </span>
                </div>
              </div>

              <Link href="/jugar">
                <Button size="lg" className="w-full text-lg h-14 font-bold bg-primary hover:bg-primary/90 shadow-lg shadow-primary/20">
                  Continuar sesión <ArrowRight className="ml-2 w-5 h-5" />
                </Button>
              </Link>
            </div>
          ) : (
            <Link href="/jugar">
              <Button size="lg" className="w-full text-xl h-16 font-display font-bold uppercase tracking-wider bg-primary hover:bg-primary/90 shadow-xl shadow-primary/20 rounded-2xl animate-pulse animate-infinite animate-duration-[3000ms]">
                <Play className="mr-3 w-6 h-6 fill-current" /> Comenzar a jugar
              </Button>
            </Link>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left">
            <div className="bg-card p-4 rounded-xl border border-border/50">
              <h3 className="font-bold text-primary mb-1 font-display flex items-center gap-2">
                <HardHat className="w-4 h-4" /> Casos reales de ingeniería
              </h3>
              <p className="text-sm text-muted-foreground">Situaciones del ejercicio diario de la ingeniería en el Perú.</p>
            </div>
            <div className="bg-card p-4 rounded-xl border border-border/50">
              <h3 className="font-bold text-secondary mb-1 font-display flex items-center gap-2">
                <BookOpen className="w-4 h-4" /> Reglamento de Ética CIP
              </h3>
              <p className="text-sm text-muted-foreground">Aprende los artículos del reglamento con retroalimentación inmediata.</p>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
