import React, { createContext, useContext, useState, useCallback, type ReactNode } from 'react';
import { DoseLoggedCelebration } from '../components/DoseLoggedCelebration';
import { DosePenaltyOverlay } from '../components/DosePenaltyOverlay';

export type DosePenaltyReason = 'overdose' | 'not_scheduled';

type DoseCelebrationContextValue = {
  showDoseCelebration: (pointsAwarded: number) => void;
  showDosePenalty: (reason: DosePenaltyReason) => void;
};

const DoseCelebrationContext = createContext<DoseCelebrationContextValue | null>(null);

export function DoseCelebrationProvider({ children }: { children: ReactNode }) {
  const [visible, setVisible] = useState(false);
  const [points, setPoints] = useState(0);
  const [penaltyVisible, setPenaltyVisible] = useState(false);
  const [penaltyReason, setPenaltyReason] = useState<DosePenaltyReason>('overdose');

  const showDoseCelebration = useCallback((pointsAwarded: number) => {
    setPoints(pointsAwarded);
    setVisible(true);
  }, []);

  const showDosePenalty = useCallback((reason: DosePenaltyReason) => {
    setPenaltyReason(reason);
    setPenaltyVisible(true);
  }, []);

  const handleComplete = useCallback(() => {
    setVisible(false);
  }, []);

  const handlePenaltyComplete = useCallback(() => {
    setPenaltyVisible(false);
  }, []);

  return (
    <DoseCelebrationContext.Provider value={{ showDoseCelebration, showDosePenalty }}>
      {children}
      <DoseLoggedCelebration
        visible={visible}
        pointsAwarded={points}
        onComplete={handleComplete}
      />
      <DosePenaltyOverlay
        visible={penaltyVisible}
        reason={penaltyReason}
        onComplete={handlePenaltyComplete}
      />
    </DoseCelebrationContext.Provider>
  );
}

export function useDoseCelebration(): DoseCelebrationContextValue {
  const ctx = useContext(DoseCelebrationContext);
  if (!ctx) throw new Error('useDoseCelebration must be used within DoseCelebrationProvider');
  return ctx;
}
