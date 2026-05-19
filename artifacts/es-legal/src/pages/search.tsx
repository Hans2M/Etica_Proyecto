import { useState, useEffect } from "react";
import {
  useListCasos,
  useGetCategorias,
  useGetCaso,
  getGetCasoQueryKey
} from "@workspace/api-client-react";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Search as SearchIcon, ShieldCheck, Loader2, Filter, BookOpen, Gavel } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";

function mapRespuesta(r: string): string {
  if (r === "legal") return "No es falta ética";
  if (r === "ilegal") return "Sí es falta ética";
  return "Depende del contexto";
}

function CasoDetails({ id, open, onOpenChange }: { id: number | null, open: boolean, onOpenChange: (o: boolean) => void }) {
  const { data: caso, isLoading } = useGetCaso(id as number, {
    query: { enabled: !!id, queryKey: getGetCasoQueryKey(id as number) }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-display font-bold">Detalle del Caso</DialogTitle>
        </DialogHeader>

        {!caso || isLoading ? (
          <div className="py-12 flex justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
        ) : (
          <div className="space-y-6 pt-4">
            <div className="space-y-4">
              {caso.categoria && (
                <Badge variant="secondary" className="font-bold tracking-widest text-xs uppercase px-3 py-1">
                  {caso.categoria}
                </Badge>
              )}
              <h2 className="text-2xl font-display font-bold leading-tight">
                {caso.titulo}
              </h2>
              <p className="text-lg text-muted-foreground leading-relaxed">
                {caso.descripcion}
              </p>
            </div>

            <div className="p-4 rounded-xl border bg-muted/30">
              <p className="font-bold mb-1 text-sm uppercase tracking-wider text-muted-foreground">Veredicto:</p>
              <p className="text-lg font-black text-primary">{mapRespuesta(caso.respuestaCorrecta)}</p>
            </div>

            <div className="grid gap-4">
              <div className="bg-background/80 rounded-xl p-5 space-y-2 border">
                <div className="flex items-center gap-2 font-bold text-foreground font-display">
                  <BookOpen className="w-5 h-5 text-primary" /> Explicación
                </div>
                <p className="text-foreground leading-relaxed">{caso.explicacion}</p>
              </div>

              <div className="bg-background/80 rounded-xl p-5 space-y-2 border">
                <div className="flex items-center gap-2 font-bold text-foreground font-display">
                  <ShieldCheck className="w-5 h-5 text-secondary" /> Normativa CIP
                </div>
                <p className="text-foreground leading-relaxed">{caso.baseLegal}</p>
              </div>

              {caso.consecuencia && (
                <div className="bg-background/80 rounded-xl p-5 space-y-2 border">
                  <div className="flex items-center gap-2 font-bold text-foreground font-display">
                    <Gavel className="w-5 h-5 text-destructive" /> Sanción y Consecuencias
                  </div>
                  <p className="text-foreground leading-relaxed">{caso.consecuencia}</p>
                </div>
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

export default function Search() {
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [categoria, setCategoria] = useState<string>("all");
  const [selectedCasoId, setSelectedCasoId] = useState<number | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchTerm), 300);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const { data: categorias } = useGetCategorias();

  const { data: casos, isLoading } = useListCasos(
    {
      buscar: debouncedSearch || undefined,
      categoria: categoria !== "all" ? categoria : undefined
    },
    { query: { keepPreviousData: true } }
  );

  return (
    <div className="flex-1 py-8 px-4 max-w-5xl w-full mx-auto space-y-8">

      <div className="space-y-4">
        <h1 className="text-4xl font-display font-bold text-foreground flex items-center gap-3">
          <SearchIcon className="w-8 h-8 text-primary" />
          Buscar Casos
        </h1>
        <p className="text-muted-foreground text-lg">
          Explora el archivo de dilemas éticos del CIP y consulta el reglamento aplicable a cada situación.
        </p>
      </div>

      <div className="flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <SearchIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-6 h-6 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Buscar por palabra clave o tema..."
            className="w-full h-14 pl-12 pr-4 text-lg rounded-xl border-2 shadow-sm focus-visible:ring-primary bg-card"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        {categorias && (
          <div className="w-full md:w-64">
            <Select value={categoria} onValueChange={setCategoria}>
              <SelectTrigger className="h-14 rounded-xl border-2 shadow-sm bg-card text-base font-medium">
                <div className="flex items-center gap-2">
                  <Filter className="w-4 h-4 text-muted-foreground" />
                  <SelectValue placeholder="Todas las categorías" />
                </div>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas las categorías</SelectItem>
                {categorias.map((cat) => (
                  <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
      </div>

      <div className="space-y-4">
        {isLoading && !casos ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : casos && casos.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {casos.map((caso) => (
              <Card
                key={caso.id}
                className="p-6 hover:shadow-md transition-all border-border/60 flex flex-col cursor-pointer hover:border-primary/50 group"
                onClick={() => setSelectedCasoId(caso.id)}
              >
                <div className="mb-3">
                  {caso.categoria && (
                    <Badge variant="outline" className="font-bold tracking-widest text-[10px] uppercase text-muted-foreground group-hover:border-primary/30 group-hover:text-primary transition-colors">
                      {caso.categoria}
                    </Badge>
                  )}
                </div>
                <h3 className="text-xl font-bold font-display mb-2 group-hover:text-primary transition-colors">{caso.titulo}</h3>
                <p className="text-muted-foreground text-sm line-clamp-3 mb-4 flex-1">
                  {caso.descripcion}
                </p>
                <div className="pt-4 border-t flex items-center justify-between mt-auto">
                  <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                    <ShieldCheck className="w-4 h-4 text-secondary" />
                    <span className="font-bold">{mapRespuesta(caso.respuestaCorrecta)}</span>
                  </div>
                  <Button variant="ghost" size="sm" className="text-primary hover:bg-primary/10">Ver detalles</Button>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <div className="text-center py-16 bg-card rounded-2xl border border-dashed">
            <SearchIcon className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-foreground">No se encontraron casos</h3>
            <p className="text-muted-foreground mt-1">Intenta con otros términos de búsqueda o cambia la categoría.</p>
          </div>
        )}
      </div>

      <CasoDetails
        id={selectedCasoId}
        open={selectedCasoId !== null}
        onOpenChange={(isOpen) => !isOpen && setSelectedCasoId(null)}
      />
    </div>
  );
}
