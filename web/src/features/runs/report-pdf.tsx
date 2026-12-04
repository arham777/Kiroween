import 'server-only'
import path from 'node:path'
import {
  Circle,
  Document,
  Font,
  Link,
  Page,
  Path,
  StyleSheet,
  Svg,
  Text,
  View,
} from '@react-pdf/renderer'
import { BRAND_MARK as M } from '@/lib/brand-mark'
import type { Report, ReportFinding } from './report-content'

// Light-theme tokens from ui-design.md §4. The PDF is paper, so it always uses the light palette.
const C = {
  sheet: '#ffffff',
  well: '#f7f7f6',
  rule: '#e5e5e3',
  text: '#141413',
  muted: '#5c5b57',
  amberFill: '#f2a20c',
  amberInk: '#9a5700',
  critical: '#991b12',
  criticalBg: '#fdedec',
  high: '#8a2c0d',
  highBg: '#fff1e8',
  positive: '#1d5c39',
  positiveBg: '#e8f5ec',
  addBg: '#e6f4ea',
  delBg: '#fcebea',
}

// Copies of the geist package's fonts (SIL OFL). pnpm links node_modules/geist elsewhere and Vercel's
// file tracing does not follow that link, so the deployment only ships fonts that live in the repo.
const FONTS = path.join(process.cwd(), 'src', 'features', 'runs', 'fonts')
Font.register({
  family: 'Geist',
  fonts: [
    { src: path.join(FONTS, 'Geist-Regular.ttf'), fontWeight: 400 },
    { src: path.join(FONTS, 'Geist-Medium.ttf'), fontWeight: 500 },
    { src: path.join(FONTS, 'Geist-SemiBold.ttf'), fontWeight: 600 },
    // The wordmark's weight only (ui-design §4.7).
    { src: path.join(FONTS, 'Geist-Bold.ttf'), fontWeight: 700 },
  ],
})
Font.register({ family: 'GeistMono', src: path.join(FONTS, 'GeistMono-Regular.ttf') })
// Long paths and code must not be split into syllables.
Font.registerHyphenationCallback((word) => [word])

const s = StyleSheet.create({
  page: {
    padding: 40,
    paddingBottom: 56,
    fontFamily: 'Geist',
    fontSize: 10,
    color: C.text,
    lineHeight: 1.5,
    // Geist's fi/fl ligatures carry no text mapping, so copied or searched text would read "fxed".
    fontFeatureSettings: { liga: false },
  },
  brand: { flexDirection: 'row', alignItems: 'center', marginBottom: 18 },
  brandMark: { width: 14, height: 14, marginRight: 5 },
  brandName: { fontSize: 11, fontWeight: 700, letterSpacing: -0.3 },
  brandCode: { fontFamily: 'GeistMono', fontWeight: 400, letterSpacing: -0.6 },
  kicker: {
    fontSize: 8,
    fontWeight: 600,
    color: C.amberInk,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  title: { fontSize: 20, fontWeight: 600, lineHeight: 1.25, marginTop: 4, marginBottom: 6 },
  meta: { color: C.muted },
  link: { color: C.amberInk, textDecoration: 'none' },
  h2: { fontSize: 12, fontWeight: 600, marginTop: 20, marginBottom: 6 },
  step: { flexDirection: 'row', marginBottom: 3 },
  stepNumber: { width: 14, color: C.muted },
  note: { color: C.muted, marginTop: 4 },
  card: { backgroundColor: C.well, borderRadius: 8, padding: 14, marginTop: 10 },
  cardHead: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  badge: {
    fontSize: 8,
    fontWeight: 600,
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: 4,
    marginRight: 8,
  },
  cardTitle: { fontSize: 11, fontWeight: 600, flex: 1 },
  facts: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 8 },
  fact: { marginRight: 18, marginBottom: 4 },
  factLabel: { fontSize: 8, color: C.muted },
  factValue: { fontSize: 9 },
  mono: { fontFamily: 'GeistMono', fontSize: 8.5 },
  label: { fontWeight: 600 },
  paragraph: { marginBottom: 6 },
  diff: { backgroundColor: C.sheet, borderRadius: 6, paddingVertical: 4, marginVertical: 6 },
  diffRow: { flexDirection: 'row', paddingHorizontal: 6 },
  diffLine: { width: 24, color: C.muted, fontFamily: 'GeistMono', fontSize: 7.5 },
  diffSign: { width: 10, fontFamily: 'GeistMono', fontSize: 8 },
  diffCode: { flex: 1, fontFamily: 'GeistMono', fontSize: 8 },
  diffFile: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    fontFamily: 'GeistMono',
    fontSize: 8,
    color: C.text,
  },
  diffFileNext: { marginTop: 6 },
  rule: { marginBottom: 3 },
  ruleSource: { color: C.muted },
  footer: {
    position: 'absolute',
    bottom: 24,
    left: 40,
    right: 40,
    flexDirection: 'row',
    justifyContent: 'space-between',
    fontSize: 8,
    color: C.muted,
  },
})

const BADGE: Record<ReportFinding['severity'], { color: string; backgroundColor: string }> = {
  critical: { color: C.critical, backgroundColor: C.criticalBg },
  high: { color: C.high, backgroundColor: C.highBg },
  medium: { color: C.text, backgroundColor: C.rule },
  low: { color: C.muted, backgroundColor: C.rule },
}

const ROW_BG = { add: C.addBg, del: C.delBg, ctx: undefined }

// The PDF engine trims leading spaces, which would flatten code indentation; non-breaking spaces survive.
const keepIndent = (code: string) =>
  code.replace(/^ +/, (spaces) => '\u00a0'.repeat(spaces.length)) || ' '

function Finding({ item }: { item: ReportFinding }) {
  return (
    <View style={s.card}>
      {/* Long findings may continue on the next page; the heading and its facts row move as one block. */}
      <View wrap={false}>
        <View style={s.cardHead}>
          <Text style={[s.badge, BADGE[item.severity]]}>{item.severityLabel}</Text>
          <Text style={s.cardTitle}>
            {item.number}. {item.title}
          </Text>
        </View>
        <View style={s.facts}>
          <View style={s.fact}>
            <Text style={s.factLabel}>Weakness</Text>
            {item.cweUrl ? (
              <Link src={item.cweUrl} style={[s.factValue, s.link]}>
                {item.cwe}
              </Link>
            ) : (
              <Text style={s.factValue}>—</Text>
            )}
          </View>
          <View style={s.fact}>
            <Text style={s.factLabel}>Where</Text>
            <Text style={s.mono}>{item.location}</Text>
          </View>
          <View style={s.fact}>
            <Text style={s.factLabel}>Found by</Text>
            <Text style={s.factValue}>{item.foundBy}</Text>
          </View>
          <View style={s.fact}>
            <Text style={s.factLabel}>Result</Text>
            <Text
              style={[
                s.factValue,
                { color: item.isFixed ? C.positive : C.critical, fontWeight: 600 },
              ]}
            >
              {item.result}
            </Text>
          </View>
        </View>
      </View>
      <Text style={s.paragraph}>
        <Text style={s.label}>The problem. </Text>
        {item.problem}
      </Text>
      {item.fix && (
        <Text style={s.paragraph}>
          <Text style={s.label}>{item.diff.length ? 'The fix. ' : 'Not fixed. '}</Text>
          {item.fix}
        </Text>
      )}
      {item.diff.length > 0 && (
        <View style={s.diff}>
          {item.diff.map((row, index) =>
            row.kind === 'file' ? (
              // biome-ignore lint/suspicious/noArrayIndexKey: diff rows are static for a given attempt
              <Text key={index} style={[s.diffFile, index > 0 ? s.diffFileNext : {}]}>
                {row.code}
              </Text>
            ) : (
              // biome-ignore lint/suspicious/noArrayIndexKey: diff rows are static for a given attempt
              <View key={index} style={[s.diffRow, { backgroundColor: ROW_BG[row.kind] }]}>
                <Text style={s.diffLine}>{row.oldLine ?? ''}</Text>
                <Text style={s.diffLine}>{row.newLine ?? ''}</Text>
                <Text style={s.diffSign}>
                  {row.kind === 'add' ? '+' : row.kind === 'del' ? '−' : ' '}
                </Text>
                <Text style={s.diffCode}>{keepIndent(row.code)}</Text>
              </View>
            ),
          )}
        </View>
      )}
      {item.checked && (
        <Text>
          <Text style={s.label}>How it was checked. </Text>
          {item.checked}
        </Text>
      )}
    </View>
  )
}

export function ReportPdf({ report }: { report: Report }) {
  return (
    <Document
      title={`Guardian report: ${report.repo}`}
      author="Guardian"
      subject="Security fixes and how they were verified"
    >
      <Page size="A4" style={s.page}>
        <View style={s.brand}>
          <Svg viewBox={M.viewBox} style={s.brandMark}>
            <Path
              d={M.brackets}
              fill="none"
              stroke={C.text}
              strokeWidth={M.bracketWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <Circle cx={M.center} cy={M.center} r={M.irisRadius} fill={C.amberFill} />
            <Circle cx={M.center} cy={M.center} r={M.pupilRadius} fill={C.text} />
          </Svg>
          <Text style={s.brandName}>
            Guard<Text style={s.brandCode}>ian</Text>
          </Text>
        </View>
        <Text style={s.kicker}>Security report</Text>
        <Text style={s.title}>{report.repo}</Text>
        <Text style={s.meta}>{report.meta}</Text>
        {report.prUrl && (
          <Link src={report.prUrl} style={[s.meta, s.link]}>
            {report.prUrl}
          </Link>
        )}

        <Text style={s.h2}>Summary</Text>
        <Text>{report.summary}</Text>

        <Text style={s.h2}>How fixes were verified</Text>
        {report.steps.map((step, index) => (
          <View key={step} style={s.step}>
            <Text style={s.stepNumber}>{index + 1}.</Text>
            <Text style={{ flex: 1 }}>{step}</Text>
          </View>
        ))}
        <Text style={s.note}>{report.note}</Text>

        <Text style={s.h2}>Findings</Text>
        {report.findings.length === 0 && <Text>No problems were found on this branch.</Text>}
        {report.findings.map((item) => (
          <Finding key={item.number} item={item} />
        ))}

        {report.rules.length > 0 && (
          <View wrap={false}>
            <Text style={s.h2}>Repository rules checked</Text>
            {report.rules.map((rule) => (
              <Text key={rule.text} style={s.rule}>
                • {rule.text}{' '}
                {/* One string: the PDF engine may break between JSX text pieces and add a hyphen, "(-". */}
                <Text style={s.ruleSource}>{`(${rule.sourcePath})`}</Text>
              </Text>
            ))}
          </View>
        )}

        <View style={s.footer} fixed>
          <Text>Guardian · {report.repo}</Text>
          <Text render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} />
        </View>
      </Page>
    </Document>
  )
}
