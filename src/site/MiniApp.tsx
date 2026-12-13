import { useState } from 'react';
import { Badge, Switch } from '../archetypes/ui/controls';
import { IconTile, ListRow } from '../archetypes/ui/kit';
import { Button, Card, Chip, ProgressLine, Row, Txt } from '../archetypes/ui/primitives';

/** The hero preview's width, in body-text lines. */
export const PREVIEW_EMS = 22;

/** The same small screen in any brand, so only the design differs between previews. */
export const MiniApp = () => {
  const [on, setOn] = useState(true);
  const [chip, setChip] = useState('Work');
  return (
    <>
      <Card>
        <Txt variant="label">Today</Txt>
        <Txt variant="number">4 of 5 done</Txt>
        <ProgressLine value={0.8} />
      </Card>
      <Row gap="inline" style={{ flexWrap: 'wrap' }}>
        {['Work', 'Home'].map((x) => <Chip key={x} label={x} active={chip === x} onPress={() => setChip(x)} />)}
      </Row>
      <Card list>
        <ListRow leading={<IconTile icon="inbox" />} title="Inbox" subtitle="3 tasks" onPress={() => undefined} />
        <ListRow leading={<IconTile icon="cart" />} title="Groceries" subtitle="1 due today" trailing={<Badge value={1} />} onPress={() => undefined} last />
      </Card>
      <Switch label="Reminders" value={on} onChange={setOn} />
      <Button label="Add a task" onPress={() => undefined} />
    </>
  );
};
