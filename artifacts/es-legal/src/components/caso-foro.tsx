import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetVotos, useSubmitVoto, getGetVotosQueryKey,
  useListComentarios, useCreateComentario, getListComentariosQueryKey,
} from "@workspace/api-client-react";
import type { VotosCounts, Comentario } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { ThumbsUp, ThumbsDown, Send, MessageCircle } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";

export function CasoForo({ casoId }: { casoId: number }) {
  const queryClient = useQueryClient();
  const [autor, setAutor] = useState("");
  const [contenido, setContenido] = useState("");

  const { data: votos, isLoading: isLoadingVotos } = useGetVotos(casoId, { query: { enabled: !!casoId } });
  const { data: comentarios, isLoading: isLoadingComentarios } = useListComentarios(casoId, { query: { enabled: !!casoId } });

  const submitVoto = useSubmitVoto();
  const createComentario = useCreateComentario();

  const handleVoto = (tipo: "acuerdo" | "desacuerdo") => {
    // Actualización optimista inmediata antes de recibir respuesta del servidor
    const prevVotos = queryClient.getQueryData<VotosCounts>(getGetVotosQueryKey(casoId));
    queryClient.setQueryData<VotosCounts>(getGetVotosQueryKey(casoId), (old) => {
      if (!old) return old;
      return { ...old, [tipo]: old[tipo] + 1, total: old.total + 1 };
    });

    submitVoto.mutate(
      { id: casoId, data: { tipo } },
      {
        onSuccess: (data) => {
          // Usar los datos reales del servidor
          queryClient.setQueryData<VotosCounts>(getGetVotosQueryKey(casoId), data);
        },
        onError: () => {
          // Revertir si falla
          queryClient.setQueryData<VotosCounts>(getGetVotosQueryKey(casoId), prevVotos);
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
          setAutor("");
          setContenido("");
          // Insertar el comentario al inicio de la lista de forma inmediata
          queryClient.setQueryData<Comentario[]>(
            getListComentariosQueryKey(casoId),
            (old) => (old ? [nuevoComentario, ...old] : [nuevoComentario])
          );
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
        
        <TabsContent value="votar" className="space-y-6">
          <h3 className="font-display font-bold text-xl">¿Qué opina la comunidad?</h3>
          {isLoadingVotos || !votos ? (
            <Skeleton className="h-32 w-full" />
          ) : (
            <div className="space-y-6">
              <div className="flex gap-4">
                <Button 
                  onClick={() => handleVoto("acuerdo")}
                  disabled={submitVoto.isPending}
                  className="flex-1 h-14 bg-success hover:bg-success/90 text-success-foreground font-bold text-lg"
                  data-testid={`btn-vote-acuerdo-${casoId}`}
                >
                  <ThumbsUp className="mr-2 h-5 w-5" /> Acuerdo ({votos.acuerdo})
                </Button>
                <Button 
                  onClick={() => handleVoto("desacuerdo")}
                  disabled={submitVoto.isPending}
                  className="flex-1 h-14 bg-destructive hover:bg-destructive/90 text-destructive-foreground font-bold text-lg"
                  data-testid={`btn-vote-desacuerdo-${casoId}`}
                >
                  <ThumbsDown className="mr-2 h-5 w-5" /> Desacuerdo ({votos.desacuerdo})
                </Button>
              </div>
              
              <div className="space-y-2">
                <div className="flex justify-between text-sm font-bold text-muted-foreground">
                  <span>{votos.acuerdo} acuerdos</span>
                  <span>{votos.desacuerdo} desacuerdos</span>
                </div>
                <div className="h-4 w-full bg-muted rounded-full overflow-hidden flex">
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
          <h3 className="font-display font-bold text-xl">Comentarios</h3>
          
          <form onSubmit={handleComentario} className="space-y-4 bg-muted/30 p-4 rounded-xl border border-border">
            <h4 className="font-bold text-sm">Deja tu opinión</h4>
            <div className="space-y-3">
              <Input 
                placeholder="Tu nombre" 
                value={autor}
                onChange={(e) => setAutor(e.target.value)}
                maxLength={50}
                required
                data-testid={`input-comentario-autor-${casoId}`}
              />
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
                className="w-full"
                data-testid={`btn-submit-comentario-${casoId}`}
              >
                <Send className="mr-2 h-4 w-4" /> Enviar comentario
              </Button>
            </div>
          </form>

          <div className="space-y-4 mt-6">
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
