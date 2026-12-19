// #21 Reply to a conduct note (spec-screens #21, prototype P `replyNote` @3062). Parents: the note, quoted, and a reply of
// up to 1000 characters that goes into the chat with the teacher who wrote it and acknowledges the note (#91). The
// text starts with a polite draft (prototype). Its other draft, "… will bring it tomorrow", hung on the category being
// "Homework"; categories are the server's words, so there is one neutral draft (ADR-033).
import React, { useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { errorMessageKey, isAppError } from '../../../api/errors';
import { CONDUCT_REPLY_MAX, type ConductNote } from '../../../api/types/conduct';
import { categoryLabel } from '../../../components/domain/ConductNoteCard/ConductNoteCard';
import { FeedbackBlock } from '../../../components/domain/FeedbackBlock';
import { Callout } from '../../../components/feedback/Callout';
import { BottomSheet } from '../../../components/overlays/BottomSheet';
import { useToast } from '../../../components/overlays/Toast';
import { Button } from '../../../components/primitives/Button';
import { TextArea } from '../../../components/primitives/TextArea';
import { useLastShown } from '../../../hooks/useLastShown';
import { useMounted } from '../../../hooks/useMounted';
import { useCopyContext } from '../../../hooks/useRole';
import { useLanguage } from '../../../i18n/I18nProvider';
import { useTheme } from '../../../theme';
import { formatDay } from '../../../utils/dates';
import { haptics } from '../../../utils/haptics';
import { useReplyToNote } from '../api';

export interface ReplyNoteSheetProps {
  /** Open when set. */
  note: ConductNote | null;
  /** The child's first name, for the draft. */
  childName: string;
  onClose: () => void;
}

export function ReplyNoteSheet({ note, childName, onClose }: ReplyNoteSheetProps) {
  const { t } = useTranslation();
  // The title stays right while the sheet slides out.
  const shown = useLastShown(note ?? undefined, undefined);
  return (
    <BottomSheet
      visible={!!note}
      onClose={onClose}
      variant="full"
      title={shown ? t('conduct.replyTo', { name: shown.by.name }) : t('conduct.reply')}
      testID="replySheet"
    >
      {note ? <Form key={note.id} note={note} childName={childName} onClose={onClose} /> : null}
    </BottomSheet>
  );
}

function Form({ note, childName, onClose }: { note: ConductNote; childName: string; onClose: () => void }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { language } = useLanguage();
  const copy = useCopyContext();
  const toast = useToast();
  const mounted = useMounted();
  const [text, setText] = useState(() => t('conduct.answer.draft', { name: childName }));
  const [error, setError] = useState<string | undefined>();
  const author = `${note.by.name} · ${formatDay(note.date, language, 'medium')} · ${categoryLabel(note.category)}`;

  const reply = useReplyToNote(note.id, {
    onSuccess: () => {
      haptics.light();
      toast.show({ tone: 'success', message: t('conduct.answer.sent', { name: note.by.name }) });
      if (mounted.current) {
        onClose();
      }
    },
    onError: e => {
      haptics.error();
      // Spec #91: the note can't be answered any more (archived).
      const closed = isAppError(e) && e.status === 409;
      const message = closed ? t('errors.NOTE_CLOSED') : t(errorMessageKey(e), copy);
      if (mounted.current && !closed) {
        setError(message);
        return;
      }
      toast.show({ tone: closed ? 'info' : 'error', message });
      if (mounted.current) {
        onClose();
      }
    },
  });

  const submit = () => {
    if (!text.trim()) {
      haptics.error();
      setError(t('conduct.answer.required'));
      return;
    }
    setError(undefined);
    reply.mutate(text);
  };

  return (
    <View style={{ gap: theme.space[4] }}>
      <FeedbackBlock
        variant="sheet"
        author={author}
        accessibilityLabel={`${author}: ${note.text}`}
        text={note.text}
        testID="replySheet.note"
      />
      <TextArea
        label={t('conduct.answer.label')}
        value={text}
        onChange={next => {
          setError(undefined);
          setText(next);
        }}
        maxLength={CONDUCT_REPLY_MAX}
        disabled={reply.isPending}
        testID="replySheet.text"
      />
      {error ? <Callout announce tone="danger" title={error} testID="replySheet.error" /> : null}
      <Button label={t('conduct.answer.send')} icon="send-horizontal" loading={reply.isPending} onPress={submit} testID="replySheet.submit" />
    </View>
  );
}
