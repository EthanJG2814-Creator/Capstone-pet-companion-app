import React, { useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, Pressable, Dimensions } from 'react-native';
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

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const TOTAL_DURATION = 2000; // Entire celebration: 2 seconds
const FADE_IN_DURATION = 150;
const PILL_SPIN_DURATION = 1200; // 2 full rotations, then stops
const FADE_OUT_DURATION = 200;

const CONFETTI_COLORS = ['#7B61FF', '#14b8a6', '#f97316', '#22c55e', '#ec4899'];
const CONFETTI_COUNT = 16;

interface DoseLoggedCelebrationProps {
  visible: boolean;
  pointsAwarded: number;
  onComplete: () => void;
}

export const DoseLoggedCelebration: React.FC<DoseLoggedCelebrationProps> = ({
  visible,
  pointsAwarded,
  onComplete,
}) => {
  const { isDark } = useTheme();
  const overlayOpacity = useSharedValue(0);
  const cardScale = useSharedValue(0.5);
  const pillScale = useSharedValue(0.5);
  const pillOpacity = useSharedValue(0);
  const pillRotate = useSharedValue(0);
  const textOpacity = useSharedValue(0);

  const pillAnimatedStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: pillScale.value },
      { rotate: `${pillRotate.value}deg` },
    ],
    opacity: pillOpacity.value,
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
    pillScale.value = withSequence(
      withTiming(1, { duration: 400, easing: Easing.out(Easing.back(1.5)) })
    );
    pillOpacity.value = withTiming(1, { duration: FADE_IN_DURATION });
    // Spin 2 full rotations (720°) over 1.2s, then stop (runs once)
    pillRotate.value = withTiming(720, {
      duration: PILL_SPIN_DURATION,
      easing: Easing.linear,
    });
    cardScale.value = withSequence(
      withTiming(1, { duration: 350, easing: Easing.out(Easing.back(1.2)) })
    );
    textOpacity.value = withDelay(400, withTiming(1, { duration: 250 }));

    const timer = setTimeout(() => {
      finish();
    }, TOTAL_DURATION);

    return () => clearTimeout(timer);
  }, [visible, onComplete]);

  if (!visible) return null;

  return (
    <Animated.View style={[styles.overlay, overlayAnimatedStyle]} pointerEvents="box-only">
      <Pressable style={StyleSheet.absoluteFill} onPress={() => {}}>
        <View style={[styles.dim, { backgroundColor: COLORS.modalOverlay }]} />
        <View style={styles.center}>
          <Animated.View
            style={[
              styles.card,
              isDark && styles.cardDark,
              cardAnimatedStyle,
            ]}
          >
            <Animated.View style={pillAnimatedStyle}>
              <Text style={styles.pillEmoji}>💊</Text>
            </Animated.View>
            <Animated.View style={[styles.textWrap, textAnimatedStyle]}>
              <Text style={[styles.title, isDark && styles.titleDark]}>
                Dose logged!
              </Text>
              <Text style={[styles.points, isDark && styles.pointsDark]}>
                You earned +{pointsAwarded} points
              </Text>
            </Animated.View>
          </Animated.View>
        </View>
        <ConfettiParticles />
      </Pressable>
    </Animated.View>
  );
};

function ConfettiParticles() {
  const particles = useMemo(() => Array.from({ length: CONFETTI_COUNT }, (_, i) => {
    const angle = (i / CONFETTI_COUNT) * 360;
    const dist = 40 + Math.random() * 50;
    const startX = Math.cos((angle * Math.PI) / 180) * dist;
    const startY = Math.sin((angle * Math.PI) / 180) * dist;
    const color = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
    const size = 6 + Math.random() * 8;
    const delay = 100 + Math.random() * 200;
    const fallDistance = 250 + Math.random() * 200;
    const driftX = (Math.random() - 0.5) * 80;
    const rotation = (Math.random() - 0.5) * 720;
    const fallDuration = 1200 + Math.random() * 800;
    return { startX, startY, color, size, delay, fallDistance, driftX, rotation, fallDuration, i };
  }), []);

  return (
    <View style={[StyleSheet.absoluteFill, styles.confettiContainer]} pointerEvents="none">
      {particles.map((p) => (
        <ConfettiDot key={p.i} {...p} />
      ))}
    </View>
  );
}

function ConfettiDot({
  startX,
  startY,
  color,
  size,
  delay,
  fallDistance,
  driftX,
  rotation,
  fallDuration,
}: {
  startX: number;
  startY: number;
  color: string;
  size: number;
  delay: number;
  fallDistance: number;
  driftX: number;
  rotation: number;
  fallDuration: number;
  i: number;
}) {
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(0);
  const translateX = useSharedValue(0);
  const rotate = useSharedValue(0);

  useEffect(() => {
    opacity.value = withDelay(delay, withTiming(1, { duration: 150 }));
    translateY.value = withDelay(delay + 100, withTiming(fallDistance, { duration: fallDuration, easing: Easing.linear }));
    translateX.value = withDelay(delay + 100, withTiming(driftX, { duration: fallDuration, easing: Easing.inOut(Easing.ease) }));
    rotate.value = withDelay(delay + 100, withTiming(rotation, { duration: fallDuration, easing: Easing.linear }));
  }, []);

  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { rotate: `${rotate.value}deg` },
    ],
  }));

  return (
    <Animated.View
      style={[
        styles.confettiDot,
        {
          left: SCREEN_WIDTH / 2 + startX - size / 2,
          top: SCREEN_HEIGHT / 2 - 60 + startY - size / 2,
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
        },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 9999,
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
    backgroundColor: COLORS.cardLight,
    borderRadius: 24,
    padding: 32,
    alignItems: 'center',
    minWidth: 260,
    overflow: 'visible',
  },
  cardDark: {
    backgroundColor: COLORS.cardLightDark,
  },
  pillEmoji: {
    fontSize: 64,
    marginBottom: 16,
  },
  textWrap: {
    alignItems: 'center',
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 8,
  },
  titleDark: {
    color: COLORS.textDark,
  },
  points: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.primary,
  },
  pointsDark: {
    color: COLORS.tamagotchiPurpleLight,
  },
  confettiContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  confettiDot: {
    position: 'absolute',
  },
});
