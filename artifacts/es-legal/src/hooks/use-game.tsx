import { createContext, useContext, useState, useEffect, ReactNode } from "react";

interface GameState {
  score: number;
  answeredIds: number[];
  addScore: (points: number) => void;
  markAnswered: (id: number) => void;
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

  useEffect(() => {
    localStorage.setItem("es-legal-score", score.toString());
  }, [score]);

  useEffect(() => {
    localStorage.setItem("es-legal-answered", JSON.stringify(answeredIds));
  }, [answeredIds]);

  const addScore = (points: number) => setScore((s) => s + points);
  const markAnswered = (id: number) => {
    setAnsweredIds((prev) => {
      if (prev.includes(id)) return prev;
      return [...prev, id];
    });
  };

  const resetGame = () => {
    setScore(0);
    setAnsweredIds([]);
  };

  return (
    <GameContext.Provider value={{ score, answeredIds, addScore, markAnswered, resetGame }}>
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