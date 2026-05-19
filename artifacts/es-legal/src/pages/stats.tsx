import { useGetCasosStats } from "@workspace/api-client-react";
import { Card } from "@/components/ui/card";
import { BarChart3, Database, CheckCircle2, AlertTriangle, BookOpen } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";

export default function Stats() {
  const { data: stats, isLoading } = useGetCasosStats();

  if (isLoading || !stats) {
    return (
      <div className="flex-1 py-8 px-4 max-w-5xl w-full mx-auto space-y-8">
        <Skeleton className="h-12 w-64" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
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

  return (
    <div className="flex-1 py-8 px-4 max-w-5xl w-full mx-auto space-y-8">
      
      <div className="space-y-4">
        <h1 className="text-4xl font-display font-bold text-foreground flex items-center gap-3">
          <BarChart3 className="w-8 h-8 text-primary" />
          Estadísticas Globales
        </h1>
        <p className="text-muted-foreground text-lg">
          Distribución de los dilemas éticos del CIP por tipo de falta y área de especialidad.
        </p>
      </div>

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
          <BookOpen className="w-6 h-6 text-secondary" />
          Distribución por Categorías
        </h2>
        
        <Card className="p-6 md:p-8 border shadow-sm">
          <div className="space-y-8">
            {stats.porCategoria.map((cat) => {
              const percentage = Math.round((cat.cantidad / stats.total) * 100);
              return (
                <div key={cat.categoria} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-foreground uppercase tracking-wide text-sm">{cat.categoria}</span>
                    <span className="text-muted-foreground text-sm font-medium">{cat.cantidad} ({percentage}%)</span>
                  </div>
                  <Progress value={percentage} className="h-3 bg-muted" />
                </div>
              );
            })}
          </div>
        </Card>
      </div>

    </div>
  );
}