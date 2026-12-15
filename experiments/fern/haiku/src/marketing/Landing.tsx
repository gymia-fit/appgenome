import { useWindowDimensions } from 'react-native';
import { Accordion, Brandmark, Button, Card, Grid, IconTile, Page, Row, SectionHeader, Snackbar, Txt, TopBar, useSnackbar, useTheme } from 'appgenome';
import type { IconName } from 'appgenome';

const FEATURES: { icon: IconName; title: string; body: string }[] = [
  { icon: 'home', title: 'Today, in order', body: 'Overdue care first, then what is due today. Tick a plant off with one tap.' },
  { icon: 'nutrition', title: 'Every plant, in its room', body: 'Search your collection or filter by room. Each plant keeps its own watering and feeding plan.' },
  { icon: 'calendar', title: 'The week ahead', body: 'See what is due on each of the next seven days, so a trip never leaves a plant dry.' },
  { icon: 'list', title: 'A care history', body: 'Every watering and feed is logged with its date and amount, so you always know the last time.' },
  { icon: 'settings', title: 'Your units and reminder', body: 'Amounts in millilitres or fluid ounces, and a reminder time that suits your day.' },
];

const STEPS: { title: string; body: string }[] = [
  { title: 'Add your plants', body: 'Name each plant, pick its room and light, and set how often it needs water and food.' },
  { title: 'Open Today', body: 'Fern lists what is overdue and what is due, so you know where to start.' },
  { title: 'Tick it off', body: 'Log the watering or feed with one tap. The next date moves on by itself.' },
];

const FAQ: { title: string; body: string }[] = [
  { title: 'Which devices does Fern run on?', body: 'iPhone, Android phones, and any modern web browser. The web version is the same app, so a laptop works too.' },
  { title: 'How do I set when Fern reminds me?', body: 'Open Settings and choose the reminder time. The Today and Week tabs show what is due from that time on.' },
  { title: 'Can I use fluid ounces instead of millilitres?', body: 'Yes. Settings switches every watering amount between millilitres and fluid ounces.' },
  { title: 'What is a feed?', body: 'A feed is the fertiliser you give a plant. You set how many weeks apart it goes, and Fern counts from your last one.' },
  { title: 'How many light levels are there?', body: 'Three for each plant: low, medium or bright. It helps you match a plant to the place it lives.' },
];

const Downloads = ({ onAction }: { onAction: (store: 'App Store' | 'Google Play') => void }) => (
  <Row gap="inline" wrap>
    <Button label="Download on the App Store" onPress={() => onAction('App Store')} />
    <Button label="Get it on Google Play" kind="secondary" onPress={() => onAction('Google Play')} />
  </Row>
);

/** Fern's marketing page: promise, features, how it works, download buttons and FAQ. Phone and desktop widths. */
export const Landing = () => {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const wide = width > theme.ui.layout.phone;
  const snack = useSnackbar();
  const pressDownload = (store: 'App Store' | 'Google Play') => snack.show(`Fern is not on the ${store} yet`, undefined, 'info');
  return (
    <>
      <Page>
        <TopBar leading={<Brandmark />} />
        <Txt variant="display">Every plant, on time.</Txt>
        <Txt variant="body" muted>
          Fern knows when each plant needs water and food, shows what is due today, and keeps a record of every care you have given.
        </Txt>
        <Downloads onAction={pressDownload} />
        <Txt variant="caption" muted>
          For iPhone, Android and the web.
        </Txt>

        <SectionHeader title="What Fern does" />
        <Grid
          columns={wide ? 3 : 1}
          items={FEATURES}
          keyOf={(f) => f.title}
          render={(f) => (
            <Card>
              <IconTile icon={f.icon} />
              <Txt variant="headline">{f.title}</Txt>
              <Txt variant="body" muted>
                {f.body}
              </Txt>
            </Card>
          )}
        />

        <SectionHeader title="How it works" />
        <Grid
          columns={wide ? 3 : 1}
          items={STEPS}
          keyOf={(s) => s.title}
          render={(s, i) => (
            <Card>
              <Txt variant="number">{String(i + 1)}</Txt>
              <Txt variant="headline">{s.title}</Txt>
              <Txt variant="body" muted>
                {s.body}
              </Txt>
            </Card>
          )}
        />

        <SectionHeader title="Start caring for your plants" />
        <Downloads onAction={pressDownload} />

        <SectionHeader title="Questions" />
        <Accordion items={FAQ} />

        <Txt variant="caption" muted>
          Fern · Every plant, on time.
        </Txt>
      </Page>
      <Snackbar {...snack.props} />
    </>
  );
};
