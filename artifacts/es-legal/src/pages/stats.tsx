import { useState, useEffect } from "react";
import { useLocation, Link } from "wouter";
import { useGetCasosStats } from "@workspace/api-client-react";
import { useGame } from "@/hooks/use-game";
import { useAuth } from "@/hooks/use-auth";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  BarChart3, Database, Target, User, Trophy, TrendingUp,
  Share2, FileText, RotateCcw, CheckCircle2, XCircle, Lock
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import {
  PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer,
  RadialBarChart, RadialBar, BarChart, Bar, XAxis, YAxis, CartesianGrid,
} from "recharts";
import { cn } from "@/lib/utils";

const PIE_COLORS = [
  "#C8102E", "#D4AF37", "#1a3a6b", "#4CAF50", "#FF9800", "#9C27B0", "#00BCD4", "#FF5722",
];

const CAT_COLORS: Record<string, string> = {
  "Ejercicio Profesional": "#C8102E",
  "Ética Profesional": "#D4AF37",
  "Responsabilidad Técnica": "#1a3a6b",
  "Confidencialidad": "#4CAF50",
  "Conflicto de Intereses": "#FF9800",
  "Integridad Técnica": "#9C27B0",
  "Responsabilidad Profesional": "#00BCD4",
};

export default function Stats() {
  const { data: stats, isLoading } = useGetCasosStats();
  const { score, answeredIds, historial, resetGame } = useGame();
  const { user } = useAuth();
  const [confirmReset, setConfirmReset] = useState(false);
  const [location] = useLocation();
  const defaultTab = new URLSearchParams(location.split("?")[1] ?? "").get("tab") ?? "global";
  const [activeTab, setActiveTab] = useState(defaultTab);

  useEffect(() => {
    const tab = new URLSearchParams(location.split("?")[1] ?? "").get("tab");
    if (tab) setActiveTab(tab);
  }, [location]);

  if (isLoading || !stats) {
    return (
      <div className="flex-1 py-8 px-4 max-w-5xl w-full mx-auto space-y-8">
        <Skeleton className="h-12 w-64" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Skeleton className="h-32" /><Skeleton className="h-32" /><Skeleton className="h-32" />
        </div>
        <Skeleton className="h-96" />
      </div>
    );
  }

  const getAnswerColor = (respuesta: string) => {
    switch (respuesta.toLowerCase()) {
      case "legal": return "bg-success text-success-foreground";
      case "ilegal": return "bg-destructive text-destructive-foreground";
      case "depende": return "bg-warning text-warning-foreground";
      default: return "bg-muted text-muted-foreground";
    }
  };

  const mapRespuesta = (r: string) => {
    if (r === "legal") return "No es falta ética";
    if (r === "ilegal") return "Sí es falta ética";
    return "Depende";
  };

  const hasAciertosData = stats.aciertosPorCategoria && stats.aciertosPorCategoria.length > 0;
  const pieData = hasAciertosData
    ? stats.aciertosPorCategoria.map((cat) => ({
        name: cat.categoria, value: cat.totalAciertos,
        porcentaje: cat.porcentaje, totalRespuestas: cat.totalRespuestas,
      }))
    : [];

  const renderCustomLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent }: {
    cx: number; cy: number; midAngle: number; innerRadius: number; outerRadius: number; percent: number;
  }) => {
    if (percent < 0.05) return null;
    const RADIAN = Math.PI / 180;
    const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
    const x = cx + radius * Math.cos(-midAngle * RADIAN);
    const y = cy + radius * Math.sin(-midAngle * RADIAN);
    return (
      <text x={x} y={y} fill="white" textAnchor="middle" dominantBaseline="central" fontSize={13} fontWeight="bold">
        {`${(percent * 100).toFixed(0)}%`}
      </text>
    );
  };

  const totalAnswered = answeredIds.length;
  const totalCases = stats.total;
  const totalCorrect = historial.filter((r) => r.correcto).length;
  const totalIncorrect = historial.filter((r) => !r.correcto).length;
  const accuracy = historial.length > 0 ? Math.round((totalCorrect / historial.length) * 100) : 0;
  const progressPct = totalCases > 0 ? Math.round((totalAnswered / totalCases) * 100) : 0;

  const porCategoriaIndividual = (() => {
    const map: Record<string, { correcto: number; total: number }> = {};
    for (const r of historial) {
      const cat = r.categoria ?? "Sin categoría";
      if (!map[cat]) map[cat] = { correcto: 0, total: 0 };
      map[cat].total++;
      if (r.correcto) map[cat].correcto++;
    }
    return Object.entries(map).map(([cat, v]) => ({
      categoria: cat,
      aciertos: v.correcto,
      errores: v.total - v.correcto,
      total: v.total,
      pct: Math.round((v.correcto / v.total) * 100),
      fill: CAT_COLORS[cat] ?? "#C8102E",
    }));
  })();

  const generarReporte = () => {
    const contenido = `
REPORTE DE RENDIMIENTO – ÉTICA CIP
Fecha: ${new Date().toLocaleDateString("es-PE", { year: "numeric", month: "long", day: "numeric" })}
${"=".repeat(50)}

RESUMEN GENERAL
---------------
Puntaje total:         ${score} pts
Casos respondidos:     ${totalAnswered} / ${totalCases}
Respuestas correctas:  ${totalCorrect}
Respuestas incorrectas: ${totalIncorrect}
Precisión global:      ${accuracy}%
Avance:               ${progressPct}%

RENDIMIENTO POR CATEGORÍA
--------------------------
${porCategoriaIndividual.length === 0
  ? "Sin datos de categorías aún."
  : porCategoriaIndividual
      .sort((a, b) => b.pct - a.pct)
      .map((c) => `${c.categoria.padEnd(32)} ${c.aciertos}/${c.total} (${c.pct}%)`)
      .join("\n")
}

${"=".repeat(50)}
Generado por Ética CIP – Simulador de Ética Profesional
Colegio de Ingenieros del Perú
    `.trim();

    const blob = new Blob([contenido], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `reporte-etica-cip-${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const compartirProgreso = (via: "facebook" | "whatsapp" | "instagram") => {
    const texto = `🎓 Mi progreso en Ética CIP 🇵🇪\n✅ ${totalCorrect} correctas | ❌ ${totalIncorrect} incorrectas\n📊 Precisión: ${accuracy}% | 🏆 Puntaje: ${score} pts\n\nSimulador de Ética Profesional CIP: ${window.location.origin}`;
    if (via === "facebook") {
      window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(window.location.href)}&quote=${encodeURIComponent(texto)}`, "_blank", "width=600,height=400");
    } else if (via === "whatsapp") {
      window.open(`https://wa.me/?text=${encodeURIComponent(texto)}`, "_blank");
    } else {
      navigator.clipboard.writeText(texto);
      alert("¡Texto copiado! Pégalo en tu historia de Instagram.");
    }
  };

  return (
    <div className="flex-1 py-8 px-4 max-w-5xl w-full mx-auto space-y-8">

      <div className="space-y-4">
        <h1 className="text-4xl font-display font-bold text-foreground flex items-center gap-3">
          <BarChart3 className="w-8 h-8 text-primary" />
          Estadísticas
        </h1>
      </div>

      <Tabs value={user ? activeTab : "global"} onValueChange={user ? setActiveTab : undefined} className="w-full">
        <TabsList className="grid w-full grid-cols-2 h-12 mb-6">
          <TabsTrigger value="global" className="gap-2 font-bold">
            <BarChart3 className="w-4 h-4" /> Global
          </TabsTrigger>
          <TabsTrigger value="progreso" className="gap-2 font-bold" disabled={!user}>
            {user ? <User className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
            Mi Progreso
          </TabsTrigger>
        </TabsList>

        {/* === TAB GLOBAL === */}
        <TabsContent value="global" className="space-y-8">
          <p className="text-muted-foreground text-lg -mt-4">
            Distribución de los dilemas éticos del CIP y rendimiento de todos los usuarios.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="p-6 bg-primary text-primary-foreground border-none shadow-lg">
              <Database className="w-8 h-8 opacity-80 mb-4" />
              <p className="text-sm font-bold uppercase tracking-widest opacity-90">Total de Casos</p>
              <p className="text-5xl font-display font-black mt-2">{stats.total}</p>
            </Card>
            {stats.porRespuesta.map((resp) => (
              <Card key={resp.respuesta} className="p-6 border shadow-sm flex flex-col justify-between">
                <div className="flex items-center gap-2 mb-4">
                  <div className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${getAnswerColor(resp.respuesta)}`}>
                    {mapRespuesta(resp.respuesta)}
                  </div>
                </div>
                <div>
                  <p className="text-4xl font-display font-bold">{resp.cantidad}</p>
                  <p className="text-sm text-muted-foreground mt-1">casos de este tipo</p>
                </div>
              </Card>
            ))}
          </div>

          <div className="mt-12 space-y-6">
            <h2 className="text-2xl font-display font-bold flex items-center gap-2">
              <Target className="w-6 h-6 text-secondary" />
              ¿En qué categorías aciertan más los usuarios?
            </h2>
            <Card className="p-6 md:p-8 border shadow-sm">
              {!hasAciertosData ? (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <Target className="w-12 h-12 text-muted-foreground/30 mb-4" />
                  <p className="text-lg font-bold text-foreground">Aún no hay datos</p>
                  <p className="text-muted-foreground mt-1 max-w-sm">
                    Este gráfico se llenará conforme los usuarios jueguen. ¡Empieza a jugar!
                  </p>
                </div>
              ) : (
                <div className="w-full" style={{ height: 460 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={pieData} cx="50%" cy="44%" outerRadius={155} dataKey="value" labelLine={false} label={renderCustomLabel}>
                        {pieData.map((_, index) => (
                          <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value: number, _name: string, props: { payload?: { porcentaje?: number; totalRespuestas?: number } }) => {
                          const pct = props.payload?.porcentaje ?? 0;
                          const total = props.payload?.totalRespuestas ?? 0;
                          return [`${value} aciertos de ${total} intentos (${pct}% correcto)`, "Aciertos"];
                        }}
                        contentStyle={{ borderRadius: "12px", border: "1px solid hsl(var(--border))", fontSize: "13px", fontWeight: "600" }}
                      />
                      <Legend iconType="circle" iconSize={10} formatter={(value) => <span style={{ fontSize: "13px", fontWeight: 600 }}>{value}</span>} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>
          </div>
          {/* CTA para no autenticados */}
          {!user && (
            <Card className="p-6 border-2 border-primary/20 bg-primary/5 flex flex-col md:flex-row items-center gap-5 shadow-sm">
              <div className="w-14 h-14 bg-primary/10 rounded-2xl flex items-center justify-center shrink-0">
                <Lock className="w-7 h-7 text-primary" />
              </div>
              <div className="flex-1 text-center md:text-left space-y-1">
                <p className="font-display font-bold text-lg">Registrate para ver tu progreso personal</p>
                <p className="text-muted-foreground text-sm">
                  Crea una cuenta gratuita para rastrear tus aciertos, precisión por categoría, puntaje acumulado y más.
                </p>
              </div>
              <div className="flex gap-3 shrink-0">
                <Button asChild size="sm" className="font-bold">
                  <Link href="/registro">Crear cuenta</Link>
                </Button>
                <Button asChild size="sm" variant="outline" className="font-bold">
                  <Link href="/login">Iniciar sesión</Link>
                </Button>
              </div>
            </Card>
          )}
        </TabsContent>

        {/* === TAB MI PROGRESO === */}
        <TabsContent value="progreso" className="space-y-8">
          <p className="text-muted-foreground text-lg -mt-4">
            Tu rendimiento individual guardado en este dispositivo.
          </p>

          {/* KPIs */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card className="p-5 bg-primary text-primary-foreground border-none shadow-lg text-center">
              <Trophy className="w-6 h-6 mx-auto mb-2 opacity-80" />
              <p className="text-3xl font-display font-black">{score}</p>
              <p className="text-xs font-bold uppercase tracking-wider opacity-80 mt-1">Puntaje</p>
            </Card>
            <Card className="p-5 border shadow-sm text-center">
              <TrendingUp className="w-6 h-6 mx-auto mb-2 text-primary" />
              <p className="text-3xl font-display font-black">{accuracy}%</p>
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground mt-1">Precisión</p>
            </Card>
            <Card className="p-5 border shadow-sm text-center">
              <CheckCircle2 className="w-6 h-6 mx-auto mb-2 text-success" />
              <p className="text-3xl font-display font-black text-success">{totalCorrect}</p>
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground mt-1">Correctas</p>
            </Card>
            <Card className="p-5 border shadow-sm text-center">
              <XCircle className="w-6 h-6 mx-auto mb-2 text-destructive" />
              <p className="text-3xl font-display font-black text-destructive">{totalIncorrect}</p>
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground mt-1">Incorrectas</p>
            </Card>
          </div>

          {/* Avance general */}
          <Card className="p-6 border shadow-sm space-y-3">
            <div className="flex justify-between items-center">
              <h3 className="font-display font-bold text-lg">Avance general</h3>
              <span className="text-sm font-bold text-primary">{totalAnswered} / {totalCases} casos</span>
            </div>
            <div className="h-4 w-full bg-muted rounded-full overflow-hidden">
              <div
                className="h-full bg-primary rounded-full transition-all duration-700"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <p className="text-sm text-muted-foreground">{progressPct}% completado</p>
          </Card>

          {/* Gráfico por categoría */}
          {porCategoriaIndividual.length > 0 ? (
            <Card className="p-6 border shadow-sm space-y-4">
              <h3 className="font-display font-bold text-lg flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-primary" />
                Tu rendimiento por categoría
              </h3>
              <div style={{ height: 320 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={porCategoriaIndividual} margin={{ top: 5, right: 10, left: -10, bottom: 60 }}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis
                      dataKey="categoria"
                      tick={{ fontSize: 11, fontWeight: 600 }}
                      angle={-30}
                      textAnchor="end"
                      interval={0}
                    />
                    <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
                    <Tooltip
                      formatter={(val: number, name: string) => [val, name === "aciertos" ? "Correctas" : "Incorrectas"]}
                      contentStyle={{ borderRadius: "12px", border: "1px solid hsl(var(--border))", fontSize: "13px" }}
                    />
                    <Bar dataKey="aciertos" name="aciertos" fill="#22c55e" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="errores" name="errores" fill="#ef4444" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="grid gap-2 mt-2">
                {porCategoriaIndividual.sort((a, b) => b.pct - a.pct).map((cat) => (
                  <div key={cat.categoria} className="flex items-center gap-3">
                    <div className="w-3 h-3 rounded-full shrink-0" style={{ background: cat.fill }} />
                    <span className="text-sm flex-1 font-medium truncate">{cat.categoria}</span>
                    <div className="flex items-center gap-1 text-sm font-bold">
                      <span className="text-success">{cat.aciertos}✓</span>
                      <span className="text-muted-foreground">/</span>
                      <span>{cat.total}</span>
                    </div>
                    <div className="w-14 h-2 bg-muted rounded-full overflow-hidden">
                      <div className="h-full bg-primary rounded-full" style={{ width: `${cat.pct}%` }} />
                    </div>
                    <span className="text-xs font-bold w-10 text-right">{cat.pct}%</span>
                  </div>
                ))}
              </div>
            </Card>
          ) : (
            <Card className="p-10 border shadow-sm text-center">
              <TrendingUp className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
              <p className="text-lg font-bold">Sin datos aún</p>
              <p className="text-muted-foreground mt-1">Juega algunos casos para ver tu progreso por categoría.</p>
            </Card>
          )}

          {/* Acciones: compartir y reporte */}
          <Card className="p-6 border shadow-sm space-y-5">
            <h3 className="font-display font-bold text-lg flex items-center gap-2">
              <Share2 className="w-5 h-5 text-primary" /> Compartir mi progreso
            </h3>
            <div className="flex flex-wrap gap-3">
              <button
                onClick={() => compartirProgreso("facebook")}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold text-white transition-all hover:opacity-90 hover:scale-105 active:scale-95"
                style={{ background: "#1877F2" }}
              >
                <svg viewBox="0 0 24 24" className="w-4 h-4 fill-white" aria-hidden="true">
                  <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                </svg>
                Compartir en Facebook
              </button>
              <button
                onClick={() => compartirProgreso("whatsapp")}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold text-white transition-all hover:opacity-90 hover:scale-105 active:scale-95"
                style={{ background: "#25D366" }}
              >
                <svg viewBox="0 0 24 24" className="w-4 h-4 fill-white" aria-hidden="true">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
                </svg>
                Compartir en WhatsApp
              </button>
              <button
                onClick={() => compartirProgreso("instagram")}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold text-white transition-all hover:opacity-90 hover:scale-105 active:scale-95"
                style={{ background: "linear-gradient(135deg, #833ab4, #fd1d1d, #fcb045)" }}
              >
                <svg viewBox="0 0 24 24" className="w-4 h-4 fill-white" aria-hidden="true">
                  <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/>
                </svg>
                Copiar para Instagram
              </button>
            </div>
          </Card>

          {/* Generar reporte */}
          <Card className="p-6 border shadow-sm space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="font-display font-bold text-lg flex items-center gap-2">
                  <FileText className="w-5 h-5 text-primary" /> Reporte de Rendimiento
                </h3>
                <p className="text-sm text-muted-foreground mt-1">
                  Descarga un archivo con el detalle completo de tu desempeño.
                </p>
              </div>
              <Button onClick={generarReporte} className="shrink-0" disabled={historial.length === 0}>
                <FileText className="w-4 h-4 mr-2" /> Descargar
              </Button>
            </div>
          </Card>

          {/* Reiniciar */}
          <Card className="p-6 border border-destructive/20 shadow-sm">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="font-display font-bold text-base text-destructive">Reiniciar progreso</h3>
                <p className="text-sm text-muted-foreground mt-0.5">Borra puntaje y respuestas guardadas en este dispositivo.</p>
              </div>
              {confirmReset ? (
                <div className="flex gap-2 shrink-0">
                  <Button size="sm" variant="destructive" onClick={() => { resetGame(); setConfirmReset(false); }}>
                    Sí, borrar
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setConfirmReset(false)}>
                    Cancelar
                  </Button>
                </div>
              ) : (
                <Button size="sm" variant="outline" className="shrink-0 border-destructive/30 text-destructive hover:bg-destructive/10" onClick={() => setConfirmReset(true)}>
                  <RotateCcw className="w-4 h-4 mr-1" /> Reiniciar
                </Button>
              )}
            </div>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
