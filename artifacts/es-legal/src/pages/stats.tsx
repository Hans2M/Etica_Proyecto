import { useGetCasosStats } from "@workspace/api-client-react";
import { Card } from "@/components/ui/card";
import { BarChart3, Database, Target } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

const PIE_COLORS = [
  "#C8102E",
  "#D4AF37",
  "#1a3a6b",
  "#4CAF50",
  "#FF9800",
  "#9C27B0",
  "#00BCD4",
  "#FF5722",
];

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

  const hasAciertosData = stats.aciertosPorCategoria && stats.aciertosPorCategoria.length > 0;

  const pieData = hasAciertosData
    ? stats.aciertosPorCategoria.map((cat) => ({
        name: cat.categoria,
        value: cat.totalAciertos,
        porcentaje: cat.porcentaje,
        totalRespuestas: cat.totalRespuestas,
      }))
    : [];

  const renderCustomLabel = ({
    cx,
    cy,
    midAngle,
    innerRadius,
    outerRadius,
    percent,
  }: {
    cx: number;
    cy: number;
    midAngle: number;
    innerRadius: number;
    outerRadius: number;
    percent: number;
  }) => {
    if (percent < 0.05) return null;
    const RADIAN = Math.PI / 180;
    const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
    const x = cx + radius * Math.cos(-midAngle * RADIAN);
    const y = cy + radius * Math.sin(-midAngle * RADIAN);
    return (
      <text
        x={x}
        y={y}
        fill="white"
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={13}
        fontWeight="bold"
      >
        {`${(percent * 100).toFixed(0)}%`}
      </text>
    );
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
          <Target className="w-6 h-6 text-secondary" />
          ¿En qué categorías aciertan más los usuarios?
        </h2>

        <Card className="p-6 md:p-8 border shadow-sm">
          {!hasAciertosData ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <Target className="w-12 h-12 text-muted-foreground/30 mb-4" />
              <p className="text-lg font-bold text-foreground">Aún no hay datos</p>
              <p className="text-muted-foreground mt-1 max-w-sm">
                Este gráfico se llenará conforme los usuarios jueguen y respondan casos.
                ¡Empieza a jugar para ver tus estadísticas!
              </p>
            </div>
          ) : (
            <div className="w-full" style={{ height: 460 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="44%"
                    outerRadius={155}
                    dataKey="value"
                    labelLine={false}
                    label={renderCustomLabel}
                  >
                    {pieData.map((_, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={PIE_COLORS[index % PIE_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: number, _name: string, props: { payload?: { porcentaje?: number; totalRespuestas?: number } }) => {
                      const payload = props.payload;
                      const pct = payload?.porcentaje ?? 0;
                      const total = payload?.totalRespuestas ?? 0;
                      return [
                        `${value} aciertos de ${total} intentos (${pct}% correcto)`,
                        "Aciertos",
                      ];
                    }}
                    contentStyle={{
                      borderRadius: "12px",
                      border: "1px solid hsl(var(--border))",
                      fontSize: "13px",
                      fontWeight: "600",
                    }}
                  />
                  <Legend
                    iconType="circle"
                    iconSize={10}
                    formatter={(value) => (
                      <span style={{ fontSize: "13px", fontWeight: 600 }}>{value}</span>
                    )}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>

    </div>
  );
}
