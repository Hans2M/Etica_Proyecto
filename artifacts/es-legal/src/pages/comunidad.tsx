import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Users, PlusCircle, Clock, CheckCircle2, XCircle, ChevronDown, ChevronUp } from "lucide-react";
import { Link } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { Skeleton } from "@/components/ui/skeleton";

interface Propuesta {
  id: number;
  titulo: string;
  descripcion: string;
  categoria: string;
  respuestaCorrecta: string;
  explicacion: string;
  baseLegal: string;
  consecuencia: string | null;
  estado: string;
  createdAt: string;
  autorUsername: string | null;
}

function mapRespuesta(r: string) {
  if (r === "legal") return "No es falta ética";
  if (r === "ilegal") return "Sí es falta ética";
  return "Depende del contexto";
}

function EstadoBadge({ estado }: { estado: string }) {
  if (estado === "aprobado") return <Badge className="bg-success text-success-foreground"><CheckCircle2 className="w-3 h-3 mr-1" /> Aprobado</Badge>;
  if (estado === "rechazado") return <Badge variant="destructive"><XCircle className="w-3 h-3 mr-1" /> Rechazado</Badge>;
  return <Badge variant="secondary"><Clock className="w-3 h-3 mr-1" /> En revisión</Badge>;
}

function PropuestaCard({ p }: { p: Propuesta }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <Card className="p-5 border shadow-sm space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1 flex-1">
          <h3 className="font-display font-bold text-base leading-tight">{p.titulo}</h3>
          <div className="flex flex-wrap gap-2 items-center">
            <Badge variant="outline" className="text-xs">{p.categoria}</Badge>
            <EstadoBadge estado={p.estado} />
            {p.autorUsername && (
              <span className="text-xs text-muted-foreground">por <strong>{p.autorUsername}</strong></span>
            )}
          </div>
        </div>
      </div>

      <p className="text-sm text-muted-foreground leading-relaxed line-clamp-3">{p.descripcion}</p>

      <button
        onClick={() => setExpanded((v) => !v)}
        className="flex items-center gap-1 text-xs font-medium text-primary hover:underline"
      >
        {expanded ? <><ChevronUp className="w-3 h-3" /> Ocultar detalle</> : <><ChevronDown className="w-3 h-3" /> Ver respuesta y explicación</>}
      </button>

      {expanded && (
        <div className="space-y-3 border-t pt-3 animate-in slide-in-from-top-2 duration-200">
          <div className="bg-muted/50 rounded-lg p-3 space-y-1">
            <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Respuesta correcta</p>
            <p className="text-sm font-bold">{mapRespuesta(p.respuestaCorrecta)}</p>
          </div>
          <div className="bg-muted/50 rounded-lg p-3 space-y-1">
            <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Explicación</p>
            <p className="text-sm leading-relaxed">{p.explicacion}</p>
          </div>
          <div className="bg-muted/50 rounded-lg p-3 space-y-1">
            <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Base legal</p>
            <p className="text-sm leading-relaxed">{p.baseLegal}</p>
          </div>
          {p.consecuencia && (
            <div className="bg-muted/50 rounded-lg p-3 space-y-1">
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Consecuencias</p>
              <p className="text-sm leading-relaxed">{p.consecuencia}</p>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}

export default function Comunidad() {
  const { user } = useAuth();

  const { data: propuestas, isLoading } = useQuery<Propuesta[]>({
    queryKey: ["propuestas"],
    queryFn: async () => {
      const res = await fetch("/api/propuestas", { credentials: "include" });
      if (!res.ok) throw new Error("Error cargando propuestas");
      return res.json();
    },
    staleTime: 60_000,
  });

  return (
    <div className="flex-1 py-8 px-4 max-w-5xl w-full mx-auto space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-2">
          <h1 className="text-4xl font-display font-bold flex items-center gap-3">
            <Users className="w-8 h-8 text-primary" />
            Casos de la Comunidad
          </h1>
          <p className="text-muted-foreground text-lg">
            Dilemas éticos propuestos por ingenieros y estudiantes de todo el Perú.
          </p>
        </div>
        <Button asChild size="lg" className="shrink-0">
          <Link href="/proponer">
            <PlusCircle className="w-4 h-4 mr-2" />
            {user ? "Proponer caso" : "Iniciar sesión para proponer"}
          </Link>
        </Button>
      </div>

      {!user && (
        <Card className="p-5 border-dashed border-2 border-primary/30 bg-primary/5 text-center space-y-2">
          <p className="font-bold text-primary">¿Tienes un caso ético que compartir?</p>
          <p className="text-sm text-muted-foreground">
            <Link href="/registro" className="text-primary font-bold hover:underline">Crea tu cuenta</Link>
            {" "}o{" "}
            <Link href="/login" className="text-primary font-bold hover:underline">inicia sesión</Link>
            {" "}para proponer casos y contribuir a la comunidad.
          </p>
        </Card>
      )}

      {isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-32 w-full" />)}
        </div>
      ) : !propuestas || propuestas.length === 0 ? (
        <Card className="p-12 text-center space-y-4">
          <Users className="w-16 h-16 text-muted-foreground/30 mx-auto" />
          <div>
            <p className="text-xl font-bold">Sé el primero en proponer un caso</p>
            <p className="text-muted-foreground mt-1">Aún no hay propuestas de la comunidad.</p>
          </div>
          <Button asChild><Link href={user ? "/proponer" : "/login"}>Proponer un caso</Link></Button>
        </Card>
      ) : (
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground font-medium">{propuestas.length} propuesta{propuestas.length !== 1 ? "s" : ""}</p>
          {propuestas.map((p) => <PropuestaCard key={p.id} p={p} />)}
        </div>
      )}
    </div>
  );
}
