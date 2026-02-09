import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../config/supabase';
import { Tamagotchi, StatAction } from '../types';
import { STAT_CHANGES } from '../utils/constants';
import { BASE_POINTS_PER_DOSE, DOSE_PENALTY } from '../utils/rewards';
import { clampStat, getSupabaseErrorMessage } from '../utils/helpers';
import { getStreakFromDoses } from '../utils/doseStreak';
import * as medicationStorage from '../services/medicationStorage';
import { RealtimeChannel } from '@supabase/supabase-js';

export const useTamagotchi = (userId: string | null) => {
  const [tamagotchi, setTamagotchi] = useState<Tamagotchi | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [channel, setChannel] = useState<RealtimeChannel | null>(null);

  // Fetch tamagotchi from database
  const fetchTamagotchi = useCallback(async () => {
    if (!userId) {
      setTamagotchi(null);
      setLoading(false);
      return;
    }

    try {
      setError(null);
      const { data, error: fetchError } = await supabase
        .from('tamagotchis')
        .select('*')
        .eq('user_id', userId)
        .eq('is_alive', true)
        .maybeSingle();

      if (fetchError) {
        console.error('Error fetching tamagotchi:', fetchError);
        setError(getSupabaseErrorMessage(fetchError));
        setTamagotchi(null);
      } else if (data) {
        setTamagotchi(data as Tamagotchi);
      } else {
        setTamagotchi(null);
      }
    } catch (err: any) {
      console.error('Error in fetchTamagotchi:', err);
      setError(getSupabaseErrorMessage(err));
      setTamagotchi(null);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchTamagotchi();

    // Set up real-time subscription for this user's tamagotchi
    if (!userId) {
      return;
    }

    const realtimeChannel = supabase
      .channel(`tamagotchi:${userId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'tamagotchis',
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          console.log('Real-time update received:', payload);
          // Refetch tamagotchi when changes occur
          fetchTamagotchi();
        }
      )
      .subscribe();

    setChannel(realtimeChannel);

    return () => {
      if (realtimeChannel) {
        supabase.removeChannel(realtimeChannel);
      }
    };
  }, [userId, fetchTamagotchi]);

  const createTamagotchi = async (name: string, avatar: string): Promise<void> => {
    if (!userId) throw new Error('User not authenticated');

    try {
      setError(null);
      const { data, error: createError } = await supabase
        .from('tamagotchis')
        .insert({
          user_id: userId,
          name,
          avatar,
          health: 100,
          hunger: 50,
          happiness: 50,
          total_interactions_this_week: 0,
          total_points: 0,
          medication_streak: 0,
          is_alive: true,
        })
        .select()
        .single();

      if (createError) {
        const errorMessage = getSupabaseErrorMessage(createError);
        setError(errorMessage);
        throw new Error(errorMessage);
      }

      if (data) {
        setTamagotchi(data as Tamagotchi);
      }
    } catch (err: any) {
      const errorMessage = err.message || getSupabaseErrorMessage(err);
      setError(errorMessage);
      throw new Error(errorMessage);
    }
  };

  const performAction = async (action: StatAction): Promise<void> => {
    if (!tamagotchi || !userId) throw new Error('No tamagotchi found');

    try {
      setError(null);
      const changes = STAT_CHANGES[action];

      // Health: keep 0-100 for tamagotchi wellbeing
      const newHealth = clampStat(tamagotchi.health + changes.health);

      // Total points: cumulative, no cap (used for levels)
      const currentPoints = tamagotchi.total_points ?? 0;
      const pointsToAdd = Math.max(0, changes.health); // only add positive health changes as points
      const newTotalPoints = currentPoints + pointsToAdd;

      // Streak: no cap
      const newStreak = tamagotchi.total_interactions_this_week + 1;

      const updatedStats = {
        health: newHealth,
        hunger: clampStat(tamagotchi.hunger + changes.hunger),
        happiness: clampStat(tamagotchi.happiness + changes.happiness),
        last_interaction_time: new Date().toISOString(),
        total_interactions_this_week: newStreak,
        total_points: newTotalPoints,
      };

      // Optimistically update local state for better UX
      setTamagotchi({
        ...tamagotchi,
        ...updatedStats,
      });

      const { data, error: updateError } = await supabase
        .from('tamagotchis')
        .update(updatedStats)
        .eq('id', tamagotchi.id)
        .select()
        .single();

      if (updateError) {
        // Revert optimistic update on error
        setTamagotchi(tamagotchi);
        const errorMessage = getSupabaseErrorMessage(updateError);
        setError(errorMessage);
        throw new Error(errorMessage);
      }

      // Update with server response to ensure consistency
      if (data) {
        setTamagotchi(data as Tamagotchi);
      }
    } catch (err: any) {
      const errorMessage = err.message || getSupabaseErrorMessage(err);
      setError(errorMessage);
      throw new Error(errorMessage);
    }
  };

  /**
   * Add points for logging a dose. Points = BASE_POINTS_PER_DOSE * max(1, streak) * count.
   * At 0 streak you still get the default base points; streak multiplies from there.
   * Returns the points added for the celebration display.
   */
  const addPointsForDose = async (count: number = 1): Promise<number> => {
    if (!tamagotchi || !userId) return 0;

    const doseLogs = await medicationStorage.getDoseLogs(userId);
    const streak = getStreakFromDoses(doseLogs);
    const pointsToAdd = BASE_POINTS_PER_DOSE * Math.max(1, streak) * count;
    const currentPoints = tamagotchi.total_points ?? 0;
    const newTotalPoints = currentPoints + pointsToAdd;
    const newHealth = clampStat(tamagotchi.health + 5); // small health boost

    const updatedStats = {
      health: newHealth,
      happiness: clampStat(tamagotchi.happiness + 2),
      last_interaction_time: new Date().toISOString(),
      total_points: newTotalPoints,
    };

    try {
      setTamagotchi({ ...tamagotchi, ...updatedStats });
      const { data, error: updateError } = await supabase
        .from('tamagotchis')
        .update(updatedStats)
        .eq('id', tamagotchi.id)
        .select()
        .single();

      if (updateError) {
        setTamagotchi(tamagotchi);
        throw new Error(getSupabaseErrorMessage(updateError));
      }
      if (data) setTamagotchi(data as Tamagotchi);
      return pointsToAdd;
    } catch (err: any) {
      setTamagotchi(tamagotchi);
      throw err;
    }
  };

  /**
   * Apply penalty for unscheduled dose or overdose: deduct points and reset streak.
   */
  const applyDosePenalty = useCallback(async () => {
    if (!tamagotchi || !userId) return;
    const currentPoints = Math.max(0, tamagotchi.total_points ?? 0);
    const newTotalPoints = Math.max(0, currentPoints - DOSE_PENALTY);
    try {
      const { data, error } = await supabase
        .from('tamagotchis')
        .update({
          total_points: newTotalPoints,
          medication_streak: 0,
        })
        .eq('id', tamagotchi.id)
        .select()
        .single();
      if (error) {
        console.error('applyDosePenalty error:', error);
        return;
      }
      if (data) setTamagotchi(data as Tamagotchi);
    } catch (err) {
      console.error('applyDosePenalty error:', err);
    }
  }, [tamagotchi, userId]);

  /**
   * Update medication_streak in the database. Called when dose logs change
   * (e.g. after logging a dose, or on app open to reset if streak was broken).
   */
  const updateMedicationStreak = useCallback(
    async (streak: number) => {
      if (!tamagotchi || !userId) return;
      const value = Math.max(0, Math.floor(streak));
      try {
        const { data, error: updateError } = await supabase
          .from('tamagotchis')
          .update({ medication_streak: value })
          .eq('id', tamagotchi.id)
          .select()
          .single();

        if (updateError) {
          console.error('Error updating medication_streak:', updateError);
          return;
        }
        if (data) setTamagotchi(data as Tamagotchi);
      } catch (err: any) {
        console.error('updateMedicationStreak error:', err);
      }
    },
    [tamagotchi, userId]
  );

  const renameTamagotchi = async (newName: string): Promise<void> => {
    if (!tamagotchi) throw new Error('No tamagotchi found');

    try {
      setError(null);

      // Optimistically update local state
      const previousName = tamagotchi.name;
      setTamagotchi({ ...tamagotchi, name: newName });

      const { data, error: updateError } = await supabase
        .from('tamagotchis')
        .update({ name: newName })
        .eq('id', tamagotchi.id)
        .select()
        .single();

      if (updateError) {
        // Revert optimistic update on error
        setTamagotchi({ ...tamagotchi, name: previousName });
        const errorMessage = getSupabaseErrorMessage(updateError);
        setError(errorMessage);
        throw new Error(errorMessage);
      }

      // Update with server response
      if (data) {
        setTamagotchi(data as Tamagotchi);
      }
    } catch (err: any) {
      const errorMessage = err.message || getSupabaseErrorMessage(err);
      setError(errorMessage);
      throw new Error(errorMessage);
    }
  };

  return {
    tamagotchi,
    loading,
    error,
    createTamagotchi,
    performAction,
    renameTamagotchi,
    addPointsForDose,
    applyDosePenalty,
    updateMedicationStreak,
  };
};
