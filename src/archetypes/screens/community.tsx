import { useState } from 'react';
import { TextInput, View } from 'react-native';
import { useCommunityModel } from '../../domain/fitness/models';
import { useApp } from '../../runtime/app-context';
import { useTheme } from '../../runtime/theme';
import { Button, Card, Divider, Page, Row, Tap, Txt } from '../ui/primitives';
import { ScreenTitle } from '../ui/kit';

/* ---------- community.leaderboard: rank first, then the wall ---------- */

export const CommunityLeaderboard = () => {
  const m = useCommunityModel();
  const theme = useTheme();
  const { copy } = useApp();
  return (
    <Page>
      <ScreenTitle title="Leaderboard" />
      <Card style={{ padding: 0, gap: 0 }}>
        {m.board.map((row, i) => (
          <View key={row.name}>
            {i > 0 ? <Divider /> : null}
            <Row style={{ padding: theme.ui.space.inset, backgroundColor: row.me ? theme.colors.accentSoft : 'transparent' }}>
              <Txt variant="title" style={{ width: theme.ui.avatar.sm }} color={i === 0 ? theme.colors.accentText : undefined}>#{i + 1}</Txt>
              <Txt style={{ flex: 1, fontWeight: row.me ? '700' : '400' }}>{row.name}</Txt>
              <Txt variant="title">{row.sessions}</Txt>
            </Row>
          </View>
        ))}
      </Card>
      <Txt variant="label">Sessions in the last 30 days</Txt>
      {m.posts.map((p) => (
        <Card key={p.id}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Txt variant="label">{p.author}</Txt>
            <Tap label={`${copy.cheer} ${p.author}`} selected={p.cheeredByMe} align="flex-end" onPress={() => void m.toggleCheer(p.id)}>
              <Txt variant="label" color={p.cheeredByMe ? theme.colors.accentText : undefined}>▲ {p.cheers} {copy.cheer}</Txt>
            </Tap>
          </Row>
          <Txt>{p.body}</Txt>
        </Card>
      ))}
    </Page>
  );
};

/* ---------- community.circle: write first, warm cards ---------- */

export const CommunityCircle = () => {
  const m = useCommunityModel();
  const theme = useTheme();
  const { copy } = useApp();
  const [text, setText] = useState('');
  return (
    <Page>
      <ScreenTitle title="The circle" />
      <Card tone="soft">
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder={copy.composer}
          placeholderTextColor={theme.colors.textMuted}
          accessibilityLabel="Write a post"
          multiline
          style={[theme.type.body, { minHeight: theme.system.size.row2 }]}
        />
        <Button label="Share" kind="secondary" disabled={!text.trim()} onPress={() => { void m.createPost(text); setText(''); }} />
      </Card>
      {m.posts.length === 0 ? <Txt muted>{copy.empty}</Txt> : null}
      {m.posts.map((p) => (
        <Card key={p.id} style={{ gap: theme.ui.space.stack }}>
          <Row>
            <View style={{ width: theme.ui.avatar.sm, height: theme.ui.avatar.sm, borderRadius: theme.ui.avatar.sm / 2, backgroundColor: theme.colors.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
              <Txt variant="title">{p.author[0]}</Txt>
            </View>
            <Txt variant="headline">{p.author}</Txt>
          </Row>
          <Txt>{p.body}</Txt>
          <Tap label={copy.cheer} selected={p.cheeredByMe} align="flex-start" onPress={() => void m.toggleCheer(p.id)} style={{ alignSelf: 'flex-start' }}>
            <Txt color={p.cheeredByMe ? theme.colors.accentText : theme.colors.textMuted}>{p.cheeredByMe ? '♥' : '♡'} {copy.cheer} · {p.cheers}</Txt>
          </Tap>
        </Card>
      ))}
    </Page>
  );
};
