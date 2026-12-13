// The viewer's zoom row (prototype PDF/board toolbars): Zoom out · 100% · Zoom in · Fit, then an end slot
// (the PDF page counter). Zoom percentages are LTR digits.
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Button } from '../../../components/primitives/Button';
import { IconButton } from '../../../components/primitives/IconButton';
import { Text } from '../../../components/primitives/Text';
import { isoLTR } from '../../../i18n/isoLTR';
import { useTheme } from '../../../theme';

export interface ZoomToolbarProps {
  zoom: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFit: () => void;
  canZoomIn: boolean;
  canZoomOut: boolean;
  end?: React.ReactNode;
  testID?: string;
}

export function ZoomToolbar({ zoom, onZoomIn, onZoomOut, onFit, canZoomIn, canZoomOut, end, testID = 'viewer.zoom' }: ZoomToolbarProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  return (
    <View style={[styles.row, { gap: theme.space[1], paddingHorizontal: theme.space[2], backgroundColor: theme.colors.surface }]} testID={testID}>
      <IconButton icon="zoom-out" variant="plain" disabled={!canZoomOut} onPress={onZoomOut} accessibilityLabel={t('viewer.zoomOut')} testID={`${testID}.out`} />
      <Text variant="caption" weight={700} tabular accessibilityLiveRegion="polite" testID={`${testID}.value`}>
        {isoLTR(`${Math.round(zoom * 100)}%`)}
      </Text>
      <IconButton icon="zoom-in" variant="plain" disabled={!canZoomIn} onPress={onZoomIn} accessibilityLabel={t('viewer.zoomIn')} testID={`${testID}.in`} />
      <Button label={t('viewer.fit')} variant="secondary" fullWidth={false} onPress={onFit} testID={`${testID}.fit`} />
      <View style={styles.fill} />
      {end}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' },
  fill: { flex: 1 },
});
