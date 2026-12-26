import { StyleSheet, Text, View } from 'react-native';

import { colors, fonts } from '@/theme';

export function BrandMark({ size = 36 }: { size?: number }) {
  const barWidth = Math.round(size * 0.115);
  const heights = [size * 0.22, size * 0.4, size * 0.6];
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.3,
        backgroundColor: colors.lime,
        flexDirection: 'row',
        alignItems: 'flex-end',
        justifyContent: 'center',
        gap: size * 0.08,
        paddingBottom: size * 0.21,
      }}
    >
      {heights.map((height, index) => (
        <View
          key={index}
          style={{
            width: barWidth,
            height,
            borderRadius: barWidth / 2,
            backgroundColor: colors.onAccent,
          }}
        />
      ))}
    </View>
  );
}

export function BrandLockup({ size = 32, showWordmark = true }: { size?: number; showWordmark?: boolean }) {
  return (
    <View style={styles.lockup}>
      <BrandMark size={size} />
      {showWordmark ? (
        <Text
          style={[
            styles.wordmark,
            { fontSize: size * 0.62, lineHeight: size * 0.78 },
          ]}
        >
          evolua<Text style={{ color: colors.lime }}>.</Text>
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  lockup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  wordmark: {
    color: colors.text,
    fontFamily: fonts.display,
    letterSpacing: -0.8,
  },
});
