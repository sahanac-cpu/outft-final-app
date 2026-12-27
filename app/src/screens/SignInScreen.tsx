import React, { useState } from 'react';
import {
  ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
} from 'react-native';
import { colors, fonts } from '../theme';
import { useApp } from '../state';
import * as api from '../api';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const USERNAME_RE = /^[a-z0-9._]{3,24}$/;
const CREAM = colors.creamDark;
const PH = 'rgba(240,235,227,0.35)';

type Mode = 'welcome' | 'login' | 'forgot' | 'identity' | 'personality' | 'goals' | 'account';
const ORDER: Mode[] = ['identity', 'personality', 'goals', 'account'];

function Field(p: any) {
  return <View style={s.field}><TextInput style={s.input} placeholderTextColor={PH} autoCorrect={false} {...p} /></View>;
}

export default function SignInScreen() {
  const { onSignedIn, navigate, showToast } = useApp();
  const [mode, setMode] = useState<Mode>('welcome');
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [personality, setPersonality] = useState('');
  const [goals, setGoals] = useState<string[]>([]);
  const [insp, setInsp] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const back = () => {
    setError('');
    const i = ORDER.indexOf(mode);
    setMode(i > 0 ? ORDER[i - 1] : 'welcome');
  };
  const toggleGoal = (g: string) => setGoals((cur) => cur.includes(g) ? cur.filter((x) => x !== g) : cur.length < 3 ? [...cur, g] : cur);

  const uname = username.trim().toLowerCase();
  const canNext: Record<Mode, boolean> = {
    welcome: true,
    forgot: EMAIL_RE.test(email.trim()),
    login: EMAIL_RE.test(email.trim()) && password.length >= 6,
    identity: name.trim().length > 0 && USERNAME_RE.test(uname),
    personality: !!personality,
    goals: goals.length > 0,
    account: EMAIL_RE.test(email.trim()) && password.length >= 8,
  };

  const finish = async () => {
    setBusy(true); setError('');
    try {
      let uid: string;
      if (mode === 'login') uid = await api.signIn(email, password);
      else {
        uid = await api.signUp({ email, password, username: uname, displayName: name, personality, goals, inspirations: insp });
        showToast('welcome, ' + name.trim().split(/\s+/)[0].toLowerCase());
      }
      navigate('home');
      await onSignedIn(uid);
    } catch (e: any) {
      setError(e.message ?? 'Something went wrong.');
    } finally { setBusy(false); }
  };
  const next = () => {
    if (!canNext[mode]) return;
    setError('');
    if (mode === 'forgot') {
      setBusy(true); setInfo('');
      api.resetPassword(email).then(() => setInfo('If that email has an account, a reset link is on its way.'))
        .catch((e) => setError(e.message ?? 'Could not send reset email.')).finally(() => setBusy(false));
      return;
    }
    if (mode === 'login' || mode === 'account') return finish();
    const i = ORDER.indexOf(mode);
    setMode(ORDER[i + 1]);
  };
  const stepNo = ORDER.indexOf(mode) + 1;

  if (mode === 'welcome') {
    return (
      <View style={s.root}>
        <View style={s.stepOne}>
          <View style={s.brand}>
            <Text style={s.kicker}>STYLE DNA</Text>
            <Text style={s.wordmark}>outft.</Text>
            <Text style={s.tagline}>Your wardrobe leaves a trace.{'\n'}Start seeing the pattern.</Text>
          </View>
          <View style={s.actions}>
            <Pressable style={[s.pill, s.pillFilled]} onPress={() => setMode('identity')}>
              <Text style={s.pillFilledText}>Create your trace</Text>
            </Pressable>
            <Pressable style={[s.pill, s.pillOutline]} onPress={() => setMode('login')}>
              <Text style={s.pillOutlineText}>I already have an account</Text>
            </Pressable>
            <Text style={s.legal}>By continuing, you agree to the Terms of Use and Privacy Policy.</Text>
          </View>
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={s.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={s.stepTwo} keyboardShouldPersistTaps="handled">
        <Pressable onPress={mode === 'login' || mode === 'forgot' ? () => { setError(''); setInfo(''); setMode(mode === 'forgot' ? 'login' : 'welcome'); } : back} hitSlop={14} style={s.back}>
          <Text style={s.backGlyph}>←</Text>
        </Pressable>
        {mode !== 'login' && mode !== 'forgot' && <Text style={s.kicker}>STEP {stepNo} OF 4</Text>}

        {mode === 'login' && (<>
          <Text style={s.heading}>Welcome back.</Text>
          <Field value={email} onChangeText={setEmail} placeholder="email" keyboardType="email-address" autoCapitalize="none" />
          <Field value={password} onChangeText={setPassword} placeholder="password" secureTextEntry autoCapitalize="none" />
          <Pressable onPress={() => { setError(''); setMode('forgot'); }} hitSlop={10} style={{ marginBottom: 20 }}>
            <Text style={{ fontFamily: fonts.sans, fontSize: 12, color: CREAM, opacity: 0.7 }}>Forgot password?</Text>
          </Pressable>
        </>)}

        {mode === 'forgot' && (<>
          <Text style={s.heading}>Reset password.</Text>
          <Field value={email} onChangeText={setEmail} placeholder="email" keyboardType="email-address" autoCapitalize="none" />
          {!!info && <Text style={[s.sub, { marginTop: 0 }]}>{info}</Text>}
        </>)}

        {mode === 'identity' && (<>
          <Text style={s.heading}>Who are you?</Text>
          <Field value={name} onChangeText={setName} placeholder="your name" />
          <Field value={username} onChangeText={(t: string) => setUsername(t.replace(/\s/g, ''))} placeholder="username (a–z, 0–9, . _)" autoCapitalize="none" />
          {username.length > 0 && !USERNAME_RE.test(uname) && <Text style={s.error}>3–24 characters: letters, numbers, . and _</Text>}
        </>)}

        {mode === 'personality' && (<>
          <Text style={s.heading}>Your style personality.</Text>
          <Text style={s.sub}>Pick the one that sounds most like you. Your DNA will sharpen it.</Text>
          {api.PERSONALITIES.map((p) => (
            <Pressable key={p.key} style={[s.card, personality === p.key && s.cardOn]} onPress={() => setPersonality(p.key)}>
              <Text style={[s.cardTitle, personality === p.key && { color: colors.ink }]}>{p.label}</Text>
              <Text style={[s.cardSub, personality === p.key && { color: colors.muted }]}>{p.blurb}</Text>
            </Pressable>
          ))}
        </>)}

        {mode === 'goals' && (<>
          <Text style={s.heading}>What brings you here?</Text>
          <Text style={s.sub}>Choose up to three.</Text>
          <View style={s.chips}>
            {api.GOALS.map((g) => (
              <Pressable key={g} style={[s.chip, goals.includes(g) && s.chipOn]} onPress={() => toggleGoal(g)}>
                <Text style={[s.chipText, goals.includes(g) && { color: colors.ink }]}>{g}</Text>
              </Pressable>
            ))}
          </View>
          <Field value={insp} onChangeText={setInsp} placeholder="style inspirations (optional)" />
        </>)}

        {mode === 'account' && (<>
          <Text style={s.heading}>Save your trace.</Text>
          <Field value={email} onChangeText={setEmail} placeholder="email" keyboardType="email-address" autoCapitalize="none" />
          <Field value={password} onChangeText={setPassword} placeholder="password (8+ characters)" secureTextEntry autoCapitalize="none" />
        </>)}

        {!!error && <Text style={s.error}>{error}</Text>}
        <Pressable style={[s.pill, s.pillFilled, s.continueBtn, (!canNext[mode] || busy) && { opacity: 0.35 }]} onPress={next} disabled={!canNext[mode] || busy}>
          {busy ? <ActivityIndicator color={colors.ink} /> : <Text style={s.pillFilledText}>{mode === 'login' ? 'Log in' : mode === 'forgot' ? 'Send reset link' : mode === 'account' ? 'Create account' : 'Continue'}</Text>}
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.ink },

  // Step 1
  stepOne: { flex: 1, paddingHorizontal: 28, justifyContent: 'space-between' },
  brand: { paddingTop: 120 },
  kicker: {
    fontFamily: fonts.sans, fontSize: 10, letterSpacing: 4,
    color: colors.sand, textTransform: 'uppercase', marginBottom: 14,
  },
  wordmark: { fontFamily: fonts.serifLight, fontSize: 64, color: CREAM },
  tagline: {
    fontFamily: fonts.serifItalic, fontSize: 22, lineHeight: 34,
    color: CREAM, opacity: 0.75, marginTop: 16,
  },
  actions: { paddingBottom: 40, gap: 12 },
  pill: {
    borderRadius: 999, paddingVertical: 16,
    alignItems: 'center', justifyContent: 'center', width: '100%',
  },
  pillFilled: { backgroundColor: CREAM },
  pillFilledText: {
    fontFamily: fonts.sansMedium, fontSize: 13, letterSpacing: 1, color: colors.ink,
  },
  pillOutline: { borderWidth: 1, borderColor: 'rgba(240,235,227,0.3)' },
  pillOutlineText: {
    fontFamily: fonts.sansMedium, fontSize: 13, letterSpacing: 1, color: CREAM,
  },
  guest: { alignItems: 'center', paddingVertical: 10 },
  guestText: {
    fontFamily: fonts.sans, fontSize: 11, letterSpacing: 2,
    color: 'rgba(240,235,227,0.55)', textTransform: 'uppercase',
  },
  legal: {
    fontFamily: fonts.sans, fontSize: 9, letterSpacing: 0.4,
    color: 'rgba(240,235,227,0.45)', textAlign: 'center', marginTop: 4,
  },

  // Step 2
  stepTwo: { paddingHorizontal: 28, paddingTop: 64, paddingBottom: 40 },
  back: { alignSelf: 'flex-start', marginBottom: 28 },
  backGlyph: { fontSize: 22, color: CREAM },
  heading: { fontFamily: fonts.serif, fontSize: 30, color: CREAM, marginBottom: 36 },
  field: { marginBottom: 28 },
  input: {
    borderBottomWidth: 1, borderBottomColor: 'rgba(240,235,227,0.3)',
    paddingVertical: 10, color: CREAM,
    fontFamily: fonts.serif, fontSize: 17, backgroundColor: 'transparent',
  },
  error: {
    fontFamily: fonts.sans, fontSize: 10, letterSpacing: 0.5,
    color: colors.error, marginTop: 6,
  },
  continueBtn: { marginTop: 12 },
  sub: { fontFamily: fonts.serifItalic, fontSize: 15, color: CREAM, opacity: 0.7, marginTop: -22, marginBottom: 22 },
  card: { borderWidth: 1, borderColor: 'rgba(240,235,227,0.25)', borderRadius: 12, padding: 14, marginBottom: 10 },
  cardOn: { backgroundColor: CREAM, borderColor: CREAM },
  cardTitle: { fontFamily: fonts.serif, fontSize: 18, color: CREAM },
  cardSub: { fontFamily: fonts.sans, fontSize: 12, color: 'rgba(240,235,227,0.6)', marginTop: 2 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 28 },
  chip: { borderWidth: 1, borderColor: 'rgba(240,235,227,0.3)', borderRadius: 999, paddingVertical: 9, paddingHorizontal: 14 },
  chipOn: { backgroundColor: CREAM, borderColor: CREAM },
  chipText: { fontFamily: fonts.sans, fontSize: 12, color: CREAM },
});
