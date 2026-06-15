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
import { ThumbsUp, ThumbsDown, Send, MessageCircle, CheckCircle, Reply, Bell } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";
import { cn } from "@/lib/utils";

const STORAGE_KEY_VOTOS = "eslegal_votos";
const STORAGE_KEY_AUTOR = "eslegal_autor";

function getVotedCasos(): Record<number, "acuerdo" | "desacuerdo"> {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY_VOTOS) ?? "{}"); }
  catch { return {}; }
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

function getLastSeen(casoId: number): number {
  try { return parseInt(localStorage.getItem(`eslegal_seen_${casoId}`) ?? "0", 10); }
  catch { return 0; }
}

function setLastSeen(casoId: number) {
  localStorage.setItem(`eslegal_seen_${casoId}`, Date.now().toString());
}

type CommentWithReplies = Comentario & { replies: CommentWithReplies[] };

function buildTree(flat: Comentario[]): CommentWithReplies[] {
  const map = new Map<number, CommentWithReplies>();
  const roots: CommentWithReplies[] = [];
  for (const c of flat) {
    map.set(c.id, { ...c, replies: [] });
  }
  for (const node of map.values()) {
    if (node.parentId == null) {
      roots.push(node);
    } else {
      const parent = map.get(node.parentId);
      if (parent) parent.replies.push(node);
      else roots.push(node);
    }
  }
  return roots;
}

interface ReplyFormProps {
  casoId: number;
  parentId: number;
  parentAutor: string;
  onDone: () => void;
}

function ReplyForm({ casoId, parentId, parentAutor, onDone }: ReplyFormProps) {
  const queryClient = useQueryClient();
  const [autor, setAutor] = useState(() => getSavedAutor());
  const [contenido, setContenido] = useState("");
  const autorFijo = getSavedAutor() !== "";
  const createComentario = useCreateComentario();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!autor.trim() || !contenido.trim()) return;
    createComentario.mutate(
      { id: casoId, data: { autor: autor.trim(), contenido: contenido.trim(), parentId } as { autor: string; contenido: string; parentId?: number | null } },
      {
        onSuccess: (nuevo) => {
          if (!autorFijo) saveAutor(autor.trim());
          setContenido("");
          queryClient.setQueryData<Comentario[]>(
            getListComentariosQueryKey(casoId),
            (old) => (old ? [...old, nuevo] : [nuevo])
          );
          queryClient.invalidateQueries({ queryKey: getGetCasosPolemicosQueryKey() });
          onDone();
        },
      }
    );
  };

  return (
    <form onSubmit={handleSubmit} className="mt-2 space-y-2 bg-muted/30 p-3 rounded-xl border border-border animate-in slide-in-from-top-2 duration-200">
      <p className="text-xs text-muted-foreground font-medium">
        Respondiendo a <span className="text-primary font-bold">{parentAutor}</span>
      </p>
      {!autorFijo && (
        <Input
          placeholder="Tu nombre"
          value={autor}
          onChange={(e) => setAutor(e.target.value)}
          maxLength={50}
          required
          className="h-8 text-sm"
        />
      )}
      <Textarea
        placeholder="Escribe tu respuesta..."
        value={contenido}
        onChange={(e) => setContenido(e.target.value)}
        maxLength={500}
        className="resize-none h-16 text-sm"
        required
        autoFocus
      />
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={createComentario.isPending || !autor.trim() || !contenido.trim()} className="h-7 text-xs">
          <Send className="mr-1 h-3 w-3" /> Responder
        </Button>
        <Button type="button" size="sm" variant="ghost" className="h-7 text-xs" onClick={onDone}>
          Cancelar
        </Button>
      </div>
    </form>
  );
}

interface CommentNodeProps {
  comment: CommentWithReplies;
  casoId: number;
  depth?: number;
}

function CommentNode({ comment, casoId, depth = 0 }: CommentNodeProps) {
  const [showReplyForm, setShowReplyForm] = useState(false);

  return (
    <div className={cn("space-y-1", depth > 0 && "ml-4 md:ml-6 border-l-2 border-primary/20 pl-4")}>
      <div className="bg-card border border-border p-4 rounded-xl space-y-2 shadow-sm">
        <div className="flex justify-between items-center">
          <span className="font-bold font-display text-primary text-sm">{comment.autor}</span>
          <span className="text-xs text-muted-foreground">
            {formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true, locale: es })}
          </span>
        </div>
        <p className="text-foreground text-sm leading-relaxed">{comment.contenido}</p>
        {depth === 0 && (
          <button
            onClick={() => setShowReplyForm((v) => !v)}
            className="flex items-center gap-1 text-xs text-muted-foreground hover:text-primary transition-colors font-medium mt-1"
          >
            <Reply className="w-3 h-3" />
            {showReplyForm ? "Cancelar" : "Responder"}
          </button>
        )}
      </div>

      {showReplyForm && depth === 0 && (
        <ReplyForm
          casoId={casoId}
          parentId={comment.id}
          parentAutor={comment.autor}
          onDone={() => setShowReplyForm(false)}
        />
      )}

      {comment.replies.length > 0 && (
        <div className="space-y-2 mt-2">
          {comment.replies.map((reply) => (
            <CommentNode key={reply.id} comment={reply} casoId={casoId} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  );
}

export function CasoForo({ casoId }: { casoId: number }) {
  const queryClient = useQueryClient();
  const [autor, setAutor] = useState(() => getSavedAutor());
  const [contenido, setContenido] = useState("");
  const [miVoto, setMiVoto] = useState<"acuerdo" | "desacuerdo" | null>(null);
  const [activeTab, setActiveTab] = useState("votar");
  const autorFijo = getSavedAutor() !== "";

  useEffect(() => {
    const voted = getVotedCasos();
    setMiVoto(voted[casoId] ?? null);
  }, [casoId]);

  const { data: votos, isLoading: isLoadingVotos } = useGetVotos(casoId, { query: { queryKey: getGetVotosQueryKey(casoId), enabled: !!casoId } });
  const { data: comentarios, isLoading: isLoadingComentarios } = useListComentarios(casoId, { query: { queryKey: getListComentariosQueryKey(casoId), enabled: !!casoId } });

  const lastSeen = getLastSeen(casoId);
  const comentariosArr = Array.isArray(comentarios) ? comentarios : [];
  const nuevosComentarios = comentariosArr.filter(
    (c) => new Date(c.createdAt).getTime() > lastSeen
  ).length;

  const handleTabChange = (val: string) => {
    setActiveTab(val);
    if (val === "comentarios") setLastSeen(casoId);
  };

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

    submitVoto.mutate({ id: casoId, data: { tipo } }, {
      onSuccess: (data) => {
        queryClient.setQueryData<VotosCounts>(getGetVotosQueryKey(casoId), data);
        queryClient.invalidateQueries({ queryKey: getGetCasosPolemicosQueryKey() });
      },
      onError: () => {
        queryClient.setQueryData<VotosCounts>(getGetVotosQueryKey(casoId), prevVotos);
        setMiVoto(null);
        const current = getVotedCasos();
        delete current[casoId];
        localStorage.setItem(STORAGE_KEY_VOTOS, JSON.stringify(current));
      },
    });
  };

  const handleComentario = (e: React.FormEvent) => {
    e.preventDefault();
    if (!autor.trim() || !contenido.trim()) return;

    createComentario.mutate(
      { id: casoId, data: { autor: autor.trim(), contenido: contenido.trim() } },
      {
        onSuccess: (nuevo) => {
          if (!autorFijo) saveAutor(autor.trim());
          setContenido("");
          queryClient.setQueryData<Comentario[]>(
            getListComentariosQueryKey(casoId),
            (old) => (old ? [...old, nuevo] : [nuevo])
          );
          queryClient.invalidateQueries({ queryKey: getGetCasosPolemicosQueryKey() });
        },
      }
    );
  };

  const tree = buildTree([...comentariosArr]);
  const topLevel = tree.filter((c) => c.parentId == null);
  const totalReplies = comentariosArr.filter((c) => c.parentId != null).length;

  return (
    <Card className="p-4 md:p-6 shadow-sm border-border bg-card">
      <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
        <TabsList className="grid w-full grid-cols-2 mb-6">
          <TabsTrigger value="votar">Votos</TabsTrigger>
          <TabsTrigger value="comentarios" className="relative">
            Comentarios
            {nuevosComentarios > 0 && activeTab !== "comentarios" && (
              <span className="ml-1.5 inline-flex items-center justify-center w-5 h-5 rounded-full bg-primary text-primary-foreground text-[10px] font-bold">
                {nuevosComentarios > 9 ? "9+" : nuevosComentarios}
              </span>
            )}
          </TabsTrigger>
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
                  className={cn(
                    "h-9 font-bold text-xs transition-all",
                    miVoto === "acuerdo" ? "bg-success text-success-foreground ring-2 ring-success ring-offset-1"
                    : miVoto !== null ? "bg-success/40 text-success-foreground/60 cursor-not-allowed"
                    : "bg-success hover:bg-success/90 text-success-foreground"
                  )}
                >
                  <ThumbsUp className="mr-1 h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">Acuerdo · {votos.acuerdo}</span>
                </Button>
                <Button
                  onClick={() => handleVoto("desacuerdo")}
                  disabled={miVoto !== null || submitVoto.isPending}
                  size="sm"
                  className={cn(
                    "h-9 font-bold text-xs transition-all",
                    miVoto === "desacuerdo" ? "bg-destructive text-destructive-foreground ring-2 ring-destructive ring-offset-1"
                    : miVoto !== null ? "bg-destructive/40 text-destructive-foreground/60 cursor-not-allowed"
                    : "bg-destructive hover:bg-destructive/90 text-destructive-foreground"
                  )}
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
                      <div className="bg-success h-full transition-all duration-500" style={{ width: `${(votos.acuerdo / votos.total) * 100}%` }} />
                      <div className="bg-destructive h-full transition-all duration-500" style={{ width: `${(votos.desacuerdo / votos.total) * 100}%` }} />
                    </>
                  ) : <div className="w-full bg-muted" />}
                </div>
              </div>
            </div>
          )}
        </TabsContent>

        <TabsContent value="comentarios" className="space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-lg">Comentarios</h3>
            {totalReplies > 0 && (
              <span className="text-xs text-muted-foreground flex items-center gap-1">
                <Reply className="w-3 h-3" /> {totalReplies} respuestas anidadas
              </span>
            )}
          </div>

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
            />
            <Button
              type="submit"
              disabled={createComentario.isPending || !autor.trim() || !contenido.trim()}
              size="sm"
              className="w-full"
            >
              <Send className="mr-2 h-4 w-4" /> Enviar comentario
            </Button>
          </form>

          <div className="space-y-4">
            {isLoadingComentarios ? (
              <div className="space-y-4">
                <Skeleton className="h-20 w-full" /><Skeleton className="h-20 w-full" />
              </div>
            ) : topLevel.length > 0 ? (
              <div className="space-y-4">
                {topLevel.map((comentario) => (
                  <CommentNode key={comentario.id} comment={comentario} casoId={casoId} />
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
