import React, { useEffect, useRef } from 'react';
import { useMedications } from '../contexts/MedicationsContext';
import { useTamagotchiContext } from '../contexts/TamagotchiContext';
import { getStreakFromDoses } from '../utils/doseStreak';

/**
 * Syncs medication streak from dose logs to tamagotchi.medication_streak in the database.
 * Runs when doseLogs or tamagotchi changes - e.g. after logging a dose, or on app open
 * when the user may have broken their streak (didn't log yesterday).
 */
export const MedicationStreakSync: React.FC = () => {
  const { doseLogs } = useMedications();
  const { tamagotchi, updateMedicationStreak } = useTamagotchiContext();
  const lastSyncedStreak = useRef<number | null>(null);

  useEffect(() => {
    if (!tamagotchi) return;

    const computedStreak = getStreakFromDoses(doseLogs);
    const storedStreak = tamagotchi.medication_streak ?? 0;

    if (computedStreak !== storedStreak && lastSyncedStreak.current !== computedStreak) {
      lastSyncedStreak.current = computedStreak;
      updateMedicationStreak(computedStreak);
    }
  }, [doseLogs, tamagotchi, updateMedicationStreak]);
  // Note: we compare computed vs stored; tamagotchi can be same object reference
  return null;
};
