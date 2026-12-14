// The picture of a parent's signature (agenda page #22, View signature #24): dark ink on a white box in both modes, a
// skeleton until the link is there, an inline error with Retry when the link or the picture fails.
import React, { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../../theme';
import { ErrorState } from '../../feedback/ErrorState';
import { SkeletonBone } from '../../feedback/Skeleton';

export interface SignatureImageProps {
  signer: string;
  /** Resolved link (GET /files/{id}). */
  uri?: string;
  error?: unknown;
  onRetry?: () => void;
  /** Default `layout.signatureHeight`. */
  height?: number;
  testID: string;
}

export function SignatureImage({ signer, uri, error, onRetry, height, testID }: SignatureImageProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const tall = height ?? theme.layout.signatureHeight;
  // The link can be good and the picture still not load (expired, offline).
  const [brokenUri, setBrokenUri] = useState<string | undefined>();
  const broken = !!uri && brokenUri === uri;

  if (broken || (error && !uri)) {
    return (
      <ErrorState
        compact
        error={error}
        onRetry={() => {
          setBrokenUri(undefined);
          onRetry?.();
        }}
        testID={`${testID}.imageError`}
      />
    );
  }
  return (
    <View
      style={[
        styles.box,
        {
          height: tall,
          borderRadius: theme.radius.input,
          borderWidth: theme.layout.hairline,
          borderColor: theme.colors.border,
          backgroundColor: theme.colors.paper,
        },
      ]}
    >
      {uri ? (
        <Image
          testID={`${testID}.image`}
          source={{ uri }}
          resizeMode="contain"
          onError={() => setBrokenUri(uri)}
          style={styles.image}
          accessibilityRole="image"
          accessibilityLabel={t('agenda.signatureImage', { name: signer })}
        />
      ) : (
        <SkeletonBone height={tall} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // `paper` (white in both modes): the signature ink is dark (prototype `.ag-sig` image box is white).
  box: { overflow: 'hidden', justifyContent: 'center' },
  image: { width: '100%', height: '100%' },
});
