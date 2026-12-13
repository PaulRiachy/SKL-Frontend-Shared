// PDF and slides renderer (prototype `openPdf` @1513, `openSlides` @1527) on react-native-pdf.
// - pdf (and library books, hand-ins, report cards): vertical pages, toolbar Zoom out · % · Zoom in · Fit · "1 / 3".
//   Zoom 0.6–2.5 in steps of 0.25 (prototype).
// - slides (uploaded as PDF, spec #28): one slide per page, swiped sideways; Previous · "Slide 1 / 8" · Next,
//   clamped at both ends. Slides go left to right in every language (a deck's own order, like media §2.6).
// `onPage(page, count)` feeds the header's "PDF · Page 1 / 3".
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import Pdf from "react-native-pdf";
import { useTranslation } from "react-i18next";
import { IconButton } from "../../../components/primitives/IconButton";
import { Text } from "../../../components/primitives/Text";
import { isoLTR } from "../../../i18n/isoLTR";
import { useTheme } from "../../../theme";
import { ZoomToolbar } from "./ZoomToolbar";

export const PDF_MIN_ZOOM = 0.6;
export const PDF_MAX_ZOOM = 2.5;
export const PDF_ZOOM_STEP = 0.25;
const SCALE_NUDGE = 0.001;

export interface PdfRendererProps {
  uri: string;
  slides?: boolean;
  /** Known page count before the file loads (the material's `pages`). */
  pages?: number;
  onPage: (page: number, count: number) => void;
  onError: () => void;
  onLoad?: () => void;
  testID?: string;
}

const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));

export function PdfRenderer({
  uri,
  slides,
  pages,
  onPage,
  onError,
  onLoad,
  testID = "viewer.pdf",
}: PdfRendererProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const [zoom, setZoom] = useState(1);
  // What the page shows: a pinch changes it without the `scale` prop (which redraws the document).
  const [shown, setShown] = useState(1);
  const zoomTo = (next: number) => {
    const z = clamp(next, PDF_MIN_ZOOM, PDF_MAX_ZOOM);
    setShown(z);
    // Fit after a pinch asks for the same `scale` again: a hair's difference makes the native view apply it.
    setZoom((old) => (old === z ? z + SCALE_NUDGE : z));
  };
  const [page, setPage] = useState(1);
  const [count, setCount] = useState(pages ?? 0);
  const [target, setTarget] = useState(1);

  const go = (p: number) => {
    const next = clamp(p, 1, Math.max(1, count));
    setTarget(next);
    setPage(next);
    onPage(next, count);
  };

  const counter = count > 0 ? isoLTR(t("viewer.counter", { page, count })) : "";

  const toolbar = slides ? (
    <View
      style={[
        styles.row,
        styles.center,
        { gap: theme.space[2], backgroundColor: theme.colors.surface },
      ]}
      testID={`${testID}.slideNav`}
    >
      <IconButton
        icon="chevron-left"
        variant="plain"
        disabled={page <= 1}
        onPress={() => go(page - 1)}
        accessibilityLabel={t("viewer.previous")}
        testID={`${testID}.prev`}
      />
      <Text
        variant="bodySmall"
        weight={700}
        tabular
        accessibilityLiveRegion="polite"
        testID={`${testID}.counter`}
      >
        {counter}
      </Text>
      <IconButton
        icon="chevron-right"
        variant="plain"
        disabled={count > 0 && page >= count}
        onPress={() => go(page + 1)}
        accessibilityLabel={t("viewer.nextPage")}
        testID={`${testID}.next`}
      />
    </View>
  ) : (
    <ZoomToolbar
      zoom={shown}
      onZoomIn={() => zoomTo(shown + PDF_ZOOM_STEP)}
      onZoomOut={() => zoomTo(shown - PDF_ZOOM_STEP)}
      onFit={() => zoomTo(1)}
      canZoomIn={shown < PDF_MAX_ZOOM}
      canZoomOut={shown > PDF_MIN_ZOOM}
      end={
        <Text
          variant="caption"
          weight={700}
          tabular
          accessibilityLiveRegion="polite"
          testID={`${testID}.counter`}
        >
          {counter}
        </Text>
      }
      testID={`${testID}.toolbar`}
    />
  );

  return (
    <View style={styles.fill} testID={testID}>
      {toolbar}
      {/* react-native-pdf takes no a11y props: the wrapper names the document. */}
      <View
        style={styles.fill}
        accessible
        testID={`${testID}.document`}
        accessibilityLabel={t(slides ? "viewer.slideOf" : "viewer.pageOf", {
          kind: t(slides ? "materials.kind.slides" : "materials.kind.pdf"),
          pos: isoLTR(`${page} / ${count || pages || 1}`),
        })}
      >
        <Pdf
          source={{ uri, cache: false }}
          style={[styles.fill, { backgroundColor: theme.colors.bg }]}
          page={target}
          scale={slides ? 1 : zoom}
          minScale={slides ? 1 : PDF_MIN_ZOOM}
          maxScale={slides ? 1 : PDF_MAX_ZOOM}
          horizontal={!!slides}
          enablePaging={!!slides}
          fitPolicy={slides ? FIT_BOTH : FIT_WIDTH}
          spacing={theme.space[2]}
          trustAllCerts={false}
          onLoadComplete={(n) => {
            setCount(n);
            onPage(page, n);
            onLoad?.();
          }}
          onPageChanged={(p, n) => {
            setPage(p);
            setCount(n);
            onPage(p, n);
          }}
          onScaleChanged={(s) =>
            setShown(clamp(s, PDF_MIN_ZOOM, PDF_MAX_ZOOM))
          }
          onError={onError}
        />
      </View>
    </View>
  );
}

/** react-native-pdf `fitPolicy`: 0 = width, 2 = both (whole page). */
const FIT_WIDTH = 0;
const FIT_BOTH = 2;

const styles = StyleSheet.create({
  fill: { flex: 1 },
  row: { flexDirection: "row", alignItems: "center" },
  center: { justifyContent: "center" },
});
