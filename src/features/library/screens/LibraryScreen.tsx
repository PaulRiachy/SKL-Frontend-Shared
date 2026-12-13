// #29 Library (spec-screens #29, prototype S `library` @1984). Digital books only in v1: the prototype's
// "Borrowed" tab and Renew are dropped (spec "Decided"). Each book is a card: a book tile, the title, the author
// line ("Antoine de Saint-Exupéry · e-book"), Read; it opens in the Material viewer (`library.viewer`, as a PDF).
// Save offline works like class materials. Students only (the endpoint answers 403 to parents).
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useNavigation, type NavigationProp, type ParamListBase } from '@react-navigation/native';
import type { Library, LibraryBook } from '../../../api/types/library';
import { useAuth } from '../../../auth/AuthProvider';
import { Screen } from '../../../components/layout/Screen';
import { Icon } from '../../../components/primitives/Icon';
import { IconButton } from '../../../components/primitives/IconButton';
import { StatusBadge } from '../../../components/primitives/StatusBadge';
import { Text } from '../../../components/primitives/Text';
import { usePressFeedback } from '../../../components/primitives/usePressFeedback';
import { useLargeText } from '../../../hooks/useLargeText';
import { useOfflineFile } from '../../../services/offlineFiles';
import { useTheme } from '../../../theme';
import { useSaveOffline } from '../../materials/components/MaterialRowItem';
import { openViewer, type ViewerItem } from '../../materials/viewerRoute';
import { useLibrary } from '../api';

function BookCard({ book, onOpen }: { book: LibraryBook; onOpen: () => void }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const pressFeedback = usePressFeedback();
  const offline = useOfflineFile(book.fileId);
  const save = useSaveOffline();
  const subtitle = `${book.author} · ${t('library.ebook')}`;
  const saved = offline.status === 'saved';
  const large = useLargeText();
  const read = <StatusBadge label={t('library.read')} tone="info" size="S" />;
  return (
    <View style={[styles.row, { gap: theme.space[2], padding: theme.space[3], borderRadius: theme.radius.card, backgroundColor: theme.colors.surface }, theme.elevation.card]}>
      <Pressable
        onPress={onOpen}
        accessibilityRole="button"
        accessibilityLabel={[book.title, subtitle, saved ? t('materials.savedOffline') : undefined].filter(Boolean).join(', ')}
        accessibilityHint={t('library.readHint')}
        testID={`library.book.${book.bookId}`}
        style={({ pressed }) => [styles.row, styles.fill, { gap: theme.space[3], minHeight: theme.layout.listRowMinHeight }, pressFeedback(pressed)]}
      >
        <View style={[styles.center, { width: theme.layout.avatar[40], height: theme.layout.avatar[48] + theme.space[1], borderRadius: theme.radius.badge, backgroundColor: theme.colors.accentSoft }]}>
          <Icon name="book" color="accent" />
        </View>
        <View style={[styles.fill, { gap: theme.space[1] }]}>
          <Text variant="body" weight={800}>
            {book.title}
          </Text>
          <Text variant="caption" color="textMuted">
            {subtitle}
          </Text>
          {saved ? (
            <Text variant="caption" weight={700} color="successOn" testID={`library.book.${book.bookId}.saved`}>
              {t('materials.savedOffline')}
            </Text>
          ) : null}
          {large ? <View style={styles.row}>{read}</View> : null}
        </View>
        {large ? null : read}
      </Pressable>
      {saved ? null : (
        <IconButton
          icon="download"
          variant="plain"
          disabled={offline.status === 'downloading'}
          onPress={() => save(book.fileId)}
          accessibilityLabel={t('materials.downloadName', { title: book.title })}
          testID={`library.book.${book.bookId}.download`}
        />
      )}
    </View>
  );
}

export function LibraryScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const { user } = useAuth();
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const library = useLibrary(user?.studentId);

  return (
    <Screen
      testID="library"
      header={{ title: t('library.title'), subtitle: t('library.subtitle') }}
      query={library}
      isEmpty={(d: Library) => d.digital.length === 0}
      empty={{ icon: 'library', title: t('library.emptyTitle'), message: t('library.emptyBody') }}
      skeleton={{ variant: 'list', count: 3 }}
    >
      {(d: Library) => {
        const items: ViewerItem[] = d.digital.map(b => ({ fileId: b.fileId, title: b.title, kind: 'pdf' }));
        return (
          <View style={{ gap: theme.space[3] }}>
            {d.digital.map((book, i) => (
              <BookCard key={book.bookId} book={book} onOpen={() => openViewer(navigation, 'library', items, i)} />
            ))}
          </View>
        );
      }}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  fill: { flex: 1, minWidth: 0 },
  center: { alignItems: 'center', justifyContent: 'center' },
});
