import { createContext, useContext, useState, useEffect, ReactNode } from "react";

export interface RespuestaDetalle {
  casoId: number;
  categoria: string | null;
  correcto: boolean;
  ts: number;
}

interface GameState {
  score: number;
  answeredIds: number[];
  historial: RespuestaDetalle[];
  addScore: (points: number) => void;
  markAnswered: (id: number) => void;
  addRespuesta: (casoId: number, categoria: string | null, correcto: boolean) => void;
  resetGame: () => void;
}

const GameContext = createContext<GameState | undefined>(undefined);

export function GameProvider({ children }: { children: ReactNode }) {
  const [score, setScore] = useState(() => {
    const saved = localStorage.getItem("es-legal-score");
    return saved ? parseInt(saved, 10) : 0;
  });

  const [answeredIds, setAnsweredIds] = useState<number[]>(() => {
    const saved = localStorage.getItem("es-legal-answered");
    return saved ? JSON.parse(saved) : [];
  });

  const [historial, setHistorial] = useState<RespuestaDetalle[]>(() => {
    try {
      return JSON.parse(localStorage.getItem("es-legal-historial") ?? "[]");
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem("es-legal-score", score.toString());
  }, [score]);

  useEffect(() => {
    localStorage.setItem("es-legal-answered", JSON.stringify(answeredIds));
  }, [answeredIds]);

  useEffect(() => {
    localStorage.setItem("es-legal-historial", JSON.stringify(historial));
  }, [historial]);

  const addScore = (points: number) => setScore((s) => s + points);

  const markAnswered = (id: number) => {
    setAnsweredIds((prev) => {
      if (prev.includes(id)) return prev;
      return [...prev, id];
    });
  };

  const addRespuesta = (casoId: number, categoria: string | null, correcto: boolean) => {
    setHistorial((prev) => [...prev, { casoId, categoria, correcto, ts: Date.now() }]);
  };

  const resetGame = () => {
    setScore(0);
    setAnsweredIds([]);
    setHistorial([]);
  };

  return (
    <GameContext.Provider value={{ score, answeredIds, historial, addScore, markAnswered, addRespuesta, resetGame }}>
      {children}
    </GameContext.Provider>
  );
}

export function useGame() {
  const context = useContext(GameContext);
  if (context === undefined) {
    throw new Error("useGame must be used within a GameProvider");
  }
  return context;
}
