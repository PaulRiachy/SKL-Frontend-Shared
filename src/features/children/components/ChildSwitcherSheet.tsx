// #39 Child switcher (spec-screens #39, prototype P `switchChild` @3124): a sheet with one ChildCard (C07) per
// linked child. Opened from the Home identity card, the Home "Children" tile and the drawer.
import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { EmptyState } from '../../../components/feedback/EmptyState';
import { ErrorState } from '../../../components/feedback/ErrorState';
import { Skeleton } from '../../../components/feedback/Skeleton';
import { ChildCard } from '../../../components/navigation/ChildCard';
import { BottomSheet } from '../../../components/overlays/BottomSheet';
import { Text } from '../../../components/primitives/Text';
import { useActiveChild } from '../../../hooks/useActiveChild';
import { useDelayedFlag } from '../../../hooks/useDelayedFlag';
import { useTheme } from '../../../theme';

export interface ChildSwitcherSheetProps {
  visible: boolean;
  onClose: () => void;
  testID?: string;
}

export function ChildSwitcherSheet({ visible, onClose, testID = 'childSwitcher' }: ChildSwitcherSheetProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { children, query, studentId, setActiveChild } = useActiveChild();
  const showSkeleton = useDelayedFlag(visible && !query?.data && !query?.isError);

  let body: React.ReactNode;
  if (!query?.data) {
    body = query?.isError ? (
      <ErrorState
        compact
        error={query.error}
        onRetry={() => {
          query.refetch();
        }}
        retrying={query.isFetching}
        testID={`${testID}.error`}
      />
    ) : showSkeleton ? (
      <Skeleton variant="card" count={2} testID={`${testID}.skeleton`} />
    ) : null;
  } else if (children.length === 0) {
    body = (
      <EmptyState
        icon="users"
        title={t('home.parent.noChildrenTitle')}
        message={t('home.parent.noChildrenBody')}
        testID={`${testID}.empty`}
      />
    );
  } else {
    body = (
      <>
        <Text variant="bodySmall" color="textMuted" testID={`${testID}.count`}>
          {t('home.child.linked', { count: children.length })}
        </Text>
        <View accessibilityRole="radiogroup" style={{ gap: theme.space[3] }}>
          {children.map(c => (
            <ChildCard
              key={c.studentId}
              child={c}
              selected={c.studentId === studentId}
              onPress={() => {
                onClose();
                setActiveChild(c.studentId);
              }}
              testID={`${testID}.${c.studentId}`}
            />
          ))}
        </View>
      </>
    );
  }

  return (
    <BottomSheet visible={visible} onClose={onClose} title={t('home.child.switchTitle')} testID={testID}>
      <View style={{ gap: theme.space[3] }}>{body}</View>
    </BottomSheet>
  );
}
