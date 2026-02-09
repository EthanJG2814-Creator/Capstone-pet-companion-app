import React, { useEffect, useState } from 'react';
import { View, Image, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
  Easing,
} from 'react-native-reanimated';

// Sprite sheet: try 8 cols x 4 rows first (landscape); fallback 4x8 (portrait)
// Idle: frames 0-1 (front facing with hat)
const IDLE_FRAMES = [0, 1];
const FRAME_DURATION_MS = 500;

interface PetSpriteProps {
  size?: number;
}

export const PetSprite: React.FC<PetSpriteProps> = ({ size = 160 }) => {
  const frameIndex = useSharedValue(0);
  const [layout, setLayout] = useState<{
    cols: number;
    rows: number;
    frameW: number;
    frameH: number;
  } | null>(null);

  useEffect(() => {
    const img = Image.resolveAssetSource(require('../../assets/Pets/Goldie_Dog_V3.png'));
    const width = img?.width ?? 256;
    const height = img?.height ?? 128;
    // Infer grid: landscape = 8x4, portrait = 4x8
    const isLandscape = width >= height;
    const cols = isLandscape ? 8 : 4;
    const rows = isLandscape ? 4 : 8;
    setLayout({
      cols,
      rows,
      frameW: width / cols,
      frameH: height / rows,
    });
  }, []);

  useEffect(() => {
    frameIndex.value = withRepeat(
      withSequence(
        withTiming(1, { duration: FRAME_DURATION_MS, easing: Easing.linear }),
        withTiming(0, { duration: FRAME_DURATION_MS, easing: Easing.linear })
      ),
      -1,
      false
    );
  }, []);

  const scale = layout ? size / layout.frameH : 1;
  const cols = layout?.cols ?? 8;
  const frameW = layout?.frameW ?? 32;
  const frameH = layout?.frameH ?? 32;

  const animatedStyle = useAnimatedStyle(() => {
    'worklet';
    const idx = Math.round(frameIndex.value) % IDLE_FRAMES.length;
    const frame = IDLE_FRAMES[idx];
    const col = frame % cols;
    const row = Math.floor(frame / cols);
    return {
      transform: [
        { translateX: -col * frameW * scale },
        { translateY: -row * frameH * scale },
      ],
    };
  }, [cols, frameW, frameH, scale]);

  const clipW = frameW * scale;
  const clipH = frameH * scale;
  const imgW = cols * frameW * scale;
  const imgH = (layout?.rows ?? 4) * frameH * scale;

  if (!layout) {
    return <View style={[styles.container, { width: size, height: size }]} />;
  }

  return (
    <View style={[styles.container, { width: size, height: size, overflow: 'hidden' }]}>
      <View style={[styles.frameClip, { width: clipW, height: clipH }]}>
        <Animated.Image
          source={require('../../assets/Pets/Goldie_Dog_V3.png')}
          style={[
            { width: imgW, height: imgH },
            animatedStyle,
          ]}
          resizeMode="stretch"
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  frameClip: {
    overflow: 'hidden',
  },
});
