// #26 Excuse a late arrival or absence (spec-screens #26, prototype P `addReason` @3127). Parents.
// Three reasons, a note and a doctor's note: at least one of them, then "Send to school" (in the prototype a reason is
// sent as soon as it is tapped, which leaves no room for the note and the file the spec adds, ADR-033). It can be sent
// again until the office has reviewed it; 409 EXCUSE_ALREADY_REVIEWED says so and refreshes the list.
import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { errorMessageKey, isAppError } from '../../../api/errors';
import { validateUpload, type LocalFile } from '../../../api/files';
import { EXCUSE_NOTE_MAX, type AttendanceAlert, type ExcuseReason } from '../../../api/types/attendance';
import { Callout } from '../../../components/feedback/Callout';
import { AttachmentDropzone, type AttachmentSource } from '../../../components/inputs/AttachmentDropzone';
import { BottomSheet } from '../../../components/overlays/BottomSheet';
import { useToast } from '../../../components/overlays/Toast';
import { Button } from '../../../components/primitives/Button';
import { Text } from '../../../components/primitives/Text';
import { TextArea } from '../../../components/primitives/TextArea';
import { usePressFeedback } from '../../../components/primitives/usePressFeedback';
import { useLastShown } from '../../../hooks/useLastShown';
import { useMounted } from '../../../hooks/useMounted';
import { useLanguage } from '../../../i18n/I18nProvider';
import { PickerError, pickAttachment } from '../../../services/attachmentPicker';
import { useTheme } from '../../../theme';
import { formatDay } from '../../../utils/dates';
import { haptics } from '../../../utils/haptics';
import { useExcuse } from '../api';

const REASONS: readonly ExcuseReason[] = ['trafficTransportDelay', 'medicalAppointment', 'familyReason'];

export interface ExcuseSheetProps {
  /** Open when set. */
  alert: AttendanceAlert | null;
  onClose: () => void;
}

export function ExcuseSheet({ alert, onClose }: ExcuseSheetProps) {
  const { t } = useTranslation();
  // The title stays right while the sheet slides out.
  const shown = useLastShown(alert ?? undefined, undefined);
  return (
    <BottomSheet
      visible={!!alert}
      onClose={onClose}
      variant="full"
      title={t(`attendance.reason.${shown?.status === 'absent' ? 'titleAbsent' : 'titleLate'}`)}
      testID="excuseSheet"
    >
      {alert ? <Form key={alert.attendanceRecordId} alert={alert} onClose={onClose} /> : null}
    </BottomSheet>
  );
}

/** Single choice; a second tap takes it back (a note or a file is enough). */
function ReasonChips({ value, onChange, disabled }: { value?: ExcuseReason; onChange: (r?: ExcuseReason) => void; disabled: boolean }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const pressFeedback = usePressFeedback();
  return (
    <View style={{ gap: theme.space[2] }} accessibilityRole="radiogroup" accessibilityLabel={t('attendance.reason.label')}>
      {REASONS.map(reason => {
        const selected = reason === value;
        return (
          <Pressable
            key={reason}
            testID={`excuseSheet.reason.${reason}`}
            accessibilityRole="radio"
            accessibilityLabel={t(`attendance.reason.${reason}`)}
            accessibilityState={{ checked: selected, selected, disabled }}
            disabled={disabled}
            onPress={() => onChange(selected ? undefined : reason)}
            style={({ pressed }) => [
              styles.chip,
              {
                minHeight: theme.layout.minTouch,
                paddingHorizontal: theme.space[4],
                paddingVertical: theme.space[2],
                borderRadius: theme.radius.pill,
                borderWidth: theme.layout.hairline,
                borderColor: selected ? theme.colors.accent : theme.colors.border,
                backgroundColor: selected ? theme.colors.accent : theme.colors.surface,
              },
              pressFeedback(pressed),
            ]}
          >
            <Text variant="body" weight={selected ? 700 : 600} color={selected ? 'onAccent' : 'text'}>
              {t(`attendance.reason.${reason}`)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function Form({ alert, onClose }: { alert: AttendanceAlert; onClose: () => void }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { language } = useLanguage();
  const toast = useToast();
  const mounted = useMounted();
  const [reason, setReason] = useState<ExcuseReason | undefined>();
  const [note, setNote] = useState('');
  const [file, setFile] = useState<LocalFile | undefined>();
  const [fileError, setFileError] = useState<string | undefined>();
  const [error, setError] = useState<string | undefined>();

  const excuse = useExcuse(alert.attendanceRecordId, {
    onSuccess: () => {
      haptics.light();
      toast.show({ tone: 'success', message: t('attendance.reason.sent') });
      if (mounted.current) {
        onClose();
      }
    },
    onError: e => {
      haptics.error();
      const reviewed = isAppError(e) && e.status === 409;
      const message = t(reviewed ? 'errors.EXCUSE_ALREADY_REVIEWED' : errorMessageKey(e));
      if (mounted.current && !reviewed) {
        setError(message);
        return;
      }
      toast.show({ tone: reviewed ? 'info' : 'error', message });
      if (mounted.current) {
        onClose();
      }
    },
  });
  const busy = excuse.isPending;

  const onPick = async (source: AttachmentSource) => {
    setFileError(undefined);
    try {
      const [picked] = await pickAttachment(source, ['image', 'pdf'], 1);
      if (!picked) {
        return;
      }
      const invalid = validateUpload(picked, 'excuse');
      if (invalid) {
        setFileError(t(errorMessageKey(invalid)));
        return;
      }
      setError(undefined);
      setFile(picked);
    } catch (e) {
      setFileError(t(e instanceof PickerError && e.reason === 'cameraUnavailable' ? 'attachments.cameraDenied' : 'attachments.pickFailed'));
    }
  };

  const submit = () => {
    if (!reason && !note.trim() && !file) {
      haptics.error();
      setError(t('attendance.reason.needOne'));
      return;
    }
    setError(undefined);
    excuse.mutate({ reasonCode: reason, note, file });
  };

  return (
    <View style={{ gap: theme.space[4] }}>
      <Text variant="bodySmall" color="textMuted" testID="excuseSheet.subtitle">
        {t('attendance.reason.subtitle', { date: formatDay(alert.date, language, 'medium') })}
      </Text>
      {alert.excuseStatus === 'submitted' ? <Callout title={t('attendance.reason.replaces')} testID="excuseSheet.replaces" /> : null}
      <ReasonChips
        value={reason}
        disabled={busy}
        onChange={r => {
          setError(undefined);
          setReason(r);
        }}
      />
      <TextArea
        label={t('attendance.reason.note')}
        value={note}
        onChange={text => {
          setError(undefined);
          setNote(text);
        }}
        maxLength={EXCUSE_NOTE_MAX}
        requirement="optional"
        placeholder={t('attendance.reason.placeholder')}
        disabled={busy}
        testID="excuseSheet.note"
      />
      <AttachmentDropzone
        files={file ? [file] : []}
        onPick={onPick}
        onRemove={() => setFile(undefined)}
        prompt={t('attendance.reason.file')}
        error={fileError}
        disabled={busy}
        testID="excuseSheet.file"
      />
      {error ? <Callout announce tone="danger" title={error} testID="excuseSheet.error" /> : null}
      <Button label={t('attendance.reason.send')} icon="send-horizontal" loading={busy} onPress={submit} testID="excuseSheet.submit" />
    </View>
  );
}

const styles = StyleSheet.create({
  chip: { justifyContent: 'center', alignItems: 'flex-start' },
});
