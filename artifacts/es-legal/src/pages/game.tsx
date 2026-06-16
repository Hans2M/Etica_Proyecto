import { useState, useEffect, useCallback } from "react";
import { useLocation, Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/hooks/use-auth";
import { useGame } from "@/hooks/use-game";
import {
  useGetCasoAleatorio,
  useSubmitRespuesta,
  useGetCasosStats,
  getGetCasosStatsQueryKey,
  getGetCasoAleatorioQueryKey,
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  CheckCircle2, XCircle, ArrowRight, Award, BookOpen, AlertOctagon,
  ShieldCheck, Volume2, VolumeX, MessageSquare, ChevronDown, ChevronUp,
  Gavel, Share2, Copy
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { RespuestaFeedback, Caso } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { CasoForo } from "@/components/caso-foro";

function mapRespuesta(r: string): string {
  if (r === "legal") return "NO ES FALTA ÉTICA";
  if (r === "ilegal") return "SÍ ES FALTA ÉTICA";
  return "DEPENDE DEL CONTEXTO";
}

const PARTICLES = Array.from({ length: 18 }, (_, i) => ({
  id: i,
  x: Math.cos((i / 18) * Math.PI * 2) * (60 + Math.random() * 80),
  y: Math.sin((i / 18) * Math.PI * 2) * (60 + Math.random() * 80),
  color: ["#C8102E", "#F2A900", "#22c55e", "#fff", "#fbbf24"][i % 5],
  size: 6 + Math.random() * 8,
  delay: Math.random() * 0.15,
}));

function AnimacionCorrecta({ show }: { show: boolean }) {
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className="fixed inset-0 z-[100] pointer-events-none flex items-center justify-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
        >
          <motion.div
            className="absolute inset-0 bg-green-500/10"
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 1, 0] }}
            transition={{ duration: 0.8, times: [0, 0.3, 1] }}
          />
          {PARTICLES.map((p) => (
            <motion.div
              key={p.id}
              className="absolute rounded-full"
              style={{ width: p.size, height: p.size, background: p.color }}
              initial={{ x: 0, y: 0, opacity: 1, scale: 0 }}
              animate={{ x: p.x * 3, y: p.y * 3, opacity: 0, scale: [0, 1.5, 0.5] }}
              transition={{ duration: 1, delay: p.delay, ease: "easeOut" }}
            />
          ))}
          <motion.div
            className="relative flex flex-col items-center gap-4"
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: [0, 1.3, 1], opacity: [0, 1, 1] }}
            exit={{ scale: 0.8, opacity: 0 }}
            transition={{ duration: 0.5, times: [0, 0.6, 1], type: "spring", stiffness: 300 }}
          >
            <div className="w-28 h-28 rounded-full bg-green-500 flex items-center justify-center shadow-2xl shadow-green-500/50">
              <CheckCircle2 className="w-16 h-16 text-white" strokeWidth={2.5} />
            </div>
            <motion.div
              className="bg-black/80 text-white font-black text-2xl px-6 py-3 rounded-2xl tracking-wider shadow-xl"
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.3 }}
            >
              ¡CORRECTO! 🎉
            </motion.div>
            <motion.div
              className="bg-yellow-400 text-black font-black text-xl px-5 py-2 rounded-full shadow-lg"
              initial={{ y: 20, opacity: 0, scale: 0.5 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              transition={{ delay: 0.45, type: "spring" }}
            >
              +10 pts
            </motion.div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function AnimacionIncorrecta({ show }: { show: boolean }) {
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className="fixed inset-0 z-[100] pointer-events-none flex items-center justify-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
        >
          <motion.div
            className="absolute inset-0 bg-red-600/15"
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 1, 0] }}
            transition={{ duration: 0.7, times: [0, 0.4, 1] }}
          />
          <motion.div
            className="relative flex flex-col items-center gap-4"
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: [0, 1.2, 1], opacity: 1 }}
            exit={{ scale: 0.8, opacity: 0 }}
            transition={{ duration: 0.4 }}
          >
            <motion.div
              className="w-24 h-24 rounded-full bg-destructive flex items-center justify-center shadow-2xl shadow-red-500/50"
              animate={{ x: [-8, 8, -8, 8, -4, 4, 0] }}
              transition={{ duration: 0.5, delay: 0.1 }}
            >
              <XCircle className="w-14 h-14 text-white" strokeWidth={2.5} />
            </motion.div>
            <motion.div
              className="bg-black/80 text-white font-black text-2xl px-6 py-3 rounded-2xl tracking-wider shadow-xl"
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.25 }}
            >
              INCORRECTO
            </motion.div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function BotonesCompartir({ caso, feedback }: { caso: Caso; feedback: RespuestaFeedback }) {
  const [copiado, setCopiado] = useState(false);
  const resultado = feedback.correcto ? "✅ Respondí correctamente" : "❌ Me equivoqué";
  const texto = `${resultado} en el simulador Ética CIP 🇵🇪\n"${caso.titulo}"\nRespuesta correcta: ${mapRespuesta(feedback.respuestaCorrecta)}\n\nPractica ética profesional en: ${window.location.origin}`;

  const compartirFacebook = () => {
    window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(window.location.href)}&quote=${encodeURIComponent(texto)}`, "_blank", "width=600,height=400");
  };

  const compartirWhatsApp = () => {
    window.open(`https://wa.me/?text=${encodeURIComponent(texto)}`, "_blank");
  };

  const copiarPortapapeles = () => {
    navigator.clipboard.writeText(texto).then(() => {
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    });
  };

  return (
    <div className="flex items-center gap-2 flex-wrap">
      <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider mr-1">
        <Share2 className="w-3 h-3 inline mr-1" />Compartir:
      </span>

      <button
        onClick={compartirFacebook}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold text-white transition-all hover:opacity-90 hover:scale-105 active:scale-95"
        style={{ background: "#1877F2" }}
        title="Compartir en Facebook"
      >
        <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-white" aria-hidden="true">
          <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
        </svg>
        Facebook
      </button>

      <button
        onClick={compartirWhatsApp}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold text-white transition-all hover:opacity-90 hover:scale-105 active:scale-95"
        style={{ background: "#25D366" }}
        title="Compartir en WhatsApp"
      >
        <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-white" aria-hidden="true">
          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
        </svg>
        WhatsApp
      </button>

      <button
        onClick={copiarPortapapeles}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-all hover:opacity-90 hover:scale-105 active:scale-95"
        style={{
          background: copiado ? "#22c55e" : "linear-gradient(135deg, #833ab4, #fd1d1d, #fcb045)",
          color: "white",
        }}
        title="Copiar para Instagram"
      >
        {copiado ? (
          <><CheckCircle2 className="w-3.5 h-3.5" /> ¡Copiado!</>
        ) : (
          <>
            <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-white" aria-hidden="true">
              <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/>
            </svg>
            Instagram
          </>
        )}
      </button>
    </div>
  );
}

export default function Game() {
  const [, navigate] = useLocation();
  const { user, isLoading: authLoading } = useAuth();
  const { score, answeredIds, addScore, markAnswered, addRespuesta } = useGame();
  const queryClient = useQueryClient();
  const [feedback, setFeedback] = useState<RespuestaFeedback | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [displayedCaso, setDisplayedCaso] = useState<Caso | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [showForo, setShowForo] = useState(false);
  const [showAnimacion, setShowAnimacion] = useState<"correcto" | "incorrecto" | null>(null);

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
    { query: { queryKey: getGetCasoAleatorioQueryKey({ excludeIds: excludeIdsStr }), enabled: true, refetchOnWindowFocus: false } }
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
        addRespuesta(displayedCaso.id, displayedCaso.categoria ?? null, data.correcto);

        if (data.correcto) {
          addScore(data.puntos);
          setShowAnimacion("correcto");
          import("canvas-confetti").then((confetti) => {
            confetti.default({
              particleCount: 120,
              spread: 80,
              origin: { y: 0.5 },
              colors: ['#D91023', '#FFFFFF', '#F2A900', '#22c55e'],
            });
          });
          setTimeout(() => setShowAnimacion(null), 1800);
        } else {
          setShowAnimacion("incorrecto");
          setTimeout(() => setShowAnimacion(null), 1500);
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
  }, [displayedCaso, isSubmitting, feedback, submitMutation, addScore, markAnswered, addRespuesta, queryClient]);

  // Auth guard — after ALL hooks to respect React rules of hooks
  if (!authLoading && !user) {
    return (
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="max-w-md w-full text-center space-y-6 animate-in zoom-in-95 duration-300">
          <div className="w-20 h-20 bg-primary/10 rounded-2xl flex items-center justify-center mx-auto">
            <ShieldCheck className="w-10 h-10 text-primary" />
          </div>
          <div className="space-y-2">
            <h2 className="text-3xl font-display font-bold">Necesitas una cuenta para jugar</h2>
            <p className="text-muted-foreground text-lg">
              Regístrate gratis para acceder a los casos y guardar tu progreso.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <Link href="/registro" className="flex-1">
              <button className="w-full h-12 bg-primary text-primary-foreground font-bold rounded-lg hover:bg-primary/90 transition-colors">
                Crear cuenta gratis
              </button>
            </Link>
            <Link href="/login" className="flex-1">
              <button className="w-full h-12 border-2 border-border font-bold rounded-lg hover:bg-muted transition-colors">
                Iniciar sesión
              </button>
            </Link>
          </div>
          <Link href="/" className="text-sm text-muted-foreground hover:text-foreground underline block">
            Volver al inicio
          </Link>
        </div>
      </div>
    );
  }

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
          <Button onClick={() => navigate("/estadisticas?tab=progreso")} className="w-full">
            Ver Mi Progreso
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <>
      <AnimacionCorrecta show={showAnimacion === "correcto"} />
      <AnimacionIncorrecta show={showAnimacion === "incorrecto"} />

      <div className="flex-1 flex flex-col py-6 px-4 max-w-3xl w-full mx-auto space-y-6">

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
                        if (isSpeaking) stopSpeaking();
                        else speak(`${displayedCaso.titulo}. ${displayedCaso.descripcion}`);
                      }}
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

              {!feedback && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {(["ilegal", "legal", "depende"] as const).map((opcion) => {
                    const labels = { ilegal: "SÍ ES FALTA", legal: "NO ES FALTA", depende: "DEPENDE" };
                    const colors = {
                      ilegal: "bg-destructive hover:bg-destructive/90 text-destructive-foreground",
                      legal: "bg-success hover:bg-success/90 text-success-foreground",
                      depende: "bg-warning hover:bg-warning/90 text-warning-foreground",
                    };
                    return (
                      <motion.div
                        key={opcion}
                        whileHover={{ y: -4, scale: 1.02 }}
                        whileTap={{ scale: 0.97 }}
                      >
                        <Button
                          onClick={() => handleAnswer(opcion)}
                          disabled={isSubmitting}
                          className={`w-full h-20 text-lg font-display font-bold rounded-xl shadow-sm ${colors[opcion]}`}
                        >
                          {labels[opcion]}
                        </Button>
                      </motion.div>
                    );
                  })}
                </div>
              )}

              {feedback && (
                <motion.div
                  className={cn(
                    "p-6 md:p-8 rounded-2xl border-2 space-y-6",
                    feedback.correcto
                      ? "bg-success/10 border-success text-success-foreground"
                      : "bg-destructive/10 border-destructive text-destructive-foreground"
                  )}
                  initial={{ opacity: 0, y: 20, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ type: "spring", stiffness: 200, damping: 20 }}
                >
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

                  <div className="bg-background/60 rounded-xl p-4 border">
                    <BotonesCompartir caso={displayedCaso} feedback={feedback} />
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
                </motion.div>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
