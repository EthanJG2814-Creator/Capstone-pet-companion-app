import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSequence,
  withDelay,
  runOnJS,
  Easing,
} from 'react-native-reanimated';
import { useTheme } from '../contexts/ThemeContext';
import { COLORS } from '../utils/constants';

const TOTAL_DURATION = 2500;
const FADE_IN_DURATION = 200;
const FADE_OUT_DURATION = 250;

type PenaltyReason = 'overdose' | 'not_scheduled';

interface DosePenaltyOverlayProps {
  visible: boolean;
  reason: PenaltyReason;
  onComplete: () => void;
}

export const DosePenaltyOverlay: React.FC<DosePenaltyOverlayProps> = ({
  visible,
  reason,
  onComplete,
}) => {
  const { isDark } = useTheme();
  const overlayOpacity = useSharedValue(0);
  const cardScale = useSharedValue(0.5);
  const emojiScale = useSharedValue(0.5);
  const emojiOpacity = useSharedValue(0);
  const textOpacity = useSharedValue(0);
  const shakeX = useSharedValue(0);

  const emojiAnimatedStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: emojiScale.value },
      { translateX: shakeX.value },
    ],
    opacity: emojiOpacity.value,
  }));

  const cardAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: cardScale.value }],
  }));

  const overlayAnimatedStyle = useAnimatedStyle(() => ({
    opacity: overlayOpacity.value,
  }));

  const textAnimatedStyle = useAnimatedStyle(() => ({
    opacity: textOpacity.value,
  }));

  useEffect(() => {
    if (!visible) return;

    const finish = () => {
      overlayOpacity.value = withTiming(0, { duration: FADE_OUT_DURATION }, () => {
        runOnJS(onComplete)();
      });
    };

    overlayOpacity.value = withTiming(1, { duration: FADE_IN_DURATION });
    cardScale.value = withTiming(1, { duration: 350, easing: Easing.out(Easing.back(1.2)) });
    emojiScale.value = withSequence(
      withTiming(1.1, { duration: 300, easing: Easing.out(Easing.ease) }),
      withTiming(1, { duration: 150 })
    );
    emojiOpacity.value = withTiming(1, { duration: FADE_IN_DURATION });
    textOpacity.value = withDelay(300, withTiming(1, { duration: 250 }));

    // Shake animation for emphasis
    shakeX.value = withSequence(
      withDelay(400, withTiming(8, { duration: 50 })),
      withTiming(-8, { duration: 50 }),
      withTiming(8, { duration: 50 }),
      withTiming(-6, { duration: 50 }),
      withTiming(0, { duration: 50 })
    );

    const timer = setTimeout(finish, TOTAL_DURATION);
    return () => clearTimeout(timer);
  }, [visible, reason, onComplete]);

  if (!visible) return null;

  const isOverdose = reason === 'overdose';
  const emoji = isOverdose ? '💀' : '😢';
  const title = isOverdose ? 'You overdose' : 'Wrong day';
  const subtext = isOverdose
    ? '-10 points • Streak reset'
    : '-10 points • Streak reset';

  const cardBg = isOverdose ? '#450a0a' : '#422006';
  const cardBgDark = isOverdose ? '#7f1d1d' : '#713f12';
  const titleColor = isOverdose ? '#fca5a5' : '#fcd34d';

  return (
    <Animated.View style={[styles.overlay, overlayAnimatedStyle]} pointerEvents="box-only">
      <Pressable style={StyleSheet.absoluteFill} onPress={() => {}}>
        <View style={[styles.dim, { backgroundColor: COLORS.modalOverlay }]} />
        <View style={styles.center}>
          <Animated.View
            style={[
              styles.card,
              { backgroundColor: isDark ? cardBgDark : cardBg },
              cardAnimatedStyle,
            ]}
          >
            <Animated.View style={[styles.emojiWrap, emojiAnimatedStyle]}>
              <Text style={styles.emoji}>{emoji}</Text>
            </Animated.View>
            <Animated.View style={[styles.textWrap, textAnimatedStyle]}>
              <Text style={[styles.title, { color: titleColor }]}>{title}</Text>
              <Text style={styles.subtext}>{subtext}</Text>
            </Animated.View>
          </Animated.View>
        </View>
      </Pressable>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 10000,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dim: {
    ...StyleSheet.absoluteFillObject,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  card: {
    borderRadius: 24,
    padding: 32,
    alignItems: 'center',
    minWidth: 260,
  },
  emojiWrap: {
    marginBottom: 16,
  },
  emoji: {
    fontSize: 72,
  },
  textWrap: {
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 8,
  },
  subtext: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
  },
});
