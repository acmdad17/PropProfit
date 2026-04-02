import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView,
  StyleSheet, StatusBar, ActivityIndicator, Platform,
  KeyboardAvoidingView, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

// ── Config ────────────────────────────────────────────────────────────────────
// When running locally, use your Mac's local IP (shown when you run `npx expo start`)
// Replace this with your Railway URL once deployed
const API_URL = 'http://192.168.0.104:3001';

// ── Colors ────────────────────────────────────────────────────────────────────
const C = {
  bg:     '#F2F1EE',
  surf:   '#FFFFFF',
  border: '#E5E3DE',
  text:   '#1A1915',
  muted:  '#8C8980',
  faint:  '#C4C0B8',
  green:  '#1E6B4F',
  greenL: '#E8F4EF',
  red:    '#C0392B',
  redL:   '#FDF0EE',
  amber:  '#B8860B',
  amberL: '#FDF8E8',
};

// ── Formatters ────────────────────────────────────────────────────────────────
const f$ = n => '$' + Math.round(n || 0).toLocaleString('en-US');
const fP = n => (n || 0).toFixed(2) + '%';
const f2 = n => (n || 0).toFixed(2);

// ── Calculator logic ──────────────────────────────────────────────────────────
function calc(v) {
  const dp      = v.price * v.dp / 100;
  const loan    = v.price - dp;
  const cl      = v.price * v.cl / 100;
  const totInv  = dp + cl + v.rehab;
  const mr      = v.rate / 100 / 12;
  const nn      = v.term * 12;
  const mtg     = mr > 0 ? loan * (mr * Math.pow(1+mr,nn)) / (Math.pow(1+mr,nn)-1) : loan/nn;
  const effRent = v.rent * (1 - v.vac / 100);
  const annRent = effRent * 12;
  const annTax  = v.price * v.tax / 100;
  const annIns  = v.ins * 12;
  const annMnt  = v.price * v.maint / 100;
  const annMgm  = annRent * v.mgmt / 100;
  const annHOA  = v.hoa * 12;
  const annUtil = v.util * 12;
  const annMtg  = mtg * 12;
  const totOpEx = annTax + annIns + annMnt + annMgm + annHOA + annUtil;
  const totExp  = totOpEx + annMtg;
  const noi     = annRent - totOpEx;
  const annCF   = annRent - totExp;
  const moCF    = annCF / 12;
  const cap     = v.price > 0 ? (noi / v.price) * 100 : 0;
  const coc     = totInv > 0 ? (annCF / totInv) * 100 : 0;
  const gy      = v.price > 0 ? (annRent / v.price) * 100 : 0;
  const dscr    = annMtg > 0 ? noi / annMtg : 0;
  const be      = effRent > 0 ? (totExp / 12) / effRent * 100 : 0;
  const app5    = v.price * (Math.pow(1 + v.app/100, 5) - 1);
  const cf5     = annCF * 5;
  const tot5    = app5 + cf5;
  const roi5    = totInv > 0 ? (tot5 / totInv) * 100 : 0;
  const grm     = v.rent > 0 ? v.price / (v.rent * 12) : 0;
  return {dp,loan,cl,totInv,mtg,effRent,annRent,annTax,annIns,annMnt,annMgm,
    annHOA,annUtil,annMtg,totOpEx,totExp,noi,annCF,moCF,cap,coc,gy,dscr,be,
    app5,cf5,tot5,roi5,grm,pos:annCF>0};
}

// ── Default values ────────────────────────────────────────────────────────────
const DEFAULTS = {
  zip:'', address:'', price:250000, dp:20, term:30, rate:6.07,
  cl:3, rehab:0, rent:1500, vac:8, tax:0.49, ins:112,
  maint:1, mgmt:0, hoa:0, util:0, app:3,
};

// ══════════════════════════════════════════════════════════════════════════════
// COMPONENTS
// ══════════════════════════════════════════════════════════════════════════════

function SectionHeader({ title, subtitle }) {
  return (
    <View style={styles.secHeader}>
      <Text style={styles.secTitle}>{title}</Text>
      {subtitle ? <Text style={styles.secSub}>{subtitle}</Text> : null}
    </View>
  );
}

function Card({ children, style }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

function FieldRow({ label, value, onChange, prefix, suffix, note, isText }) {
  return (
    <View style={styles.fieldWrap}>
      <View style={styles.fieldLabelRow}>
        <Text style={styles.fieldLabel}>{label}</Text>
        {note ? <Text style={styles.fieldNote}>{note}</Text> : null}
      </View>
      <View style={styles.inputWrap}>
        {prefix ? <Text style={styles.inputAffix}>{prefix}</Text> : null}
        <TextInput
          style={styles.input}
          value={String(value)}
          onChangeText={t => onChange(isText ? t : (parseFloat(t) || 0))}
          keyboardType={isText ? 'default' : 'decimal-pad'}
          placeholderTextColor={C.faint}
          placeholder={isText ? 'Enter...' : '0'}
        />
        {suffix ? <Text style={styles.inputAffix}>{suffix}</Text> : null}
      </View>
    </View>
  );
}

function MetricBox({ label, value, sub, ok }) {
  const bg = ok === true ? C.greenL : ok === false ? C.redL : C.surf;
  const vc = ok === true ? C.green  : ok === false ? C.red  : C.text;
  return (
    <View style={[styles.metricBox, { backgroundColor: bg, borderColor: ok === true ? C.green+'40' : ok === false ? C.red+'40' : C.border }]}>
      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={[styles.metricValue, { color: vc }]}>{value}</Text>
      {sub ? <Text style={styles.metricSub}>{sub}</Text> : null}
    </View>
  );
}

function ResultRow({ label, value, bold, color, lg, indent }) {
  return (
    <View style={[styles.resultRow, indent && styles.resultRowIndent]}>
      <Text style={[styles.resultLabel, bold && styles.resultLabelBold, lg && { fontSize: 14 }]}>{label}</Text>
      <Text style={[styles.resultValue, bold && styles.resultValueBold, lg && { fontSize: 17 }, color && { color }]}>{value}</Text>
    </View>
  );
}

function BenchRow({ label, value, ok, target }) {
  return (
    <View style={styles.benchRow}>
      <View style={[styles.benchIcon, { backgroundColor: ok ? C.greenL : C.redL }]}>
        <Text style={[styles.benchIconText, { color: ok ? C.green : C.red }]}>{ok ? '✓' : '✗'}</Text>
      </View>
      <View style={styles.benchMid}>
        <Text style={styles.benchLabel}>{label}</Text>
        <Text style={styles.benchTarget}>Benchmark: {target}</Text>
      </View>
      <Text style={[styles.benchValue, { color: ok ? C.green : C.red }]}>{value}</Text>
    </View>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// SCREENS
// ══════════════════════════════════════════════════════════════════════════════

function InputsScreen({ v, setV, onAnalyze }) {
  const [zip, setZip] = useState(v.zip || '');
  const [loading, setLoading] = useState(false);
  const [rateInfo, setRateInfo] = useState(null);
  const c = calc(v);

  const sv = (key) => (val) => setV(prev => ({ ...prev, [key]: val }));

  const fetchZipData = async () => {
    if (zip.length !== 5) { Alert.alert('Enter a valid 5-digit ZIP code'); return; }
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/zip/${zip}`);
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setV(prev => ({
        ...prev,
        zip,
        rate:  data.mortgageRate  ?? prev.rate,
        tax:   data.propertyTax   ?? prev.tax,
        ins:   data.insurance     ?? prev.ins,
        vac:   data.vacancy       ?? prev.vac,
        rent:  data.medianRent    ?? prev.rent,
      }));
      setRateInfo(data);
    } catch (e) {
      Alert.alert('Could not fetch data', e.message + '\n\nMake sure the backend server is running.');
    }
    setLoading(false);
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
      <ScrollView style={styles.screen} contentContainerStyle={styles.screenContent} keyboardShouldPersistTaps="handled">

        {/* ZIP lookup */}
        <Card>
          <SectionHeader title="📡 ZIP Code Lookup" subtitle="Auto-fills rates, tax, rent & insurance" />
          <View style={styles.zipRow}>
            <TextInput
              style={styles.zipInput}
              value={zip}
              onChangeText={setZip}
              keyboardType="number-pad"
              maxLength={5}
              placeholder="72653"
              placeholderTextColor={C.faint}
            />
            <TouchableOpacity
              style={[styles.zipBtn, loading && { opacity: 0.6 }]}
              onPress={fetchZipData}
              disabled={loading}
            >
              {loading
                ? <ActivityIndicator color="#fff" size="small" />
                : <Text style={styles.zipBtnText}>Import Data</Text>
              }
            </TouchableOpacity>
          </View>
          {rateInfo && (
            <View style={styles.rateGrid}>
              {[
                ['Mortgage', rateInfo.mortgageRate + '%'],
                ['Prop. Tax', rateInfo.propertyTax + '%'],
                ['Insurance', '$' + rateInfo.insurance + '/mo'],
                ['Vacancy',   rateInfo.vacancy + '%'],
                ['Med. Rent', '$' + rateInfo.medianRent + '/mo'],
                ['County',    rateInfo.county || '—'],
              ].map(([l, val]) => (
                <View key={l} style={styles.rateCell}>
                  <Text style={styles.rateCellLabel}>{l}</Text>
                  <Text style={styles.rateCellValue}>{val}</Text>
                </View>
              ))}
            </View>
          )}
        </Card>

        {/* Property */}
        <Card>
          <SectionHeader title="Property" />
          <FieldRow label="Address" value={v.address} onChange={sv('address')} isText note={null} />
          <FieldRow label="Purchase Price" value={v.price} onChange={sv('price')} prefix="$" note={f$(c.loan) + ' loan'} />
          <FieldRow label="Down Payment" value={v.dp} onChange={sv('dp')} suffix="%" note={f$(c.dp)} />
          <FieldRow label="Closing Costs" value={v.cl} onChange={sv('cl')} suffix="%" note={f$(c.cl)} />
          <FieldRow label="Rehab / Repairs" value={v.rehab} onChange={sv('rehab')} prefix="$" />
        </Card>

        {/* Financing */}
        <Card>
          <SectionHeader title="Financing" subtitle={'Monthly P+I: ' + f$(c.mtg)} />
          <FieldRow label="Interest Rate" value={v.rate} onChange={sv('rate')} suffix="%" />
          <FieldRow label="Loan Term" value={v.term} onChange={sv('term')} suffix="years" />
        </Card>

        {/* Income */}
        <Card>
          <SectionHeader title="Rental Income" subtitle={'Effective: ' + f$(c.effRent) + '/mo'} />
          <FieldRow label="Monthly Rent" value={v.rent} onChange={sv('rent')} prefix="$" />
          <FieldRow label="Vacancy Rate" value={v.vac} onChange={sv('vac')} suffix="%" note={f$(c.effRent) + '/mo eff.'} />
        </Card>

        {/* Expenses */}
        <Card>
          <SectionHeader title="Operating Expenses" />
          <FieldRow label="Property Tax Rate" value={v.tax} onChange={sv('tax')} suffix="%" note={f$(c.annTax) + '/yr'} />
          <FieldRow label="Landlord Insurance" value={v.ins} onChange={sv('ins')} prefix="$" suffix="/mo" note={f$(c.annIns) + '/yr'} />
          <FieldRow label="Maintenance" value={v.maint} onChange={sv('maint')} suffix="% of value/yr" note={f$(c.annMnt) + '/yr'} />
          <FieldRow label="Property Mgmt" value={v.mgmt} onChange={sv('mgmt')} suffix="% of rent" />
          <FieldRow label="HOA" value={v.hoa} onChange={sv('hoa')} prefix="$" suffix="/mo" />
          <FieldRow label="Utilities (owner)" value={v.util} onChange={sv('util')} prefix="$" suffix="/mo" />
        </Card>

        {/* Growth */}
        <Card>
          <SectionHeader title="Growth Assumptions" />
          <FieldRow label="Annual Appreciation" value={v.app} onChange={sv('app')} suffix="% / yr" note={f$(c.app5) + ' over 5yr'} />
        </Card>

        <TouchableOpacity style={styles.primaryBtn} onPress={onAnalyze}>
          <Text style={styles.primaryBtnText}>Analyze Investment →</Text>
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function ResultsScreen({ v, onBack }) {
  const c = calc(v);
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.screenContent}>

      {/* Hero */}
      <View style={[styles.heroCard, { backgroundColor: c.pos ? C.green : C.red }]}>
        <Text style={styles.heroLabel}>MONTHLY CASH FLOW</Text>
        <Text style={styles.heroValue}>{f$(c.moCF)}</Text>
        <Text style={styles.heroSub}>{f$(c.annCF)}/year · {c.pos ? 'Cash flow positive ✓' : 'Negative cash flow ✗'}</Text>
        {v.address ? <Text style={styles.heroAddr}>📍 {v.address}</Text> : null}
        <View style={styles.heroMeta}>
          <Text style={styles.heroMetaText}>{f$(v.price)} purchase</Text>
          <Text style={styles.heroMetaText}>{v.rate}% rate</Text>
          <Text style={styles.heroMetaText}>{f$(v.rent)}/mo rent</Text>
        </View>
      </View>

      {/* Metrics 2x2 */}
      <View style={styles.metricGrid}>
        <MetricBox label="Cap Rate"     value={fP(c.cap)}   sub="Target ≥ 5%"       ok={c.cap  >= 5} />
        <MetricBox label="Cash-on-Cash" value={fP(c.coc)}   sub="Target ≥ 8%"       ok={c.coc  >= 8} />
        <MetricBox label="DSCR"         value={f2(c.dscr)+'x'} sub="Lender req ≥ 1.25" ok={c.dscr >= 1.25} />
        <MetricBox label="Gross Yield"  value={fP(c.gy)}    sub="Target ≥ 8%"       ok={c.gy   >= 8} />
      </View>

      {/* Monthly P&L */}
      <Card>
        <SectionHeader title="Monthly P&L" />
        <ResultRow label="Gross Rent"       value={f$(v.rent)} />
        <ResultRow label="− Vacancy"        value={'− ' + f$(v.rent * v.vac / 100)} color={C.red} indent />
        <ResultRow label="Effective Income" value={f$(c.effRent)} bold />
        <View style={{ height: 4 }} />
        <ResultRow label="− Mortgage P+I"  value={'− ' + f$(c.mtg)}       color={C.red} indent />
        <ResultRow label="− Property Tax"  value={'− ' + f$(c.annTax/12)} color={C.red} indent />
        <ResultRow label="− Insurance"     value={'− ' + f$(v.ins)}       color={C.red} indent />
        <ResultRow label="− Maintenance"   value={'− ' + f$(c.annMnt/12)} color={C.red} indent />
        {v.mgmt > 0 && <ResultRow label="− Mgmt Fee"  value={'− ' + f$(c.annMgm/12)} color={C.red} indent />}
        {v.hoa  > 0 && <ResultRow label="− HOA"       value={'− ' + f$(v.hoa)}       color={C.red} indent />}
        {v.util > 0 && <ResultRow label="− Utilities" value={'− ' + f$(v.util)}       color={C.red} indent />}
        <ResultRow label="Net Cash Flow" value={f$(c.moCF)} bold lg color={c.pos ? C.green : C.red} />
      </Card>

      {/* NOI & Cap Rate */}
      <Card>
        <SectionHeader title="NOI & Cap Rate" />
        <ResultRow label="Gross Annual Rent"      value={f$(c.annRent)} />
        <ResultRow label="Total Operating Exp"    value={'− ' + f$(c.totOpEx)} color={C.red} />
        <ResultRow label="Net Operating Income"   value={f$(c.noi)} bold />
        <ResultRow label="÷ Purchase Price"       value={f$(v.price)} />
        <ResultRow label="Cap Rate" value={fP(c.cap)} bold lg color={c.cap >= 5 ? C.green : C.red} />
      </Card>

      {/* Cash-on-Cash */}
      <Card>
        <SectionHeader title="Cash-on-Cash Return" />
        <ResultRow label="Down Payment"    value={f$(c.dp)} />
        <ResultRow label="Closing Costs"   value={f$(c.cl)} />
        {v.rehab > 0 && <ResultRow label="Rehab" value={f$(v.rehab)} />}
        <ResultRow label="Total Cash In"   value={f$(c.totInv)} bold />
        <View style={{ height: 4 }} />
        <ResultRow label="Annual Cash Flow"     value={f$(c.annCF)} color={c.pos ? C.green : C.red} />
        <ResultRow label="Cash-on-Cash Return"  value={fP(c.coc)} bold lg color={c.coc >= 8 ? C.green : C.red} />
      </Card>

      {/* 5-Year */}
      <Card>
        <SectionHeader title="5-Year Projection" />
        <ResultRow label="Cumulative Cash Flow"         value={f$(c.cf5)}  color={c.cf5 >= 0 ? C.green : C.red} />
        <ResultRow label={'Appreciation (' + v.app + '%/yr)'} value={f$(c.app5)} color={C.green} />
        <ResultRow label="Total Equity Created"         value={f$(c.tot5)} bold lg color={c.tot5 >= 0 ? C.green : C.red} />
        <ResultRow label="5-Year ROI"                   value={fP(c.roi5)} bold color={c.roi5 >= 20 ? C.green : C.red} />
      </Card>

      {/* Benchmarks */}
      <Card>
        <SectionHeader title="Investor Benchmarks" />
        <BenchRow label="Cap Rate"          value={fP(c.cap)}   ok={c.cap  >= 5}    target=">= 5%" />
        <BenchRow label="Cash-on-Cash"      value={fP(c.coc)}   ok={c.coc  >= 8}    target=">= 8%" />
        <BenchRow label="DSCR"              value={f2(c.dscr)+'x'} ok={c.dscr >= 1.25} target=">= 1.25x" />
        <BenchRow label="Gross Yield"       value={fP(c.gy)}    ok={c.gy   >= 8}    target=">= 8%" />
        <BenchRow label="1% Rule"           value={fP((v.rent/v.price)*100)} ok={v.rent >= v.price*0.01} target="rent ≥ 1% of price" />
        <BenchRow label="Break-even Occ."   value={fP(c.be)}    ok={c.be   <= 85}   target="<= 85%" />
      </Card>

      {/* Extra metrics */}
      <Card>
        <SectionHeader title="Additional Metrics" />
        <ResultRow label="Gross Rent Multiplier" value={f2(c.grm) + 'x'} bold />
        <ResultRow label="Break-even Occupancy"  value={fP(c.be)} bold />
        <ResultRow label="Monthly NOI"           value={f$(c.noi / 12)} />
        <ResultRow label="Loan Amount"           value={f$(c.loan)} />
        <ResultRow label="Monthly Mortgage"      value={f$(c.mtg)} />
      </Card>

      <TouchableOpacity style={styles.ghostBtn} onPress={onBack}>
        <Text style={styles.ghostBtnText}>← Back to Inputs</Text>
      </TouchableOpacity>

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// ROOT APP
// ══════════════════════════════════════════════════════════════════════════════
export default function App() {
  const [tab, setTab] = useState('inputs');
  const [v, setV] = useState(DEFAULTS);

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <StatusBar barStyle="dark-content" backgroundColor={C.bg} />

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerBrand}>
          <View style={styles.headerIcon}>
            <Text style={{ fontSize: 18 }}>🏠</Text>
          </View>
          <View>
            <Text style={styles.headerTitle}>PropProfit</Text>
            <Text style={styles.headerSub}>RENTAL ROI CALCULATOR</Text>
          </View>
        </View>
        <View style={styles.tabBar}>
          {[['inputs','Inputs'],['results','Analysis']].map(([id, lbl]) => (
            <TouchableOpacity
              key={id}
              style={[styles.tabBtn, tab === id && styles.tabBtnActive]}
              onPress={() => setTab(id)}
            >
              <Text style={[styles.tabBtnText, tab === id && styles.tabBtnTextActive]}>{lbl}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {tab === 'inputs'
        ? <InputsScreen v={v} setV={setV} onAnalyze={() => setTab('results')} />
        : <ResultsScreen v={v} onBack={() => setTab('inputs')} />
      }
    </SafeAreaView>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// STYLES
// ══════════════════════════════════════════════════════════════════════════════
const styles = StyleSheet.create({
  root:         { flex: 1, backgroundColor: C.bg },
  header:       { backgroundColor: C.bg, borderBottomWidth: 1, borderBottomColor: C.border, paddingHorizontal: 16, paddingTop: 4, paddingBottom: 0 },
  headerBrand:  { flexDirection: 'row', alignItems: 'center', gap: 10, paddingBottom: 8 },
  headerIcon:   { width: 36, height: 36, backgroundColor: C.green, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  headerTitle:  { fontSize: 17, fontWeight: '700', color: C.text, letterSpacing: -0.5 },
  headerSub:    { fontSize: 9, color: C.muted, letterSpacing: 1.5 },
  tabBar:       { flexDirection: 'row', gap: 4, paddingBottom: 10 },
  tabBtn:       { flex: 1, paddingVertical: 9, borderRadius: 10, alignItems: 'center', backgroundColor: 'transparent' },
  tabBtnActive: { backgroundColor: C.green },
  tabBtnText:   { fontSize: 13, fontWeight: '600', color: C.muted },
  tabBtnTextActive: { color: '#fff' },

  screen:       { flex: 1, backgroundColor: C.bg },
  screenContent:{ padding: 14 },

  card:         { backgroundColor: C.surf, borderWidth: 1.5, borderColor: C.border, borderRadius: 20, padding: 18, marginBottom: 12 },

  secHeader:    { marginBottom: 16, paddingBottom: 10, borderBottomWidth: 1.5, borderBottomColor: C.border },
  secTitle:     { fontSize: 10, fontWeight: '700', color: C.muted, letterSpacing: 2, textTransform: 'uppercase' },
  secSub:       { fontSize: 11, color: C.faint, marginTop: 3 },

  fieldWrap:    { marginBottom: 16 },
  fieldLabelRow:{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 6 },
  fieldLabel:   { fontSize: 13, fontWeight: '600', color: C.text },
  fieldNote:    { fontSize: 11, color: C.green, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' },
  inputWrap:    { flexDirection: 'row', alignItems: 'center', backgroundColor: C.bg, borderWidth: 1.5, borderColor: C.border, borderRadius: 12, overflow: 'hidden' },
  input:        { flex: 1, fontSize: 15, color: C.text, paddingHorizontal: 14, height: 48, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' },
  inputAffix:   { paddingHorizontal: 12, color: C.muted, fontSize: 12, borderRightWidth: 1, borderRightColor: C.border, height: 48, textAlignVertical: 'center', lineHeight: 48 },

  zipRow:       { flexDirection: 'row', gap: 10, marginBottom: 12 },
  zipInput:     { flex: 1, backgroundColor: C.bg, borderWidth: 1.5, borderColor: C.border, borderRadius: 12, paddingHorizontal: 16, height: 50, fontSize: 18, fontWeight: '600', color: C.text, letterSpacing: 3 },
  zipBtn:       { backgroundColor: C.green, borderRadius: 12, paddingHorizontal: 20, height: 50, alignItems: 'center', justifyContent: 'center' },
  zipBtnText:   { color: '#fff', fontWeight: '700', fontSize: 14 },
  rateGrid:     { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  rateCell:     { backgroundColor: C.bg, borderRadius: 10, padding: 10, minWidth: '30%', flex: 1 },
  rateCellLabel:{ fontSize: 10, color: C.muted, fontWeight: '600', letterSpacing: 0.5 },
  rateCellValue:{ fontSize: 13, color: C.text, fontWeight: '700', marginTop: 2, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' },

  heroCard:     { borderRadius: 24, padding: 24, marginBottom: 14 },
  heroLabel:    { fontSize: 11, fontWeight: '600', color: 'rgba(255,255,255,0.7)', letterSpacing: 2, marginBottom: 6 },
  heroValue:    { fontSize: 52, fontWeight: '700', color: '#fff', letterSpacing: -2, lineHeight: 56, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' },
  heroSub:      { fontSize: 14, color: 'rgba(255,255,255,0.75)', marginTop: 6 },
  heroAddr:     { fontSize: 12, color: 'rgba(255,255,255,0.55)', marginTop: 12, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.2)', paddingTop: 10 },
  heroMeta:     { flexDirection: 'row', gap: 14, marginTop: 8 },
  heroMetaText: { fontSize: 11, color: 'rgba(255,255,255,0.6)' },

  metricGrid:   { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 12 },
  metricBox:    { width: '47%', flex: 1, borderWidth: 1.5, borderRadius: 16, padding: 14 },
  metricLabel:  { fontSize: 10, color: C.muted, fontWeight: '600', letterSpacing: 1.2, textTransform: 'uppercase', marginBottom: 6 },
  metricValue:  { fontSize: 24, fontWeight: '700', lineHeight: 26, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' },
  metricSub:    { fontSize: 11, color: C.muted, marginTop: 4 },

  resultRow:    { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: C.border },
  resultRowIndent: { paddingLeft: 12, borderLeftWidth: 2, borderLeftColor: C.border },
  resultLabel:  { fontSize: 13, color: C.muted, fontWeight: '400', flex: 1 },
  resultLabelBold: { color: C.text, fontWeight: '600' },
  resultValue:  { fontSize: 14, color: C.muted, fontWeight: '500', fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' },
  resultValueBold: { color: C.text, fontWeight: '700' },

  benchRow:     { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: C.border, gap: 12 },
  benchIcon:    { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  benchIconText:{ fontSize: 13, fontWeight: '700' },
  benchMid:     { flex: 1 },
  benchLabel:   { fontSize: 13, fontWeight: '600', color: C.text },
  benchTarget:  { fontSize: 11, color: C.faint, marginTop: 1 },
  benchValue:   { fontSize: 15, fontWeight: '700', fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' },

  primaryBtn:   { backgroundColor: C.green, borderRadius: 14, paddingVertical: 16, alignItems: 'center', marginTop: 4 },
  primaryBtnText:{ color: '#fff', fontSize: 16, fontWeight: '700', letterSpacing: 0.2 },
  ghostBtn:     { borderWidth: 1.5, borderColor: C.border, borderRadius: 14, paddingVertical: 14, alignItems: 'center', marginTop: 4 },
  ghostBtnText: { color: C.muted, fontSize: 14, fontWeight: '500' },
});
