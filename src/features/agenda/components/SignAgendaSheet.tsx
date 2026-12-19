// #23 Sign the agenda (spec-screens #23, prototype P `agSign` @1719, shots shot-p-agsign / shot-p-agsignall). Parents.
// One day ("Friday 13 November · 7 periods") or every past day still to sign ("Pages to sign"): the SignaturePad, the
// parent's name (filled in), a note to the teacher, "I have read this agenda page", then Sign. Sign stays off until
// there is ink, a name and the tick. The PNG is uploaded first, then the day(s) are signed with one request (#73).
// 409 (signed meanwhile by the other parent) says so and shows the signed page.
import React, { useRef, useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { errorMessageKey, isAppError } from '../../../api/errors';
import { useAuth } from '../../../auth/AuthProvider';
import { Callout } from '../../../components/feedback/Callout';
import { SignaturePad, type SignaturePadHandle } from '../../../components/inputs/SignaturePad';
import { BottomSheet } from '../../../components/overlays/BottomSheet';
import { useToast } from '../../../components/overlays/Toast';
import { Button } from '../../../components/primitives/Button';
import { Card } from '../../../components/primitives/Card';
import { Checkbox } from '../../../components/primitives/Checkbox';
import { Text } from '../../../components/primitives/Text';
import { TextArea } from '../../../components/primitives/TextArea';
import { TextField } from '../../../components/primitives/TextField';
import { useMounted } from '../../../hooks/useMounted';
import { useLanguage } from '../../../i18n/I18nProvider';
import { SignatureExportError } from '../../../services/signatureImage';
import { useTheme } from '../../../theme';
import { formatDay } from '../../../utils/dates';
import { haptics } from '../../../utils/haptics';
import { useSignAgenda } from '../api';

/** The spec gives no limit for `noteToTeacher`: the same as an excuse note. */
export const AGENDA_NOTE_MAX = 500;

export interface SignTarget {
  dates: string[];
  /** One day: its number of periods. */
  periods?: number;
}

export interface SignAgendaSheetProps {
  /** Open when set. */
  target: SignTarget | null;
  studentId: string;
  /** "Omar Haddad · EB9 B". */
  childLine: string;
  onClose: () => void;
}

export function SignAgendaSheet({ target, studentId, childLine, onClose }: SignAgendaSheetProps) {
  const { t } = useTranslation();
  return (
    <BottomSheet visible={!!target} onClose={onClose} variant="full" title={t('agenda.sign.title')} testID="signSheet">
      {target ? <Form key={target.dates.join()} target={target} studentId={studentId} childLine={childLine} onClose={onClose} /> : null}
    </BottomSheet>
  );
}

function Form({ target, studentId, childLine, onClose }: SignAgendaSheetProps & { target: SignTarget }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { user } = useAuth();
  const toast = useToast();
  const mounted = useMounted();
  const pad = useRef<SignaturePadHandle>(null);
  const [hasInk, setHasInk] = useState(false);
  const [name, setName] = useState(user?.fullName ?? '');
  const [note, setNote] = useState('');
  const [read, setRead] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const { dates, periods } = target;
  const many = dates.length > 1;
  const day = (d: string) => formatDay(d, language, 'long');

  const sign = useSignAgenda(studentId, {
    onSuccess: res => {
      haptics.light(); // §2.5: signature saved
      const count = res.signedDates.length;
      toast.show({ tone: 'success', message: count > 1 ? t('agenda.sign.doneMany', { count }) : t('agenda.sign.doneOne') });
      if (mounted.current) {
        onClose();
      }
    },
    onError: e => {
      haptics.error();
      const signedMeanwhile = isAppError(e) && e.status === 409;
      const message = t(
        signedMeanwhile
          ? many
            ? 'agenda.sign.someSigned' // all or nothing: the other days are not signed
            : 'errors.AGENDA_ALREADY_SIGNED'
          : e instanceof SignatureExportError
            ? 'signature.exportFailed'
            : errorMessageKey(e),
      );
      if (mounted.current && !signedMeanwhile) {
        setError(message);
        return;
      }
      toast.show({ tone: signedMeanwhile ? 'info' : 'error', message });
      if (mounted.current) {
        onClose();
      }
    },
  });
  const busy = sign.isPending;
  const ready = hasInk && read && !!name.trim();

  const submit = () => {
    const handle = pad.current;
    if (!ready || busy || !handle) {
      return;
    }
    setError(undefined);
    sign.mutate({ dates, signature: handle.toFile, signerName: name, noteToTeacher: note });
  };

  return (
    <View style={{ gap: theme.space[4] }}>
      <Text variant="bodySmall" color="textMuted" testID="signSheet.child">
        {childLine}
      </Text>
      <Card testID="signSheet.days">
        <View style={{ gap: theme.space[1] }}>
          {many ? (
            <Text variant="overline" color="textMuted">
              {t('agenda.sign.pages')}
            </Text>
          ) : null}
          {dates.map(d => (
            <Text key={d} variant="body" weight={700}>
              {day(d)}
            </Text>
          ))}
          {!many && periods ? (
            <Text variant="bodySmall" color="textMuted">
              {t('agenda.sign.periods', { count: periods })}
            </Text>
          ) : null}
        </View>
      </Card>
      <View style={{ gap: theme.space[2] }}>
        <Text variant="overline" color="textMuted" accessibilityRole="header">
          {t('agenda.signature')}
        </Text>
        <SignaturePad ref={pad} onChange={setHasInk} disabled={busy} testID="signSheet.pad" />
      </View>
      <TextField
        label={t('signature.yourName')}
        value={name}
        onChange={setName}
        error={name.trim() ? undefined : t('signature.nameRequired')}
        disabled={busy}
        autoComplete="name"
        testID="signSheet.name"
      />
      <TextArea
        label={t('agenda.sign.note')}
        value={note}
        onChange={setNote}
        maxLength={AGENDA_NOTE_MAX}
        requirement="optional"
        placeholder={t('agenda.sign.notePlaceholder')}
        disabled={busy}
        testID="signSheet.note"
      />
      <Checkbox
        checked={read}
        onChange={setRead}
        label={t(many ? 'agenda.sign.readAll' : 'agenda.sign.readOne')}
        disabled={busy}
        testID="signSheet.read"
      />
      {error ? <Callout announce tone="danger" title={error} testID="signSheet.error" /> : null}
      <Button
        label={many ? t('agenda.sign.all', { count: dates.length }) : t('agenda.sign.action')}
        icon="signature"
        disabled={!ready}
        // Says what is still missing (TalkBack reads it on the disabled button).
        accessibilityHint={
          ready
            ? undefined
            : [!hasInk && t('signature.needInk'), !read && t('signature.needRead'), !name.trim() && t('signature.nameRequired')]
                .filter(Boolean)
                .join(' ')
        }
        loading={busy}
        onPress={submit}
        testID="signSheet.submit"
      />
    </View>
  );
}
