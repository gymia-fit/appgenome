import { useState } from 'react';
import { Linking, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { APPS, APP_IDS } from '../apps';
import { fitnessCatalog } from '../domain/fitness/catalog';
import { parseInstruction } from '../engine/chat';
import { structuralDistance } from '../engine/generate';
import { applyOps } from '../engine/ops';
import type { AppSpec } from '../engine/spec';
import { validateSpec } from '../engine/validate';
import { AppRuntime } from '../runtime/AppRuntime';

const SOURCE_URL = 'https://github.com/gymia-fit/appgenome';

/**
 * Owner studio: every generated app live in a phone frame, with the chat box
 * that edits it through validated operations. This is the loop a gym owner
 * would use; the instruction parser can be swapped for an LLM adapter.
 */

type Log = { text: string; kind: 'you' | 'ok' | 'no' | 'info' };

const PHONE = { width: 390, height: 780 };

const AppColumn = ({ id, spec, onChange }: { id: string; spec: AppSpec; onChange: (s: AppSpec) => void }) => {
  const entry = APPS[id]!;
  const [text, setText] = useState('');
  const [log, setLog] = useState<Log[]>([]);
  const issues = validateSpec(spec, fitnessCatalog);

  const send = () => {
    const instruction = text.trim();
    if (!instruction) return;
    const parsed = parseInstruction(instruction, spec, fitnessCatalog);
    const next: Log[] = [{ text: instruction, kind: 'you' }];
    if (parsed.unknown) {
      next.push({ text: 'I did not understand that. Try "make it calmer", "use a tab bar", "blue accent", "move streak to the top", "journal progress".', kind: 'info' });
    } else {
      const result = applyOps(spec, parsed.ops, fitnessCatalog);
      if (result.applied.length > 0) next.push({ text: `Done: ${parsed.understood.join(', ')}`, kind: 'ok' });
      for (const r of result.rejected) next.push({ text: `Refused: ${r.reason}`, kind: 'no' });
      onChange(result.spec);
    }
    setLog((l) => [...next.reverse(), ...l].slice(0, 12));
    setText('');
  };

  return (
    <View style={styles.column}>
      <View style={styles.meta}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 12 }}>
          <Text style={styles.title}>{spec.brand.name}</Text>
          {Platform.OS === 'web' ? (
            <Text accessibilityRole="link" style={styles.link} onPress={() => void Linking.openURL(`${window.location.pathname}?app=${id}`)}>
              open full screen ↗
            </Text>
          ) : null}
        </View>
        <Text style={styles.small}>
          {spec.navigation.archetype} · {spec.screens.home?.archetype} · {spec.tokens.font} · {spec.copy.tone} · #{spec.fingerprint}
        </Text>
      </View>
      <View style={styles.phone}>
        <AppRuntime key={`${spec.navigation.archetype}:${spec.navigation.destinations.join(',')}`} spec={spec} logo={entry.logo} photo={entry.photo} />
      </View>
      <View style={styles.chat}>
        <View style={styles.row}>
          <TextInput
            value={text}
            onChangeText={setText}
            onSubmitEditing={send}
            placeholder={`Tell ${spec.brand.name} what to change…`}
            placeholderTextColor="#8a8f98"
            accessibilityLabel={`Instruction for ${spec.brand.name}`}
            style={styles.input}
          />
          <Pressable accessibilityRole="button" onPress={send} style={styles.send}>
            <Text style={styles.sendText}>Send</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={() => { onChange(entry.spec); setLog([]); }} style={styles.reset}>
            <Text style={styles.small}>Reset</Text>
          </Pressable>
        </View>
        {issues.filter((i) => i.level === 'error').map((i) => (
          <Text key={i.code + i.path} style={[styles.small, { color: '#e5484d' }]}>⛔ {i.message}</Text>
        ))}
        {log.map((l, i) => (
          <Text key={i} style={[styles.small, l.kind === 'you' ? styles.you : l.kind === 'ok' ? styles.ok : l.kind === 'no' ? styles.no : null]}>
            {l.kind === 'you' ? '› ' : ''}{l.text}
          </Text>
        ))}
      </View>
    </View>
  );
};

export const Studio = () => {
  const [specs, setSpecs] = useState<Record<string, AppSpec>>(() => Object.fromEntries(APP_IDS.map((id) => [id, APPS[id]!.spec])));
  const ids = APP_IDS;
  const simple = specs['corner-gym'];
  const complex = specs['apex-lab'];
  const distance = simple && complex ? structuralDistance(simple, complex) : null;
  return (
    <ScrollView style={styles.page} contentContainerStyle={{ padding: 24, gap: 16 }}>
      <Text style={styles.h1}>appgenome studio</Text>
      <Text style={styles.small}>
        {ids.length} apps, one business-logic core, one runtime. Each was generated from a logo, a photo and the features its gym offers.
        {distance !== null ? `  Simple ↔ complex structural distance: ${distance.toFixed(2)} (0 = same app, 1 = nothing shared).` : ''}
      </Text>
      <Text style={styles.small}>
        Edit any app by chat, e.g. “make it purple and use a tab bar” or “move the streak to the top”. Everything runs in your browser.{'  '}
        <Text accessibilityRole="link" style={styles.link} onPress={() => void Linking.openURL(SOURCE_URL)}>
          Source on GitHub ↗
        </Text>
      </Text>
      <View style={styles.columns}>
        {ids.map((id) => (
          <AppColumn key={id} id={id} spec={specs[id]!} onChange={(s) => setSpecs((all) => ({ ...all, [id]: s }))} />
        ))}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#0f1115' },
  h1: { color: '#f3f4f6', fontSize: 24, fontWeight: '800' },
  link: { color: '#60a5fa', fontSize: 13, fontWeight: '600' },
  columns: { flexDirection: 'row', flexWrap: 'wrap', gap: 32 },
  column: { width: PHONE.width, gap: 10 },
  meta: { gap: 2 },
  title: { color: '#f3f4f6', fontSize: 18, fontWeight: '700' },
  small: { color: '#a1a7b3', fontSize: 12, lineHeight: 17 },
  phone: { width: PHONE.width, height: PHONE.height, borderRadius: 36, overflow: 'hidden', borderWidth: 8, borderColor: '#2a2e36' },
  chat: { gap: 6 },
  row: { flexDirection: 'row', gap: 6, alignItems: 'center' },
  input: { flex: 1, height: 40, borderRadius: 10, backgroundColor: '#1b1f27', color: '#f3f4f6', paddingHorizontal: 12, fontSize: 14 },
  send: { height: 40, paddingHorizontal: 14, borderRadius: 10, backgroundColor: '#3b82f6', justifyContent: 'center' },
  sendText: { color: '#ffffff', fontWeight: '700' },
  reset: { height: 40, paddingHorizontal: 8, justifyContent: 'center' },
  you: { color: '#f3f4f6' },
  ok: { color: '#46a758' },
  no: { color: '#f5a524' },
});
