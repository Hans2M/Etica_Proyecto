import { useState, useEffect, useCallback } from "react";
import { useGame } from "@/hooks/use-game";
import {
  useGetCasoAleatorio,
  useSubmitRespuesta,
  useGetCasosStats,
  getGetCasosStatsQueryKey
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { CheckCircle2, XCircle, ArrowRight, Award, BookOpen, AlertOctagon, ShieldCheck, Volume2, VolumeX, MessageSquare, ChevronDown, ChevronUp, Gavel } from "lucide-react";
import { cn } from "@/lib/utils";
import type { RespuestaFeedback, Caso } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { CasoForo } from "@/components/caso-foro";

function mapRespuesta(r: string): string {
  if (r === "legal") return "NO ES FALTA ÉTICA";
  if (r === "ilegal") return "SÍ ES FALTA ÉTICA";
  return "DEPENDE DEL CONTEXTO";
}

export default function Game() {
  const { score, answeredIds, addScore, markAnswered } = useGame();
  const queryClient = useQueryClient();
  const [feedback, setFeedback] = useState<RespuestaFeedback | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [displayedCaso, setDisplayedCaso] = useState<Caso | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [showForo, setShowForo] = useState(false);

  const speak = (text: string) => {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "es-PE";
    utterance.rate = 0.95;
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.speak(utterance);
  };

  const stopSpeaking = () => {
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
  };

  useEffect(() => {
    stopSpeaking();
  }, [displayedCaso, feedback]);

  const excludeIdsStr = answeredIds.join(",");
  const { data: caso, isLoading, isRefetching } = useGetCasoAleatorio(
    { excludeIds: excludeIdsStr },
    { query: { enabled: true, refetchOnWindowFocus: false } }
  );

  useEffect(() => {
    if (caso && !feedback) {
      setDisplayedCaso(caso);
    }
  }, [caso, feedback]);

  const { data: stats } = useGetCasosStats();
  const submitMutation = useSubmitRespuesta();

  const handleAnswer = useCallback((respuesta: "legal" | "ilegal" | "depende") => {
    if (!displayedCaso || isSubmitting || feedback) return;

    setIsSubmitting(true);
    setSelectedAnswer(respuesta);

    submitMutation.mutate({ data: { casoId: displayedCaso.id, respuesta } }, {
      onSuccess: (data) => {
        setFeedback(data);
        if (data.correcto) {
          addScore(data.puntos);
          import("canvas-confetti").then((confetti) => {
            confetti.default({
              particleCount: 100,
              spread: 70,
              origin: { y: 0.6 },
              colors: ['#D91023', '#FFFFFF', '#F2A900']
            });
          });
        }
        markAnswered(displayedCaso.id);
        queryClient.invalidateQueries({ queryKey: getGetCasosStatsQueryKey() });
        setIsSubmitting(false);
      },
      onError: () => {
        setIsSubmitting(false);
        setSelectedAnswer(null);
      }
    });
  }, [displayedCaso, isSubmitting, feedback, submitMutation, addScore, markAnswered, queryClient]);

  const handleNext = () => {
    setFeedback(null);
    setSelectedAnswer(null);
    setShowForo(false);
  };

  const totalCases = stats?.total || 0;
  const isComplete = totalCases > 0 && answeredIds.length >= totalCases;

  if (isComplete) {
    return (
      <div className="flex-1 flex items-center justify-center p-4">
        <Card className="max-w-md w-full p-8 text-center space-y-6 animate-in zoom-in-95">
          <div className="w-20 h-20 bg-secondary rounded-full flex items-center justify-center mx-auto shadow-lg">
            <Award className="w-10 h-10 text-secondary-foreground" />
          </div>
          <div className="space-y-2">
            <h2 className="text-3xl font-display font-bold text-foreground">¡Completaste todos los casos!</h2>
            <p className="text-muted-foreground">Has respondido todos los dilemas éticos disponibles.</p>
          </div>
          <div className="bg-muted p-4 rounded-xl">
            <p className="text-sm font-bold uppercase tracking-wider text-muted-foreground mb-1">Tu puntaje final</p>
            <p className="text-4xl font-display font-black text-primary">{score} pts</p>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col py-6 px-4 max-w-3xl w-full mx-auto space-y-6">

      {/* Header / Stats */}
      <div className="flex items-center justify-between bg-card p-4 rounded-2xl border shadow-sm">
        <div className="flex items-center gap-3">
          <div className="bg-primary/10 p-2 rounded-lg">
            <Award className="w-5 h-5 text-primary" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Puntaje</p>
            <p className="text-lg font-bold leading-none">{score}</p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Progreso</p>
          <p className="text-lg font-bold leading-none">{answeredIds.length} / {totalCases || "?"}</p>
        </div>
      </div>

      {/* Main Game Area */}
      <div className="flex-1 flex flex-col">
        {isLoading || (!displayedCaso && isRefetching) || !displayedCaso ? (
          <Card className="flex-1 p-6 md:p-10 space-y-6">
            <Skeleton className="w-24 h-6 rounded-full" />
            <Skeleton className="w-3/4 h-10" />
            <div className="space-y-3">
              <Skeleton className="w-full h-4" />
              <Skeleton className="w-full h-4" />
              <Skeleton className="w-5/6 h-4" />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-8">
              <Skeleton className="h-16 rounded-xl" />
              <Skeleton className="h-16 rounded-xl" />
              <Skeleton className="h-16 rounded-xl" />
            </div>
          </Card>
        ) : (
          <div className="space-y-6 animate-in slide-in-from-right-8 duration-500">
            {/* Case Card */}
            <Card className={cn(
              "p-6 md:p-8 transition-all duration-500",
              feedback ? "border-muted ring-2 ring-muted ring-offset-2" : "border-border shadow-md"
            )}>
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  {displayedCaso.categoria && (
                    <Badge variant="secondary" className="font-bold tracking-widest text-xs uppercase px-3 py-1">
                      {displayedCaso.categoria}
                    </Badge>
                  )}
                  <Button
                    variant="outline"
                    size="icon"
                    className="rounded-full h-10 w-10 text-primary border-primary/20 hover:bg-primary/10"
                    onClick={() => {
                      if (isSpeaking) {
                        stopSpeaking();
                      } else {
                        speak(`${displayedCaso.titulo}. ${displayedCaso.descripcion}`);
                      }
                    }}
                    data-testid="btn-tts"
                  >
                    {isSpeaking ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
                  </Button>
                </div>
                <div className="space-y-4">
                  <h2 className="text-2xl md:text-3xl font-display font-bold leading-tight">
                    {displayedCaso.titulo}
                  </h2>
                  <p className="text-lg text-muted-foreground leading-relaxed">
                    {displayedCaso.descripcion}
                  </p>
                </div>
                {!feedback && (
                  <p className="text-sm font-bold uppercase tracking-wider text-muted-foreground text-center border-t pt-4">
                    ¿Esta situación constituye una falta ética según el Reglamento del CIP?
                  </p>
                )}
              </div>
            </Card>

            {/* Answer Buttons */}
            {!feedback && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Button
                  onClick={() => handleAnswer("ilegal")}
                  disabled={isSubmitting}
                  className="h-20 text-lg font-display font-bold bg-destructive hover:bg-destructive/90 text-destructive-foreground rounded-xl shadow-sm hover:-translate-y-1 transition-all"
                >
                  SÍ ES FALTA
                </Button>
                <Button
                  onClick={() => handleAnswer("legal")}
                  disabled={isSubmitting}
                  className="h-20 text-lg font-display font-bold bg-success hover:bg-success/90 text-success-foreground rounded-xl shadow-sm hover:-translate-y-1 transition-all"
                >
                  NO ES FALTA
                </Button>
                <Button
                  onClick={() => handleAnswer("depende")}
                  disabled={isSubmitting}
                  className="h-20 text-lg font-display font-bold bg-warning hover:bg-warning/90 text-warning-foreground rounded-xl shadow-sm hover:-translate-y-1 transition-all"
                >
                  DEPENDE
                </Button>
              </div>
            )}

            {/* Feedback Panel */}
            {feedback && (
              <div className={cn(
                "p-6 md:p-8 rounded-2xl border-2 space-y-6 animate-in slide-in-from-bottom-4 zoom-in-95 duration-500",
                feedback.correcto
                  ? "bg-success/10 border-success text-success-foreground"
                  : "bg-destructive/10 border-destructive text-destructive-foreground"
              )}>
                <div className="flex items-start gap-4">
                  <div className={cn(
                    "p-3 rounded-full shrink-0",
                    feedback.correcto ? "bg-success" : "bg-destructive"
                  )}>
                    {feedback.correcto ? <CheckCircle2 className="w-8 h-8 text-white" /> : <XCircle className="w-8 h-8 text-white" />}
                  </div>
                  <div>
                    <h3 className={cn(
                      "text-2xl font-display font-bold",
                      feedback.correcto ? "text-success" : "text-destructive"
                    )}>
                      {feedback.correcto ? "¡Correcto!" : "Incorrecto"}
                    </h3>
                    <p className="text-foreground/80 font-medium text-lg mt-1">
                      La respuesta era <strong>{mapRespuesta(feedback.respuestaCorrecta)}</strong>
                    </p>
                    {feedback.correcto && (
                      <Badge className="mt-2 bg-secondary text-secondary-foreground font-bold">
                        +{feedback.puntos} puntos
                      </Badge>
                    )}
                  </div>
                </div>

                <div className="grid gap-4 mt-6">
                  <div className="bg-background/80 rounded-xl p-5 space-y-2 border">
                    <div className="flex items-center gap-2 font-bold text-foreground font-display">
                      <BookOpen className="w-5 h-5 text-primary" /> Explicación
                    </div>
                    <p className="text-foreground leading-relaxed">{feedback.explicacion}</p>
                  </div>

                  <div className="bg-background/80 rounded-xl p-5 space-y-2 border">
                    <div className="flex items-center gap-2 font-bold text-foreground font-display">
                      <ShieldCheck className="w-5 h-5 text-secondary" /> Normativa CIP
                    </div>
                    <p className="text-foreground leading-relaxed">{feedback.baseLegal}</p>
                  </div>

                  {feedback.consecuencia && (
                    <div className="bg-background/80 rounded-xl p-5 space-y-2 border">
                      <div className="flex items-center gap-2 font-bold text-foreground font-display">
                        <Gavel className="w-5 h-5 text-destructive" /> Sanción y Consecuencias
                      </div>
                      <p className="text-foreground leading-relaxed">{feedback.consecuencia}</p>
                    </div>
                  )}
                </div>

                <Button
                  onClick={handleNext}
                  size="lg"
                  className="w-full h-14 text-lg font-bold rounded-xl mt-4 shadow-md group"
                >
                  Siguiente caso <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </Button>

                <div className="pt-4 border-t border-border mt-6">
                  <Button
                    variant="ghost"
                    className="w-full font-bold text-muted-foreground hover:text-foreground"
                    onClick={() => setShowForo(!showForo)}
                    data-testid="btn-toggle-foro"
                  >
                    <MessageSquare className="mr-2 h-4 w-4" />
                    Ver opiniones de este caso
                    {showForo ? <ChevronUp className="ml-2 h-4 w-4" /> : <ChevronDown className="ml-2 h-4 w-4" />}
                  </Button>

                  {showForo && (
                    <div className="mt-4 animate-in slide-in-from-top-2 duration-300">
                      <CasoForo casoId={displayedCaso.id} />
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

    </div>
  );
}
