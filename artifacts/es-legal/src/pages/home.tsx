import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { useGame } from "@/hooks/use-game";
import { Button } from "@/components/ui/button";
import { useGetCasosStats } from "@workspace/api-client-react";
import {
  ShieldCheck, Play, Award, ArrowRight, HardHat, BookOpen,
  Scale, Users, ChevronRight, CheckCircle2, AlertTriangle, HelpCircle
} from "lucide-react";

export default function Home() {
  const { user } = useAuth();
  const { score, answeredIds } = useGame();
  const [, navigate] = useLocation();
  const { data: stats } = useGetCasosStats();

  const totalCases = stats?.total ?? 0;
  const progress = totalCases > 0 ? Math.round((answeredIds.length / totalCases) * 100) : 0;

  // ── Logged-in: show dashboard / play CTA ──────────────────────────────────
  if (user) {
    return (
      <div className="flex-1 flex items-center justify-center py-12 px-4">
        <div className="max-w-3xl w-full mx-auto flex flex-col items-center text-center space-y-8 animate-in fade-in slide-in-from-bottom-6 duration-500">
          <div className="relative">
            <div className="absolute -inset-6 bg-primary/10 rounded-full blur-3xl -z-10" />
            <div className="w-24 h-24 bg-primary text-primary-foreground rounded-2xl flex items-center justify-center shadow-xl rotate-3 mx-auto">
              <ShieldCheck className="w-12 h-12 -rotate-3" />
            </div>
          </div>

          <div className="space-y-3">
            <p className="text-muted-foreground font-bold uppercase tracking-widest text-sm">
              Bienvenido de vuelta, {user.username} 👋
            </p>
            <h1 className="text-5xl md:text-6xl font-display font-bold">
              ¿Falta <span className="text-destructive">ética</span> o <span className="text-success">no</span>?
            </h1>
            <p className="text-xl text-muted-foreground max-w-xl mx-auto">
              Simulador de Ética Profesional del CIP — sigue entrenando tu criterio ético.
            </p>
          </div>

          {answeredIds.length > 0 && (
            <div className="bg-card border-2 border-border p-5 rounded-2xl shadow-sm w-full max-w-md space-y-4">
              <div className="flex items-center justify-between text-sm font-bold uppercase tracking-wider text-muted-foreground">
                <span>Tu progreso</span>
                <span className="text-primary">{progress}%</span>
              </div>
              <div className="h-3 w-full bg-muted rounded-full overflow-hidden">
                <div className="h-full bg-primary transition-all duration-1000" style={{ width: `${progress}%` }} />
              </div>
              <div className="flex justify-between text-sm font-medium">
                <span>Casos: {answeredIds.length} / {totalCases}</span>
                <span className="flex items-center gap-1 text-secondary font-bold">
                  <Award className="w-4 h-4" /> {score} pts
                </span>
              </div>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3 w-full max-w-md">
            <Button
              size="lg"
              className="flex-1 text-lg h-14 font-bold shadow-lg shadow-primary/20"
              onClick={() => navigate("/jugar")}
            >
              <Play className="mr-2 w-5 h-5 fill-current" />
              {answeredIds.length > 0 ? "Continuar jugando" : "Empezar a jugar"}
              <ArrowRight className="ml-2 w-5 h-5" />
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // ── Not logged-in: landing / onboarding ───────────────────────────────────
  return (
    <div className="flex-1 flex flex-col">

      {/* Hero */}
      <section className="flex-1 flex items-center justify-center py-16 px-4 relative overflow-hidden">
        <div className="absolute inset-0 -z-10">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/5 rounded-full blur-3xl" />
          <div className="absolute bottom-1/4 right-1/4 w-64 h-64 bg-secondary/5 rounded-full blur-2xl" />
        </div>

        <div className="max-w-3xl w-full mx-auto flex flex-col items-center text-center space-y-8 animate-in fade-in slide-in-from-bottom-8 duration-700">
          <div className="relative">
            <div className="absolute -inset-6 bg-primary/10 rounded-full blur-3xl -z-10" />
            <div className="w-24 h-24 bg-primary text-primary-foreground rounded-2xl flex items-center justify-center shadow-xl rotate-3 mx-auto">
              <ShieldCheck className="w-12 h-12 -rotate-3" />
            </div>
          </div>

          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 bg-secondary/10 text-secondary border border-secondary/20 px-4 py-1.5 rounded-full text-sm font-bold tracking-wider uppercase">
              <HardHat className="w-4 h-4" /> CIP – Colegio de Ingenieros del Perú
            </div>
            <h1 className="text-5xl md:text-7xl font-display font-bold">
              ¿Falta <span className="text-destructive">ética</span> o <span className="text-success">no</span>?
            </h1>
            <p className="text-xl md:text-2xl text-muted-foreground max-w-2xl mx-auto font-medium leading-relaxed">
              El simulador interactivo de Ética Profesional para ingenieros colegiados del Perú.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 w-full max-w-sm">
            <Button asChild size="lg" className="flex-1 h-14 text-base font-bold shadow-lg shadow-primary/20">
              <Link href="/registro">
                Crear cuenta gratis <ChevronRight className="w-4 h-4 ml-1" />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg" className="flex-1 h-14 text-base font-bold">
              <Link href="/login">Iniciar sesión</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* ¿Qué es el Reglamento de Ética CIP? */}
      <section className="bg-card border-t border-b px-4 py-14">
        <div className="max-w-5xl mx-auto space-y-10">
          <div className="text-center space-y-3">
            <div className="inline-flex items-center gap-2 text-secondary font-bold text-sm uppercase tracking-widest">
              <Scale className="w-4 h-4" /> Marco legal
            </div>
            <h2 className="text-3xl md:text-4xl font-display font-bold">
              El Reglamento de Ética Profesional del CIP
            </h2>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto leading-relaxed">
              Todo ingeniero colegiado del Perú está sujeto a este reglamento. Conocerlo no es opcional — es una obligación profesional.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                icon: ShieldCheck,
                title: "Integridad profesional",
                desc: "El CIP exige que cada ingeniero actúe con honestidad, transparencia y responsabilidad en todos sus proyectos y relaciones profesionales.",
                color: "text-primary",
                bg: "bg-primary/10",
              },
              {
                icon: Scale,
                title: "Sanciones reales",
                desc: "Las faltas éticas pueden conllevar amonestación, suspensión temporal o inhabilitación permanente del ejercicio profesional ante el CIP.",
                color: "text-secondary",
                bg: "bg-secondary/10",
              },
              {
                icon: Users,
                title: "Responsabilidad social",
                desc: "El ingeniero vela por la seguridad, el bienestar y los derechos de la sociedad y del medio ambiente, no solo por los intereses del cliente.",
                color: "text-success",
                bg: "bg-success/10",
              },
            ].map((item) => (
              <div key={item.title} className="bg-background rounded-2xl border p-6 space-y-4 shadow-sm">
                <div className={`w-12 h-12 ${item.bg} rounded-xl flex items-center justify-center`}>
                  <item.icon className={`w-6 h-6 ${item.color}`} />
                </div>
                <h3 className="font-display font-bold text-lg">{item.title}</h3>
                <p className="text-muted-foreground text-sm leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ¿Cómo funciona el simulador? */}
      <section className="px-4 py-14">
        <div className="max-w-5xl mx-auto space-y-10">
          <div className="text-center space-y-3">
            <div className="inline-flex items-center gap-2 text-primary font-bold text-sm uppercase tracking-widest">
              <Play className="w-4 h-4" /> Cómo funciona
            </div>
            <h2 className="text-3xl md:text-4xl font-display font-bold">
              Aprende tomando decisiones reales
            </h2>
            <p className="text-muted-foreground text-lg max-w-xl mx-auto">
              Casos basados en situaciones reales del ejercicio de la ingeniería en el Perú.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                step: "01",
                icon: BookOpen,
                title: "Lee el caso",
                desc: "Se te presenta una situación real del ejercicio profesional: una decisión que enfrenta un ingeniero.",
              },
              {
                step: "02",
                icon: HelpCircle,
                title: "Decide",
                desc: 'Elige entre "Sí es falta ética", "No es falta" o "Depende del contexto".',
              },
              {
                step: "03",
                icon: CheckCircle2,
                title: "Aprende el artículo",
                desc: "Recibe retroalimentación inmediata: el artículo del Reglamento CIP, la sanción aplicable y las consecuencias reales.",
              },
            ].map((item) => (
              <div key={item.step} className="flex flex-col gap-4">
                <div className="flex items-center gap-4">
                  <span className="text-5xl font-display font-black text-primary/20">{item.step}</span>
                  <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center">
                    <item.icon className="w-5 h-5 text-primary" />
                  </div>
                </div>
                <div>
                  <h3 className="font-display font-bold text-lg mb-1">{item.title}</h3>
                  <p className="text-muted-foreground text-sm leading-relaxed">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Tipos de casos */}
      <section className="bg-card border-t border-b px-4 py-14">
        <div className="max-w-5xl mx-auto space-y-10">
          <div className="text-center space-y-3">
            <h2 className="text-3xl font-display font-bold">Tres tipos de respuesta</h2>
            <p className="text-muted-foreground">No todo es blanco o negro — la ética profesional tiene matices.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-5">
            {[
              {
                icon: AlertTriangle,
                label: "Sí es falta ética",
                color: "text-destructive",
                bg: "bg-destructive/10",
                border: "border-destructive/30",
                desc: "La acción viola el Reglamento de Ética CIP y puede resultar en sanción disciplinaria.",
              },
              {
                icon: CheckCircle2,
                label: "No es falta ética",
                color: "text-success",
                bg: "bg-success/10",
                border: "border-success/30",
                desc: "La acción es éticamente correcta según el Reglamento y las normas del ejercicio profesional.",
              },
              {
                icon: HelpCircle,
                label: "Depende del contexto",
                color: "text-secondary",
                bg: "bg-secondary/10",
                border: "border-secondary/30",
                desc: "La ética de la situación depende de factores adicionales: consentimiento, comunicación, circunstancias.",
              },
            ].map((item) => (
              <div key={item.label} className={`rounded-2xl border-2 ${item.border} p-6 space-y-3`}>
                <div className={`w-12 h-12 ${item.bg} rounded-xl flex items-center justify-center`}>
                  <item.icon className={`w-6 h-6 ${item.color}`} />
                </div>
                <p className={`font-display font-bold text-lg ${item.color}`}>{item.label}</p>
                <p className="text-muted-foreground text-sm leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA final */}
      <section className="px-4 py-16 text-center">
        <div className="max-w-xl mx-auto space-y-6">
          <h2 className="text-4xl font-display font-bold">
            ¿Estás listo para poner a prueba tu criterio ético?
          </h2>
          <p className="text-muted-foreground text-lg">
            Crea tu cuenta gratis y comienza a entrenar con casos reales del Reglamento de Ética Profesional del CIP.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button asChild size="lg" className="h-14 px-8 text-base font-bold shadow-xl shadow-primary/20">
              <Link href="/registro">
                <Play className="w-5 h-5 mr-2 fill-current" /> Crear cuenta y jugar
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg" className="h-14 px-8 text-base font-bold">
              <Link href="/login">Ya tengo cuenta</Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
