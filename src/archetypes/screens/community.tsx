import { useState } from 'react';
import { useFitnessApp } from '../../domain/fitness/copy';
import { View } from 'react-native';
import { useCommunityModel } from '../../domain/fitness/models';

import { useTheme } from '../../runtime/theme';
import { useActions } from '../../runtime/app-context';
import { Button, Card, Divider, List, Row, Tap, Txt } from '../ui/primitives';
import { Avatar, TextField } from '../ui/controls';
import { ScreenTitle } from '../ui/kit';

/* ---------- community.leaderboard: rank first, then the wall ---------- */

export const CommunityLeaderboard = () => {
  const m = useCommunityModel();
  const theme = useTheme();
  const { copy } = useFitnessApp();
  // The wall grows without end: only the posts near the screen are rendered.
  const header = (
    <>
      <ScreenTitle title="Leaderboard" />
      <Card style={{ padding: 0, gap: 0 }}>
        {m.board.map((row, i) => (
          <View key={row.name}>
            {i > 0 ? <Divider /> : null}
            <Row style={{ padding: theme.ui.space.inset, backgroundColor: row.me ? theme.colors.brandContainer : 'transparent' }}>
              <Txt variant="title" style={{ width: theme.ui.avatar.sm }} color={i === 0 ? theme.colors.brandText : undefined}>#{i + 1}</Txt>
              <Txt style={{ flex: 1, fontWeight: row.me ? '700' : '400' }}>{row.name}</Txt>
              <Txt variant="title">{row.sessions}</Txt>
            </Row>
          </View>
        ))}
      </Card>
      <Txt variant="label">Sessions in the last 30 days</Txt>
    </>
  );
  return (
    <List
      header={header}
      data={m.posts}
      keyOf={(p) => p.id}
      renderItem={(p) => (
        <Card>
          <Row style={{ justifyContent: 'space-between' }}>
            <Txt variant="label">{p.author}</Txt>
            <Tap label={`${copy.cheer} ${p.author}`} selected={p.cheeredByMe} align="flex-end" onPress={() => void m.toggleCheer(p.id)}>
              <Txt variant="label" color={p.cheeredByMe ? theme.colors.brandText : undefined}>▲ {p.cheers} {copy.cheer}</Txt>
            </Tap>
          </Row>
          <Txt>{p.body}</Txt>
        </Card>
      )}
    />
  );
};

/* ---------- community.circle: write first, warm cards ---------- */

export const CommunityCircle = () => {
  const m = useCommunityModel();
  const act = useActions('community');
  const theme = useTheme();
  const { copy } = useFitnessApp();
  const [text, setText] = useState('');
  const header = (
    <>
      <ScreenTitle title="The circle" />
      <Card tone="soft">
        <TextField label="Write a post" value={text} onChangeText={setText} placeholder={copy.composer} multiline />
        <Button label="Share" kind="secondary" {...act('share-post')} disabled={!text.trim()} onPress={() => { void m.createPost(text); setText(''); }} />
      </Card>
    </>
  );
  return (
    <List
      header={header}
      data={m.posts}
      keyOf={(p) => p.id}
      empty={<Txt muted>{copy.empty}</Txt>}
      renderItem={(p) => (
        <Card style={{ gap: theme.ui.space.stack }}>
          <Row>
            <Avatar name={p.author} size="sm" />
            <Txt variant="headline">{p.author}</Txt>
          </Row>
          <Txt>{p.body}</Txt>
          <Tap label={copy.cheer} selected={p.cheeredByMe} align="flex-start" onPress={() => void m.toggleCheer(p.id)} style={{ alignSelf: 'flex-start' }}>
            <Txt color={p.cheeredByMe ? theme.colors.brandText : theme.colors.onSurfaceMuted}>{p.cheeredByMe ? '♥' : '♡'} {copy.cheer} · {p.cheers}</Txt>
          </Tap>
        </Card>
      )}
    />
  );
};
