import { useState, useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetVotos, useSubmitVoto, getGetVotosQueryKey,
  useListComentarios, useCreateComentario, getListComentariosQueryKey,
  getGetCasosPolemicosQueryKey,
} from "@workspace/api-client-react";
import type { VotosCounts, Comentario } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { ThumbsUp, ThumbsDown, Send, MessageCircle, CheckCircle } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";

const STORAGE_KEY_VOTOS = "eslegal_votos";
const STORAGE_KEY_AUTOR = "eslegal_autor";

function getVotedCasos(): Record<number, "acuerdo" | "desacuerdo"> {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY_VOTOS) ?? "{}");
  } catch {
    return {};
  }
}

function saveVoto(casoId: number, tipo: "acuerdo" | "desacuerdo") {
  const current = getVotedCasos();
  current[casoId] = tipo;
  localStorage.setItem(STORAGE_KEY_VOTOS, JSON.stringify(current));
}

function getSavedAutor(): string {
  return localStorage.getItem(STORAGE_KEY_AUTOR) ?? "";
}

function saveAutor(nombre: string) {
  localStorage.setItem(STORAGE_KEY_AUTOR, nombre);
}

export function CasoForo({ casoId }: { casoId: number }) {
  const queryClient = useQueryClient();
  const [autor, setAutor] = useState(() => getSavedAutor());
  const [contenido, setContenido] = useState("");
  const [miVoto, setMiVoto] = useState<"acuerdo" | "desacuerdo" | null>(null);
  const autorFijo = getSavedAutor() !== "";

  useEffect(() => {
    const voted = getVotedCasos();
    setMiVoto(voted[casoId] ?? null);
  }, [casoId]);

  const { data: votos, isLoading: isLoadingVotos } = useGetVotos(casoId, { query: { enabled: !!casoId } });
  const { data: comentarios, isLoading: isLoadingComentarios } = useListComentarios(casoId, { query: { enabled: !!casoId } });

  const submitVoto = useSubmitVoto();
  const createComentario = useCreateComentario();

  const handleVoto = (tipo: "acuerdo" | "desacuerdo") => {
    if (miVoto !== null || submitVoto.isPending) return;

    const prevVotos = queryClient.getQueryData<VotosCounts>(getGetVotosQueryKey(casoId));

    queryClient.setQueryData<VotosCounts>(getGetVotosQueryKey(casoId), (old) => {
      if (!old) return old;
      return { ...old, [tipo]: old[tipo] + 1, total: old.total + 1 };
    });

    setMiVoto(tipo);
    saveVoto(casoId, tipo);

    submitVoto.mutate(
      { id: casoId, data: { tipo } },
      {
        onSuccess: (data) => {
          queryClient.setQueryData<VotosCounts>(getGetVotosQueryKey(casoId), data);
          queryClient.invalidateQueries({ queryKey: getGetCasosPolemicosQueryKey() });
        },
        onError: () => {
          queryClient.setQueryData<VotosCounts>(getGetVotosQueryKey(casoId), prevVotos);
          setMiVoto(null);
          const current = getVotedCasos();
          delete current[casoId];
          localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
        },
      }
    );
  };

  const handleComentario = (e: React.FormEvent) => {
    e.preventDefault();
    if (!autor.trim() || !contenido.trim()) return;

    createComentario.mutate(
      { id: casoId, data: { autor: autor.trim(), contenido: contenido.trim() } },
      {
        onSuccess: (nuevoComentario) => {
          if (!autorFijo) saveAutor(autor.trim());
          setContenido("");
          queryClient.setQueryData<Comentario[]>(
            getListComentariosQueryKey(casoId),
            (old) => (old ? [nuevoComentario, ...old] : [nuevoComentario])
          );
          queryClient.invalidateQueries({ queryKey: getGetCasosPolemicosQueryKey() });
        },
      }
    );
  };

  return (
    <Card className="p-4 md:p-6 shadow-sm border-border bg-card">
      <Tabs defaultValue="votar" className="w-full">
        <TabsList className="grid w-full grid-cols-2 mb-6">
          <TabsTrigger value="votar">Votos</TabsTrigger>
          <TabsTrigger value="comentarios">Comentarios</TabsTrigger>
        </TabsList>

        <TabsContent value="votar" className="space-y-5">
          <h3 className="font-display font-bold text-lg">¿Qué opina la comunidad?</h3>

          {isLoadingVotos || !votos ? (
            <Skeleton className="h-28 w-full" />
          ) : (
            <div className="space-y-5">
              {miVoto ? (
                <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground bg-muted/50 rounded-xl px-4 py-3">
                  <CheckCircle className="h-4 w-4 text-success shrink-0" />
                  <span>Ya votaste <strong>{miVoto === "acuerdo" ? "a favor" : "en contra"}</strong> en este caso.</span>
                </div>
              ) : null}

              <div className="grid grid-cols-2 gap-2">
                <Button
                  onClick={() => handleVoto("acuerdo")}
                  disabled={miVoto !== null || submitVoto.isPending}
                  size="sm"
                  className={`h-9 font-bold text-xs transition-all ${
                    miVoto === "acuerdo"
                      ? "bg-success text-success-foreground ring-2 ring-success ring-offset-1"
                      : miVoto !== null
                      ? "bg-success/40 text-success-foreground/60 cursor-not-allowed"
                      : "bg-success hover:bg-success/90 text-success-foreground"
                  }`}
                  data-testid={`btn-vote-acuerdo-${casoId}`}
                >
                  <ThumbsUp className="mr-1 h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">Acuerdo · {votos.acuerdo}</span>
                </Button>
                <Button
                  onClick={() => handleVoto("desacuerdo")}
                  disabled={miVoto !== null || submitVoto.isPending}
                  size="sm"
                  className={`h-9 font-bold text-xs transition-all ${
                    miVoto === "desacuerdo"
                      ? "bg-destructive text-destructive-foreground ring-2 ring-destructive ring-offset-1"
                      : miVoto !== null
                      ? "bg-destructive/40 text-destructive-foreground/60 cursor-not-allowed"
                      : "bg-destructive hover:bg-destructive/90 text-destructive-foreground"
                  }`}
                  data-testid={`btn-vote-desacuerdo-${casoId}`}
                >
                  <ThumbsDown className="mr-1 h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">Desacuerdo · {votos.desacuerdo}</span>
                </Button>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-semibold text-muted-foreground">
                  <span>{votos.acuerdo} acuerdos</span>
                  <span>{votos.total} votos totales</span>
                  <span>{votos.desacuerdo} desacuerdos</span>
                </div>
                <div className="h-3 w-full bg-muted rounded-full overflow-hidden flex">
                  {votos.total > 0 ? (
                    <>
                      <div
                        className="bg-success h-full transition-all duration-500"
                        style={{ width: `${(votos.acuerdo / votos.total) * 100}%` }}
                      />
                      <div
                        className="bg-destructive h-full transition-all duration-500"
                        style={{ width: `${(votos.desacuerdo / votos.total) * 100}%` }}
                      />
                    </>
                  ) : (
                    <div className="w-full bg-muted" />
                  )}
                </div>
              </div>
            </div>
          )}
        </TabsContent>

        <TabsContent value="comentarios" className="space-y-6">
          <h3 className="font-display font-bold text-lg">Comentarios</h3>

          <form onSubmit={handleComentario} className="space-y-3 bg-muted/30 p-4 rounded-xl border border-border">
            <h4 className="font-bold text-sm">Deja tu opinión</h4>
            <div className="relative">
              <Input
                placeholder="Tu nombre"
                value={autor}
                onChange={(e) => !autorFijo && setAutor(e.target.value)}
                readOnly={autorFijo}
                maxLength={50}
                required
                className={autorFijo ? "pr-24 bg-muted text-muted-foreground cursor-default select-none" : ""}
                data-testid={`input-comentario-autor-${casoId}`}
              />
              {autorFijo && (
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground font-medium bg-muted px-1.5 py-0.5 rounded">
                  tu nombre
                </span>
              )}
            </div>
            <Textarea
              placeholder="¿Qué te parece este caso?"
              value={contenido}
              onChange={(e) => setContenido(e.target.value)}
              maxLength={500}
              className="resize-none h-24"
              required
              data-testid={`input-comentario-contenido-${casoId}`}
            />
            <Button
              type="submit"
              disabled={createComentario.isPending || !autor.trim() || !contenido.trim()}
              size="sm"
              className="w-full"
              data-testid={`btn-submit-comentario-${casoId}`}
            >
              <Send className="mr-2 h-4 w-4" /> Enviar comentario
            </Button>
          </form>

          <div className="space-y-4">
            {isLoadingComentarios ? (
              <div className="space-y-4">
                <Skeleton className="h-20 w-full" />
                <Skeleton className="h-20 w-full" />
              </div>
            ) : comentarios && comentarios.length > 0 ? (
              <div className="space-y-4">
                {comentarios.map((comentario) => (
                  <div key={comentario.id} className="bg-card border border-border p-4 rounded-xl space-y-2 shadow-sm" data-testid={`comentario-${comentario.id}`}>
                    <div className="flex justify-between items-center">
                      <span className="font-bold font-display text-primary">{comentario.autor}</span>
                      <span className="text-xs text-muted-foreground">
                        {formatDistanceToNow(new Date(comentario.createdAt), { addSuffix: true, locale: es })}
                      </span>
                    </div>
                    <p className="text-foreground text-sm leading-relaxed">{comentario.contenido}</p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground flex flex-col items-center">
                <MessageCircle className="h-10 w-10 mb-2 opacity-50" />
                <p>No hay comentarios aún. ¡Sé el primero en opinar!</p>
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </Card>
  );
}
