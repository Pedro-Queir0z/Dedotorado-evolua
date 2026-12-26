import { useState } from 'react';
import {
  Platform,
  StyleSheet,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';

import { colors, fonts, radius } from '@/theme';
import { AppText } from './AppText';
import { Mci, type IconName } from './Icon';

export interface TextFieldProps extends Omit<TextInputProps, 'style'> {
  label?: string;
  error?: string;
  suffix?: string;
  leftIcon?: IconName;
  containerStyle?: StyleProp<ViewStyle>;
  inputStyle?: StyleProp<TextStyle>;
  boxStyle?: StyleProp<ViewStyle>;
}

export function TextField({
  label,
  error,
  suffix,
  leftIcon,
  containerStyle,
  inputStyle,
  boxStyle,
  multiline,
  onFocus,
  onBlur,
  ...rest
}: TextFieldProps) {
  const [focused, setFocused] = useState(false);
  const hasError = Boolean(error);

  return (
    <View style={[styles.wrapper, containerStyle]}>
      {label ? (
        <AppText variant="label" color={hasError ? colors.danger : colors.textSecondary} style={styles.label}>
          {label}
        </AppText>
      ) : null}
      <View
        style={[
          styles.box,
          multiline ? styles.boxMultiline : null,
          focused ? styles.boxFocused : null,
          hasError ? styles.boxError : null,
          boxStyle,
        ]}
      >
        {leftIcon ? <Mci name={leftIcon} size={18} color={focused ? colors.lime : colors.textMuted} /> : null}
        <TextInput
          {...rest}
          multiline={multiline}
          placeholderTextColor={colors.textMuted}
          selectionColor={colors.lime}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          style={[
            styles.input,
            multiline ? styles.inputMultiline : null,
            Platform.OS === 'web' ? ({ outlineStyle: 'none' } as unknown as TextStyle) : null,
            inputStyle,
          ]}
        />
        {suffix ? (
          <AppText variant="captionMedium" color={focused ? colors.textSecondary : colors.textMuted} style={styles.suffix}>
            {suffix}
          </AppText>
        ) : null}
      </View>
      {error ? (
        <AppText variant="caption" color={colors.danger} style={styles.error}>
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    gap: 7,
  },
  label: {
    fontSize: 10.5,
  },
  box: {
    minHeight: 52,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.inputBg,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  boxMultiline: {
    minHeight: 92,
    alignItems: 'flex-start',
    paddingVertical: 12,
  },
  boxFocused: {
    borderColor: colors.limeBorder,
    backgroundColor: '#101712',
  },
  boxError: {
    borderColor: colors.dangerBorder,
  },
  input: {
    flex: 1,
    minWidth: 0,
    color: colors.text,
    fontFamily: fonts.regular,
    fontSize: 15,
    lineHeight: 20,
    paddingVertical: 0,
    paddingHorizontal: 0,
    minHeight: 50,
  },
  inputMultiline: {
    minHeight: 66,
    textAlignVertical: 'top',
    paddingTop: 0,
  },
  suffix: {
    fontSize: 13,
  },
  error: {
    marginTop: -1,
  },
});
