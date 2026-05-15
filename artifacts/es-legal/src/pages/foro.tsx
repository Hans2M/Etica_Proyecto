import { useState } from "react";
import { useGetCasosPolemicos, useListCasos } from "@workspace/api-client-react";
import { CasoForo } from "@/components/caso-foro";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MessageSquare, Flame, ThumbsUp, ThumbsDown, ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "@/lib/utils";

export default function Foro() {
  const { data: casosPolemicos, isLoading: isLoadingPolemicos } = useGetCasosPolemicos();
  const { data: todosCasos, isLoading: isLoadingTodos } = useListCasos();
  const [selectedCasoId, setSelectedCasoId] = useState<string>("");
  const [expandedPolemico, setExpandedPolemico] = useState<number | null>(null);

  const toggleExpand = (id: number) => {
    setExpandedPolemico(prev => prev === id ? null : id);
  };

  return (
    <div className="flex-1 w-full max-w-4xl mx-auto p-4 py-8 space-y-10 animate-in fade-in duration-500">
      <div className="space-y-2 text-center md:text-left">
        <h1 className="text-4xl md:text-5xl font-display font-black tracking-tight text-primary flex items-center justify-center md:justify-start gap-3">
          <MessageSquare className="h-10 w-10" /> Foro Legal
        </h1>
        <p className="text-lg text-muted-foreground">Debate y comparte tu opinión sobre los casos</p>
      </div>

      <section className="space-y-6">
        <div className="flex items-center gap-2 border-b pb-2">
          <Flame className="h-6 w-6 text-warning" />
          <h2 className="text-2xl font-display font-bold">Casos Polémicos</h2>
        </div>

        {isLoadingPolemicos ? (
          <div className="space-y-4">
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
        ) : casosPolemicos && casosPolemicos.length > 0 ? (
          <div className="grid gap-4">
            {casosPolemicos.map(caso => {
              const isExpanded = expandedPolemico === caso.id;
              const totalVotos = caso.acuerdo + caso.desacuerdo;
              const acuerdoPct = totalVotos > 0 ? (caso.acuerdo / totalVotos) * 100 : 50;
              const desacuerdoPct = totalVotos > 0 ? (caso.desacuerdo / totalVotos) * 100 : 50;

              return (
                <Card key={caso.id} className="overflow-hidden border-border transition-all hover:border-primary/50">
                  <div 
                    className="p-5 cursor-pointer flex flex-col md:flex-row gap-4 justify-between items-start md:items-center"
                    onClick={() => toggleExpand(caso.id)}
                    data-testid={`polemico-header-${caso.id}`}
                  >
                    <div className="space-y-2 flex-1">
                      <div className="flex flex-wrap gap-2 items-center">
                        {caso.categoria && <Badge variant="secondary">{caso.categoria}</Badge>}
                        <Badge variant="outline" className={cn(
                          caso.respuestaCorrecta === "legal" ? "border-success text-success" :
                          caso.respuestaCorrecta === "ilegal" ? "border-destructive text-destructive" :
                          "border-warning text-warning"
                        )}>
                          Respuesta: {caso.respuestaCorrecta.toUpperCase()}
                        </Badge>
                      </div>
                      <h3 className="font-display font-bold text-xl leading-tight">{caso.titulo}</h3>
                    </div>
                    
                    <div className="w-full md:w-48 space-y-2 shrink-0">
                      <div className="flex justify-between text-xs font-bold text-muted-foreground">
                        <span className="flex items-center gap-1"><ThumbsUp className="h-3 w-3"/> {caso.acuerdo}</span>
                        <span className="flex items-center gap-1"><MessageSquare className="h-3 w-3"/> {caso.totalComentarios}</span>
                        <span className="flex items-center gap-1">{caso.desacuerdo} <ThumbsDown className="h-3 w-3"/></span>
                      </div>
                      <div className="h-2 w-full bg-muted rounded-full overflow-hidden flex">
                        {totalVotos > 0 ? (
                          <>
                            <div className="bg-success h-full" style={{ width: `${acuerdoPct}%` }} />
                            <div className="bg-destructive h-full" style={{ width: `${desacuerdoPct}%` }} />
                          </>
                        ) : (
                          <div className="w-full bg-muted" />
                        )}
                      </div>
                    </div>
                    
                    <div className="hidden md:flex p-2 bg-muted rounded-full">
                      {isExpanded ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
                    </div>
                  </div>
                  
                  {isExpanded && (
                    <div className="p-4 bg-muted/20 border-t border-border animate-in slide-in-from-top-2 duration-300">
                      <CasoForo casoId={caso.id} />
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        ) : (
          <p className="text-muted-foreground italic">No hay casos polémicos por el momento.</p>
        )}
      </section>

      <section className="space-y-6 pt-6">
        <div className="flex items-center gap-2 border-b pb-2">
          <MessageSquare className="h-6 w-6 text-primary" />
          <h2 className="text-2xl font-display font-bold">Buscar un caso para opinar</h2>
        </div>

        <Card className="p-6 bg-card border-border shadow-sm">
          <div className="space-y-6">
            <div className="space-y-2">
              <label className="text-sm font-bold">Selecciona un caso del archivo</label>
              <Select value={selectedCasoId} onValueChange={setSelectedCasoId}>
                <SelectTrigger className="w-full h-12 text-base" data-testid="select-caso-foro">
                  <SelectValue placeholder="Elige un caso para ver o dejar comentarios..." />
                </SelectTrigger>
                <SelectContent>
                  {isLoadingTodos ? (
                    <div className="p-2 text-sm text-muted-foreground text-center">Cargando...</div>
                  ) : todosCasos && todosCasos.length > 0 ? (
                    todosCasos.map((caso) => (
                      <SelectItem key={caso.id} value={caso.id.toString()}>
                        {caso.titulo}
                      </SelectItem>
                    ))
                  ) : (
                    <div className="p-2 text-sm text-muted-foreground text-center">No hay casos disponibles</div>
                  )}
                </SelectContent>
              </Select>
            </div>

            {selectedCasoId && (
              <div className="pt-4 border-t animate-in fade-in">
                <CasoForo casoId={parseInt(selectedCasoId, 10)} />
              </div>
            )}
          </div>
        </Card>
      </section>
    </div>
  );
}
