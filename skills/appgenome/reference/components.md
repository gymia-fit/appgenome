# appgenome components

Generated from the code (`npm run skill`). Every usage example is compiled against the real API by the tests. Import everything from `appgenome`.

## ZoomView (zoom)

A drawing larger than the screen (a graph, a map, a plan) shown whole and zoomed the way phones do it: fitted to the width at first, pinch or double-tap to zoom, one finger pans once zoomed. Never put such a drawing in a sideways scroller.

```tsx
import { Card, Txt, ZoomView } from 'appgenome';

export const Example = () => (
  <ZoomView width={900} height={400} label="the floor plan">
    <Card>
      <Txt>Studio A</Txt>
    </Card>
  </ZoomView>
);
```

Accessibility: Zoom in, zoom out and show-all buttons do with one pointer what a pinch does (WCAG 2.5.1); each is labelled with what it zooms.

### ZoomView

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| children | `ReactNode` | yes |  |  |
| height | `number` | yes |  |  |
| label | `string` | yes |  | What the content is, read out with the zoom buttons. |
| width | `number` | yes |  | The content's own size. |
| maxHeight | `number` |  |  | The frame's tallest; defaults to the content's height at fit. |
| maxScale | `number` |  | `3` | The largest zoom, relative to the content's own size. |
| screen | `{ height: number; onClose: () => void }` |  |  | Internal: drawn full screen, the frame this tall and the content fitted whole. |

## Card (surface)

The base every grouped block sits on. Whether it is outlined, tonal, raised or flat, and its corner, come from the brand.

```tsx
import { Card, Txt } from 'appgenome';

export const Example = () => (
  <Card>
    <Txt>A card on the page</Txt>
  </Card>
);
```

Accessibility: A plain container: not announced. Give it onPress and an accessibilityLabel to make the whole card one button.

### Card

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| children | `ReactNode` | yes |  |  |
| accessibilityLabel | `string` |  |  |  |
| list | `boolean` |  |  | A grouped list of rows (ListRow). Keeps the card's side inset so rows never touch its edges, trims the vertical inset to the tight step (each row has its own vertical padding) and drops the gap (rows bring their own dividers). |
| media | `ReactNode` |  |  | A picture across the top, edge to edge: no padding around it, clipped to the card's corners (the top ones only; the content below keeps its inset). |
| onPress | `() => void` |  |  |  |
| status | `'success' \| 'warning' \| 'danger'` |  |  | A state the whole card is in (over its limit: danger; nearly: warning; met: success). Drawn as an outline in the status colour on the card's own surface, so the content's colours and their contrast stay as they are. |
| style | `StyleProp<ViewStyle>` |  |  |  |
| tone | `'surface' \| 'alt' \| 'accent' \| 'soft'` |  | `'surface'` |  |

## Button (button)

One primary action per screen; secondary and ghost for the rest; danger for destructive confirms. Shape, icon and press depth come from the brand.

```tsx
import { Button, Row } from 'appgenome';

export const Example = () => (
  <>
    <Button label="Start workout" onPress={() => undefined} />
    <Row gap="inline">
      <Button label="Schedule" kind="secondary" onPress={() => undefined} style={{ flex: 1 }} />
      <Button label="Skip" kind="ghost" onPress={() => undefined} style={{ flex: 1 }} />
    </Row>
  </>
);
```

Accessibility: Role button, label from `label`, disabled state announced. Height never drops below the 44/48 pt touch target.

### Button

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| label | `string` | yes |  |  |
| onPress | `() => unknown` | yes |  | What the action does. Return a promise and the engine designs the rest (theme.ui.feedback): no double runs, a spinner only when it is slow, a check and a haptic when it is done, a failure glyph (and a shake on iOS) when it rejects. Show the reason for a failure yourself. |
| action | `string` |  |  | A stable id for the action. The same action shown twice (a call to action repeated per section) counts once. Absent = the label. |
| disabled | `boolean` |  |  |  |
| emphasis | `Emphasis` |  |  | How much the action matters here: at most one high and two medium actions per screen, sheet or dialog. |
| kind | `ButtonKind` |  |  | Shorthand for an emphasis and a tone. danger: a destructive confirm, filled with the danger colour and labelled with the verb. |
| style | `StyleProp<ViewStyle>` |  |  |  |
| tone | `ActionTone` |  |  | brand (the app's own action), neutral (quiet) or danger (destructive). |

## IconTile, IconButton, Icon (icon-tile)

An icon on a tinted tile (lists, shortcuts), an icon-only button, or a bare icon. Icon names are the Lucide names used across the library.

```tsx
import { IconButton, IconTile, Row } from 'appgenome';

export const Example = () => (
  <Row gap="inline">
    <IconTile icon="train" />
    <IconTile icon="classes" large />
    <IconButton icon="menu" label="Menu" tone="filled" onPress={() => undefined} />
  </Row>
);
```

Accessibility: IconTile is decorative. IconButton requires `label`, read as its name; its hit area is at least 44 pt even when the icon is smaller.

### IconTile

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| icon | `IconSource` | yes |  |  |
| large | `boolean` |  |  |  |
| tone | `'soft' \| 'accent' \| 'alt'` |  |  |  |

### IconButton

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| icon | `IconSource` | yes |  |  |
| label | `string` | yes |  |  |
| onPress | `() => void` | yes |  |  |
| selected | `boolean` |  |  | On or off. Makes it a toggle button (`aria-pressed`). |
| selectedIcon | `IconSource` |  |  | Drawn while selected instead of filling `icon`. |
| tone | `IconButtonTone` |  | `'plain'` | `tint`: no fill, the glyph in the accent. In a top bar the platform decides (barTone). |

### Icon

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| name | `IconSource` | yes |  |  |
| color | `string` |  |  |  |
| fill | `string` |  |  |  |
| px | `number` |  |  |  |
| size | `IconSize` |  | `'lg'` |  |
| strokeWidth | `number` |  |  |  |

## Chip (chip)

Filters and quick choices. The active chip settles with the brand’s select motion.

```tsx
import { useState } from 'react';
import { Chip, Row } from 'appgenome';

export const Example = () => {
  const [on, setOn] = useState('Strength');
  return (
    <Row gap="inline">
      {['Strength', 'Mobility', 'Cardio'].map((x) => (
        <Chip key={x} label={x} active={on === x} onPress={() => setOn(x)} />
      ))}
    </Row>
  );
};
```

Accessibility: Role button with a selected state.

### Chip

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| label | `string` | yes |  |  |
| active | `boolean` |  |  |  |
| onPress | `() => void` |  |  |  |

## Txt (text)

All text. Pick a role (display, title, headline, body, label, caption, number…); size, weight, face and line height come from the brand’s type scale and respect the system text size.

```tsx
import { Txt } from 'appgenome';

export const Example = () => (
  <>
    <Txt variant="display">Upper body</Txt>
    <Txt>Body text reads at the size members chose.</Txt>
    <Txt variant="caption" muted>45 min · 6 moves</Txt>
  </>
);
```

Accessibility: Scales with Dynamic Type / font scale, capped per role so headlines do not overflow.

### Txt

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| children | `ReactNode` | yes |  |  |
| color | `string` |  |  |  |
| muted | `boolean` |  |  |  |
| numberOfLines | `number` |  |  |  |
| style | `StyleProp<TextStyle>` |  |  |  |
| variant | `TxtVariant` |  | `'body'` |  |

## Switch (switch)

An on/off setting with its label (and optional hint) in one row.

```tsx
import { useState } from 'react';
import { Card, Switch } from 'appgenome';

export const Example = () => {
  const [on, setOn] = useState(true);
  return (
    <Card>
      <Switch label="Workout reminders" hint="On the days you usually train" value={on} onChange={setOn} />
    </Card>
  );
};
```

Accessibility: Role switch with checked state; the whole row is the target.

### Switch

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| label | `string` | yes |  |  |
| onChange | `(v: boolean) => void` | yes |  |  |
| value | `boolean` | yes |  |  |
| hint | `string` |  |  |  |

## Checkbox (checkbox)

Independent yes/no choices in a list.

```tsx
import { useState } from 'react';
import { Card, Checkbox } from 'appgenome';

export const Example = () => {
  const [on, setOn] = useState(true);
  return (
    <Card>
      <Checkbox label="Class changes" checked={on} onChange={setOn} />
    </Card>
  );
};
```

Accessibility: Role checkbox with checked state; the label is part of the target.

### Checkbox

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| checked | `boolean` | yes |  |  |
| label | `string` | yes |  |  |
| onChange | `(v: boolean) => void` | yes |  |  |
| labelHidden | `boolean` |  | `false` | The box alone (a task row's mark): the label is only read out, and the touch area is the box's. |

## RadioGroup (radio)

One choice out of a few, all visible.

```tsx
import { useState } from 'react';
import { RadioGroup } from 'appgenome';

export const Example = () => {
  const [time, setTime] = useState<'am' | 'pm'>('am');
  return (
    <RadioGroup
      label="Reminder time"
      value={time}
      onChange={setTime}
      options={[{ value: 'am', label: 'Morning' }, { value: 'pm', label: 'Evening' }]}
    />
  );
};
```

Accessibility: Radio group with a name from `label`; each option has role radio and checked state.

### RadioGroup

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| label | `string` | yes |  |  |
| onChange | `(v: T) => void` | yes |  |  |
| options | `readonly { value: T; label: string; swatch?: string }[]` | yes |  |  |
| value | `T` | yes |  |  |

## Slider (slider)

A value on a range, with its current value shown. Stepper buttons keep it usable without dragging.

```tsx
import { useState } from 'react';
import { Slider } from 'appgenome';

export const Example = () => {
  const [effort, setEffort] = useState(6);
  return <Slider label="Effort" value={effort} min={1} max={10} onChange={setEffort} format={(v) => `${v}/10`} />;
};
```

Accessibility: Adjustable role with value text from `format`; increment/decrement actions for screen readers.

### Slider

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| label | `string` | yes |  |  |
| max | `number` | yes |  |  |
| min | `number` | yes |  |  |
| onChange | `(v: number) => void` | yes |  |  |
| value | `number` | yes |  |  |
| format | `(v: number) => string` |  | `(v: number) => String(v)` |  |
| labelHidden | `boolean` |  | `false` | The row it sits in already says what it is: the label is only read out. |
| step | `number` |  | `1` |  |

## ProgressLine (progress)

Progress toward a goal. The fill animates with the brand’s fill motion.

```tsx
import { ProgressLine } from 'appgenome';

export const Example = () => <ProgressLine value={0.6} />;
```

Accessibility: Progress bar role with the value as a percentage.

### ProgressLine

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| value | `number` | yes |  |  |
| color | `string` |  |  |  |

## Spinner (spinner)

Waiting on something short. For whole screens use Skeleton instead.

```tsx
import { Spinner } from 'appgenome';

export const Example = () => <Spinner label="Saving" />;
```

Accessibility: Announced with `label` (default “Loading”).

### Spinner

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| label | `string` |  |  |  |

## TextField (text-field)

Text input with a visible label, placeholder and an error under the field.

```tsx
import { useState } from 'react';
import { TextField } from 'appgenome';

export const Example = () => {
  const [email, setEmail] = useState('');
  return <TextField label="Email" value={email} onChangeText={setEmail} placeholder="you@example.com" error={email && !email.includes('@') ? 'Add the part with @' : undefined} />;
};
```

Accessibility: Labelled by `label`; the error is announced and kept next to the field.

### TextField

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| label | `string` | yes |  |  |
| onChangeText | `(v: string) => void` | yes |  |  |
| value | `string` | yes |  |  |
| autoCapitalize | `'none' \| 'sentences' \| 'words' \| 'characters' \| undefined` |  |  | Can tell TextInput to automatically capitalize certain characters. characters: all characters, words: first letter of each word sentences: first letter of each sentence (default) none: don't auto capitalize anything  https://reactnative.dev/docs/textinput#autocapitalize |
| autoComplete | `\| 'additional-name' \| 'address-line1' \| 'address-line2' \| 'birthdate-day' \| 'birthdate-…` |  |  | Specifies autocomplete hints for the system, so it can provide autofill. On Android, the system will always attempt to offer autofill by using heuristics to identify the type of content. To disable autocomplete, set autoComplete to off.  The following values work across platforms:  - `additional-name` - `address-line1` - `address-line2` - `cc-number` - `country` - `current-password` - `email` - `family-name` - `given-name` - `honorific-prefix` - `honorific-suffix` - `name` - `new-password` - `off` - `one-time-code` - `postal-code` - `street-address` - `tel` - `username`  The following values work on iOS only:  - `nickname` - `organization` - `organization-title` - `url`  The following values work on Android only:  - `birthdate-day` - `birthdate-full` - `birthdate-month` - `birthdate-year` - `cc-csc` - `cc-exp` - `cc-exp-day` - `cc-exp-month` - `cc-exp-year` - `gender` - `name-family` - `name-given` - `name-middle` - `name-middle-initial` - `name-prefix` - `name-suffix` - `password` - `password-new` - `postal-address` - `postal-address-country` - `postal-address-extended` - `postal-address-extended-postal-code` - `postal-address-locality` - `postal-address-region` - `sms-otp` - `tel-country-code` - `tel-national` - `tel-device` - `username-new` |
| autoFocus | `boolean \| undefined` |  |  | If true, focuses the input on componentDidMount. The default value is false. |
| error | `string \| readonly string[]` |  |  | One message, or several (drawn as a list). Empty means no error. |
| keyboardType | `KeyboardTypeOptions \| undefined` |  |  | enum("default", 'numeric', 'email-address', "ascii-capable", 'numbers-and-punctuation', 'url', 'number-pad', 'phone-pad', 'name-phone-pad', 'decimal-pad', 'twitter', 'web-search', 'visible-password') Determines which keyboard to open, e.g.numeric. The following values work across platforms: - default - numeric - email-address - phone-pad The following values work on iOS: - ascii-capable - numbers-and-punctuation - url - number-pad - name-phone-pad - decimal-pad - twitter - web-search The following values work on Android: - visible-password |
| labelHidden | `boolean` |  |  | Search only: the magnifier and placeholder say what it is; the label stays for screen readers. |
| leading | `ReactNode` |  |  |  |
| maxLength | `number \| undefined` |  |  | Limits the maximum number of characters that can be entered. Use this instead of implementing the logic in JS to avoid flicker. |
| multiline | `boolean` |  |  |  |
| onSubmit | `() => void` |  |  |  |
| onSubmitEditing | `((e: TextInputSubmitEditingEvent) => void) \| undefined` |  |  | Callback that is called when the text input's submit button is pressed. |
| placeholder | `string` |  |  |  |
| radius | `number` |  |  | Override the corner (the search field uses its own shape gene). |
| ref | `Ref<TextInput>` |  |  | The underlying TextInput: `ref.current?.focus()`. |
| returnKeyType | `ReturnKeyTypeOptions \| undefined` |  |  | enum('default', 'go', 'google', 'join', 'next', 'route', 'search', 'send', 'yahoo', 'done', 'emergency-call') Determines how the return key should look. |
| secureTextEntry | `boolean \| undefined` |  |  | If true, the text input obscures the text entered so that sensitive text like passwords stay secure. The default value is false. |
| trailing | `ReactNode` |  |  |  |
| unit | `string` |  |  | The value's unit ("kg", "min"): inside the box after the value, or after the box, as the brand's unit gene says. |

## Badge (badge)

A count or short status. With no value it is a dot.

```tsx
import { Badge, Row } from 'appgenome';

export const Example = () => (
  <Row gap="inline">
    <Badge value={3} />
    <Badge value="New" />
    <Badge />
  </Row>
);
```

Accessibility: Read as its value; a dot is decorative, so say what it means in the row it sits on.

### Badge

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| tone | `BadgeTone` |  | `'accent'` |  |
| value | `string \| number` |  |  |  |

## Avatar (avatar)

A person, as initials on a tint. Three sizes.

```tsx
import { Avatar, Row } from 'appgenome';

export const Example = () => (
  <Row gap="inline">
    <Avatar name="Alex Rivera" size="lg" />
    <Avatar name="Marta" />
  </Row>
);
```

Accessibility: Labelled with the full name.

### Avatar

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| name | `string` | yes |  |  |
| size | `'sm' \| 'md' \| 'lg'` |  | `'md'` |  |

## Divider (divider)

A hairline between groups. Whether lists use dividers or spacing is a brand gene.

```tsx
import { Card, Divider, Txt } from 'appgenome';

export const Example = () => (
  <Card>
    <Txt>Above</Txt>
    <Divider />
    <Txt>Below</Txt>
  </Card>
);
```

Accessibility: Decorative; hidden from screen readers.

## ScrollArea (scrollbar)

The scrollbar on the web, in the brand: thin or regular, a muted or accent thumb, a clear or tinted track, round or square ends. AppgenomeProvider styles every scrollbar of its screen; ScrollArea gives one area its brand inside a page in another. iOS and Android draw their own.

```tsx
import { ScrollArea, Txt } from 'appgenome';

export const Example = () => (
  <ScrollArea style={{ maxHeight: 160 }}>
    {['Inbox', 'Today', 'Upcoming', 'Someday', 'Work', 'Home', 'Shopping', 'Reading'].map((x) => (
      <Txt key={x}>{x}</Txt>
    ))}
  </ScrollArea>
);
```

Accessibility: A normal scroll view: keyboard, wheel and screen readers scroll it as usual. The thumb keeps contrast with its track.

### ScrollArea

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| accessibilityActions | `ReadonlyArray<AccessibilityActionInfo> \| undefined` |  |  | Provides an array of custom actions available for accessibility. |
| accessibilityElementsHidden | `boolean \| undefined` |  |  | A Boolean value indicating whether the accessibility elements contained within this accessibility element are hidden to the screen reader. |
| accessibilityHint | `string \| undefined` |  |  | An accessibility hint helps users understand what will happen when they perform an action on the accessibility element when that result is not obvious from the accessibility label. |
| accessibilityIgnoresInvertColors | `boolean \| undefined` |  |  | https://reactnative.dev/docs/accessibility#accessibilityignoresinvertcolorsios |
| accessibilityLabel | `string \| undefined` |  |  | Overrides the text that's read by the screen reader when the user interacts with the element. By default, the label is constructed by traversing all the children and accumulating all the Text nodes separated by space. |
| accessibilityLabelledBy | `string \| string[] \| undefined` |  |  | Identifies the element that labels the element it is applied to. When the assistive technology focuses on the component with this props, the text is read aloud. The value should should match the nativeID of the related element. |
| accessibilityLanguage | `string \| undefined` |  |  | By using the accessibilityLanguage property, the screen reader will understand which language to use while reading the element's label, value and hint. The provided string value must follow the BCP 47 specification (https://www.rfc-editor.org/info/bcp47). https://reactnative.dev/docs/accessibility#accessibilitylanguage-ios |
| accessibilityLargeContentTitle | `string \| undefined` |  |  | When `accessibilityShowsLargeContentViewer` is set, this string will be used as title for the large content viewer. https://reactnative.dev/docs/accessibility#accessibilitylargecontenttitle |
| accessibilityLiveRegion | `'none' \| 'polite' \| 'assertive' \| undefined` |  |  | Indicates to accessibility services whether the user should be notified when this view changes. Works for Android API >= 19 only. |
| accessibilityRespondsToUserInteraction | `boolean \| undefined` |  |  | Blocks the user from interacting with the component through keyboard while still allowing screen reader to interact with it if this View is still accessible. |
| accessibilityRole | `AccessibilityRole \| undefined` |  |  | Accessibility Role tells a person using either VoiceOver on iOS or TalkBack on Android the type of element that is focused on. |
| accessibilityShowsLargeContentViewer | `boolean \| undefined` |  |  | A Boolean value that indicates whether or not to show the item in the large content viewer. Available on iOS 13.0+ https://reactnative.dev/docs/accessibility#accessibilityshowslargecontentviewer |
| accessibilityState | `AccessibilityState \| undefined` |  |  | Accessibility State tells a person using either VoiceOver on iOS or TalkBack on Android the state of the element currently focused on. |
| accessibilityValue | `AccessibilityValue \| undefined` |  |  | Represents the current value of a component. It can be a textual description of a component's value, or for range-based components, such as sliders and progress bars, it contains range information (minimum, current, and maximum). |
| accessibilityViewIsModal | `boolean \| undefined` |  |  | A Boolean value indicating whether VoiceOver should ignore the elements within views that are siblings of the receiver. |
| accessible | `boolean \| undefined` |  |  | When true, indicates that the view is an accessibility element. By default, all the touchable elements are accessible. |
| alwaysBounceHorizontal | `boolean \| undefined` |  |  | When true the scroll view bounces horizontally when it reaches the end even if the content is smaller than the scroll view itself. The default value is true when `horizontal={true}` and false otherwise. |
| alwaysBounceVertical | `boolean \| undefined` |  |  | When true the scroll view bounces vertically when it reaches the end even if the content is smaller than the scroll view itself. The default value is false when `horizontal={true}` and true otherwise. |
| aria-busy | `boolean \| undefined` |  |  | alias for accessibilityState  see https://reactnative.dev/docs/accessibility#accessibilitystate |
| aria-checked | `boolean \| 'mixed' \| undefined` |  |  |  |
| aria-disabled | `boolean \| undefined` |  |  |  |
| aria-expanded | `boolean \| undefined` |  |  |  |
| aria-hidden | `boolean \| undefined` |  |  | A value indicating whether the accessibility elements contained within this accessibility element are hidden. |
| aria-label | `string \| undefined` |  |  | Alias for accessibilityLabel  https://reactnative.dev/docs/view#accessibilitylabel https://github.com/facebook/react-native/issues/34424 |
| aria-labelledby | `string \| undefined` |  |  | Identifies the element that labels the element it is applied to. When the assistive technology focuses on the component with this props, the text is read aloud. The value should should match the nativeID of the related element. |
| aria-live | `('polite' \| 'assertive' \| 'off') \| undefined` |  |  | Indicates to accessibility services whether the user should be notified when this view changes. Works for Android API >= 19 only. |
| aria-modal | `boolean \| undefined` |  |  |  |
| aria-selected | `boolean \| undefined` |  |  |  |
| aria-valuemax | `AccessibilityValue['max'] \| undefined` |  |  |  |
| aria-valuemin | `AccessibilityValue['min'] \| undefined` |  |  |  |
| aria-valuenow | `AccessibilityValue['now'] \| undefined` |  |  |  |
| aria-valuetext | `AccessibilityValue['text'] \| undefined` |  |  |  |
| automaticallyAdjustContentInsets | `boolean \| undefined` |  |  | Controls whether iOS should automatically adjust the content inset for scroll views that are placed behind a navigation bar or tab bar/ toolbar. The default value is true. |
| automaticallyAdjustKeyboardInsets | `boolean \| undefined` |  |  | Controls whether the ScrollView should automatically adjust its contentInset and scrollViewInsets when the Keyboard changes its size. The default value is false. |
| automaticallyAdjustsScrollIndicatorInsets | `boolean \| undefined` |  |  | Controls whether iOS should automatically adjust the scroll indicator insets. The default value is true. Available on iOS 13 and later. |
| bounces | `boolean \| undefined` |  |  | When true the scroll view bounces when it reaches the end of the content if the content is larger than the scroll view along the axis of the scroll direction. When false it disables all bouncing even if the `alwaysBounce*` props are true. The default value is true. |
| bouncesZoom | `boolean \| undefined` |  |  | When true gestures can drive zoom past min/max and the zoom will animate to the min/max value at gesture end otherwise the zoom will not exceed the limits. |
| canCancelContentTouches | `boolean \| undefined` |  |  | When false once tracking starts won't try to drag if the touch moves. The default value is true. |
| centerContent | `boolean \| undefined` |  |  | When true the scroll view automatically centers the content when the content is smaller than the scroll view bounds; when the content is larger than the scroll view this property has no effect. The default value is false. |
| children | `React.ReactNode \| undefined` |  |  |  |
| collapsable | `boolean \| undefined` |  |  | Views that are only used to layout their children or otherwise don't draw anything may be automatically removed from the native hierarchy as an optimization. Set this property to false to disable this optimization and ensure that this View exists in the native view hierarchy. |
| collapsableChildren | `boolean \| undefined` |  |  | Setting to false prevents direct children of the view from being removed from the native view hierarchy, similar to the effect of setting `collapsable={false}` on each child. |
| contentContainerStyle | `StyleProp<ViewStyle> \| undefined` |  |  | These styles will be applied to the scroll view content container which wraps all of the child views. Example:    return ( <ScrollView contentContainerStyle={styles.contentContainer}> </ScrollView> ); ... const styles = StyleSheet.create({ contentContainer: { paddingVertical: 20 } }); |
| contentInset | `Insets \| undefined` |  |  | The amount by which the scroll view content is inset from the edges of the scroll view. Defaults to {0, 0, 0, 0}. |
| contentInsetAdjustmentBehavior | `\| 'automatic' \| 'scrollableAxes' \| 'never' \| 'always' \| undefined` |  |  | This property specifies how the safe area insets are used to modify the content area of the scroll view. The default value of this property is "never". |
| contentOffset | `PointProp \| undefined` |  |  | Used to manually set the starting scroll offset. The default value is {x: 0, y: 0} |
| decelerationRate | `'fast' \| 'normal' \| number \| undefined` |  |  | A floating-point number that determines how quickly the scroll view decelerates after the user lifts their finger. You may also use string shortcuts `"normal"` and `"fast"` which match the underlying iOS settings for `UIScrollViewDecelerationRateNormal` and `UIScrollViewDecelerationRateFast` respectively.   - `'normal'`: 0.998 on iOS, 0.985 on Android (the default)  - `'fast'`: 0.99 on iOS, 0.9 on Android |
| directionalLockEnabled | `boolean \| undefined` |  |  | When true the ScrollView will try to lock to only vertical or horizontal scrolling while dragging.  The default value is false. |
| disableIntervalMomentum | `boolean \| undefined` |  |  | When true, the scroll view stops on the next index (in relation to scroll position at release) regardless of how fast the gesture is. This can be used for horizontal pagination when the page is less than the width of the ScrollView. The default value is false. |
| disableScrollViewPanResponder | `boolean \| undefined` |  |  | When true, the default JS pan responder on the ScrollView is disabled, and full control over touches inside the ScrollView is left to its child components. This is particularly useful if `snapToInterval` is enabled, since it does not follow typical touch patterns. Do not use this on regular ScrollView use cases without `snapToInterval` as it may cause unexpected touches to occur while scrolling. The default value is false. |
| endFillColor | `ColorValue \| undefined` |  |  | Sometimes a scrollview takes up more space than its content fills. When this is the case, this prop will fill the rest of the scrollview with a color to avoid setting a background and creating unnecessary overdraw. This is an advanced optimization that is not needed in the general case. |
| fadingEdgeLength | `number \| {start: number; end: number} \| undefined` |  |  | Controls the fading effect at the edges of the scroll content.  A value greater than 0 will apply the fading effect, indicating more content is available to scroll.  You can specify a single number to apply the same fading length to both edges. Alternatively, use an object with `start` and `end` properties to set different fading lengths for the start and end of the scroll content.  The default value is 0. |
| focusable | `boolean \| undefined` |  |  | Whether this `View` should be focusable with a non-touch input device, eg. receive focus with a hardware keyboard. |
| hasTVPreferredFocus | `boolean \| undefined` |  |  | *(Apple TV only)* May be set to true to force the Apple TV focus engine to move focus to this view. |
| hitSlop | `null \| Insets \| number \| undefined` |  |  | This defines how far a touch event can start away from the view. Typical interface guidelines recommend touch targets that are at least 30 - 40 points/density-independent pixels. If a Touchable view has a height of 20 the touchable height can be extended to 40 with hitSlop={{top: 10, bottom: 10, left: 0, right: 0}} NOTE The touch area never extends past the parent view bounds and the Z-index of sibling views always takes precedence if a touch hits two overlapping views. |
| horizontal | `boolean \| null \| undefined` |  |  | When true the scroll view's children are arranged horizontally in a row instead of vertically in a column. The default value is false. |
| id | `string \| undefined` |  |  | Used to reference react managed views from native code. |
| importantForAccessibility | `\| ('auto' \| 'yes' \| 'no' \| 'no-hide-descendants') \| undefined` |  |  | [Android] Controlling if a view fires accessibility events and if it is reported to accessibility services. |
| indicatorStyle | `'default' \| 'black' \| 'white' \| undefined` |  |  | The style of the scroll indicators. - default (the default), same as black. - black, scroll indicator is black. This style is good against a white content background. - white, scroll indicator is white. This style is good against a black content background. |
| innerViewRef | `React.RefObject<View> \| undefined` |  |  | A ref to the inner View element of the ScrollView. This should be used instead of calling `getInnerViewRef`. |
| invertStickyHeaders | `boolean \| undefined` |  |  | If sticky headers should stick at the bottom instead of the top of the ScrollView. This is usually used with inverted ScrollViews. |
| isTVSelectable | `boolean \| undefined` |  |  | *(Apple TV only)* When set to true, this view will be focusable and navigable using the Apple TV remote. |
| keyboardDismissMode | `'none' \| 'interactive' \| 'on-drag' \| undefined` |  |  | Determines whether the keyboard gets dismissed in response to a drag.   - 'none' (the default) drags do not dismiss the keyboard.   - 'onDrag' the keyboard is dismissed when a drag begins.   - 'interactive' the keyboard is dismissed interactively with the drag and moves in synchrony with the touch; dragging upwards cancels the dismissal. |
| keyboardShouldPersistTaps | `\| boolean \| 'always' \| 'never' \| 'handled' \| undefined` |  |  | Determines when the keyboard should stay visible after a tap. - 'never' (the default), tapping outside of the focused text input when the keyboard is up dismisses the keyboard. When this happens, children won't receive the tap. - 'always', the keyboard will not dismiss automatically, and the scroll view will not catch taps, but children of the scroll view can catch taps. - 'handled', the keyboard will not dismiss automatically when the tap was handled by a children, (or captured by an ancestor). - false, deprecated, use 'never' instead - true, deprecated, use 'always' instead |
| maintainVisibleContentPosition | `\| null \| { autoscrollToTopThreshold?: number \| null \| undefined; minIndexForVisible: nu…` |  |  | When set, the scroll view will adjust the scroll position so that the first child that is currently visible and at or beyond minIndexForVisible will not change position. This is useful for lists that are loading content in both directions, e.g. a chat thread, where new messages coming in might otherwise cause the scroll position to jump. A value of 0 is common, but other values such as 1 can be used to skip loading spinners or other content that should not maintain position.  The optional autoscrollToTopThreshold can be used to make the content automatically scroll to the top after making the adjustment if the user was within the threshold of the top before the adjustment was made. This is also useful for chat-like applications where you want to see new messages scroll into place, but not if the user has scrolled up a ways and it would be disruptive to scroll a bunch.  Caveat 1: Reordering elements in the scrollview with this enabled will probably cause jumpiness and jank. It can be fixed, but there are currently no plans to do so. For now, don't re-order the content of any ScrollViews or Lists that use this feature.  Caveat 2: This uses contentOffset and frame.origin in native code to compute visibility. Occlusion, transforms, and other complexity won't be taken into account as to whether content is "visible" or not. |
| maximumZoomScale | `number \| undefined` |  |  | The maximum allowed zoom scale. The default value is 1.0. |
| minimumZoomScale | `number \| undefined` |  |  | The minimum allowed zoom scale. The default value is 1.0. |
| nativeID | `string \| undefined` |  |  | Used to reference react managed views from native code. |
| needsOffscreenAlphaCompositing | `boolean \| undefined` |  |  | Whether this view needs to rendered offscreen and composited with an alpha in order to preserve 100% correct colors and blending behavior. The default (false) falls back to drawing the component and its children with an alpha applied to the paint used to draw each element instead of rendering the full component offscreen and compositing it back with an alpha value. This default may be noticeable and undesired in the case where the View you are setting an opacity on has multiple overlapping elements (e.g. multiple overlapping Views, or text and a background).  Rendering offscreen to preserve correct alpha behavior is extremely expensive and hard to debug for non-native developers, which is why it is not turned on by default. If you do need to enable this property for an animation, consider combining it with renderToHardwareTextureAndroid if the view contents are static (i.e. it doesn't need to be redrawn each frame). If that property is enabled, this View will be rendered off-screen once, saved in a hardware texture, and then composited onto the screen with an alpha each frame without having to switch rendering targets on the GPU. |
| nestedScrollEnabled | `boolean \| undefined` |  |  | Enables nested scrolling for Android API level 21+. Nested scrolling is supported by default on iOS. |
| onAccessibilityAction | `\| ((event: AccessibilityActionEvent) => void) \| undefined` |  |  | When `accessible` is true, the system will try to invoke this function when the user performs an accessibility custom action. |
| onAccessibilityEscape | `(() => void) \| undefined` |  |  | When accessible is true, the system will invoke this function when the user performs the escape gesture (scrub with two fingers). |
| onAccessibilityTap | `(() => void) \| undefined` |  |  | When `accessible` is true, the system will try to invoke this function when the user performs accessibility tap gesture. |
| onBlur | `((e: BlurEvent) => void) \| null \| undefined` |  |  | Callback that is called when the view is blurred.  Note: This will only be called if the view is focusable. |
| onContentSizeChange | `\| ((contentWidth: number, contentHeight: number) => void) \| undefined` |  |  | Called when scrollable content view of the ScrollView changes. Handler function is passed the content width and content height as parameters: (contentWidth, contentHeight) It's implemented using onLayout handler attached to the content container which this ScrollView renders. |
| onFocus | `((e: FocusEvent) => void) \| null \| undefined` |  |  | Callback that is called when the view is focused.  Note: This will only be called if the view is focusable. |
| onLayout | `((event: LayoutChangeEvent) => void) \| undefined` |  |  | Invoked on mount and layout changes with  {nativeEvent: { layout: {x, y, width, height}}}. |
| onMagicTap | `(() => void) \| undefined` |  |  | When accessible is true, the system will invoke this function when the user performs the magic tap gesture. |
| onMomentumScrollBegin | `\| ((event: NativeSyntheticEvent<NativeScrollEvent>) => void) \| undefined` |  |  | Fires when scroll view has begun moving |
| onMomentumScrollEnd | `\| ((event: NativeSyntheticEvent<NativeScrollEvent>) => void) \| undefined` |  |  | Fires when scroll view has finished moving |
| onMoveShouldSetResponder | `\| ((event: GestureResponderEvent) => boolean) \| undefined` |  |  | Called for every touch move on the View when it is not the responder: does this view want to "claim" touch responsiveness? |
| onMoveShouldSetResponderCapture | `\| ((event: GestureResponderEvent) => boolean) \| undefined` |  |  | onStartShouldSetResponder and onMoveShouldSetResponder are called with a bubbling pattern, where the deepest node is called first. That means that the deepest component will become responder when multiple Views return true for *ShouldSetResponder handlers. This is desirable in most cases, because it makes sure all controls and buttons are usable.  However, sometimes a parent will want to make sure that it becomes responder. This can be handled by using the capture phase. Before the responder system bubbles up from the deepest component, it will do a capture phase, firing on*ShouldSetResponderCapture. So if a parent View wants to prevent the child from becoming responder on a touch start, it should have a onStartShouldSetResponderCapture handler which returns true. |
| onPointerCancel | `((event: PointerEvent) => void) \| undefined` |  |  |  |
| onPointerCancelCapture | `((event: PointerEvent) => void) \| undefined` |  |  |  |
| onPointerDown | `((event: PointerEvent) => void) \| undefined` |  |  |  |
| onPointerDownCapture | `((event: PointerEvent) => void) \| undefined` |  |  |  |
| onPointerEnter | `((event: PointerEvent) => void) \| undefined` |  |  |  |
| onPointerEnterCapture | `((event: PointerEvent) => void) \| undefined` |  |  |  |
| onPointerLeave | `((event: PointerEvent) => void) \| undefined` |  |  |  |
| onPointerLeaveCapture | `((event: PointerEvent) => void) \| undefined` |  |  |  |
| onPointerMove | `((event: PointerEvent) => void) \| undefined` |  |  |  |
| onPointerMoveCapture | `((event: PointerEvent) => void) \| undefined` |  |  |  |
| onPointerUp | `((event: PointerEvent) => void) \| undefined` |  |  |  |
| onPointerUpCapture | `((event: PointerEvent) => void) \| undefined` |  |  |  |
| onResponderEnd | `((event: GestureResponderEvent) => void) \| undefined` |  |  | If the View returns true and attempts to become the responder, one of the following will happen: |
| onResponderGrant | `((event: GestureResponderEvent) => void) \| undefined` |  |  | The View is now responding for touch events. This is the time to highlight and show the user what is happening |
| onResponderMove | `((event: GestureResponderEvent) => void) \| undefined` |  |  | The user is moving their finger |
| onResponderReject | `((event: GestureResponderEvent) => void) \| undefined` |  |  | Something else is the responder right now and will not release it |
| onResponderRelease | `((event: GestureResponderEvent) => void) \| undefined` |  |  | Fired at the end of the touch, ie "touchUp" |
| onResponderStart | `((event: GestureResponderEvent) => void) \| undefined` |  |  |  |
| onResponderTerminate | `((event: GestureResponderEvent) => void) \| undefined` |  |  | The responder has been taken from the View. Might be taken by other views after a call to onResponderTerminationRequest, or might be taken by the OS without asking (happens with control center/ notification center on iOS) |
| onResponderTerminationRequest | `\| ((event: GestureResponderEvent) => boolean) \| undefined` |  |  | Something else wants to become responder. Should this view release the responder? Returning true allows release |
| onScroll | `\| ((event: NativeSyntheticEvent<NativeScrollEvent>) => void) \| undefined` |  |  | Fires at most once per frame during scrolling. |
| onScrollAnimationEnd | `(() => void) \| undefined` |  |  | Called when a scrolling animation ends. |
| onScrollBeginDrag | `\| ((event: NativeSyntheticEvent<NativeScrollEvent>) => void) \| undefined` |  |  | Fires if a user initiates a scroll gesture. |
| onScrollEndDrag | `\| ((event: NativeSyntheticEvent<NativeScrollEvent>) => void) \| undefined` |  |  | Fires when a user has finished scrolling. |
| onScrollToTop | `\| ((event: NativeSyntheticEvent<NativeScrollEvent>) => void) \| undefined` |  |  | Fires when the scroll view scrolls to top after the status bar has been tapped |
| onStartShouldSetResponder | `\| ((event: GestureResponderEvent) => boolean) \| undefined` |  |  | Does this view want to become responder on the start of a touch? |
| onStartShouldSetResponderCapture | `\| ((event: GestureResponderEvent) => boolean) \| undefined` |  |  | onStartShouldSetResponder and onMoveShouldSetResponder are called with a bubbling pattern, where the deepest node is called first. That means that the deepest component will become responder when multiple Views return true for *ShouldSetResponder handlers. This is desirable in most cases, because it makes sure all controls and buttons are usable.  However, sometimes a parent will want to make sure that it becomes responder. This can be handled by using the capture phase. Before the responder system bubbles up from the deepest component, it will do a capture phase, firing on*ShouldSetResponderCapture. So if a parent View wants to prevent the child from becoming responder on a touch start, it should have a onStartShouldSetResponderCapture handler which returns true. |
| onTouchCancel | `((event: GestureResponderEvent) => void) \| undefined` |  |  |  |
| onTouchEnd | `((event: GestureResponderEvent) => void) \| undefined` |  |  |  |
| onTouchEndCapture | `((event: GestureResponderEvent) => void) \| undefined` |  |  |  |
| onTouchMove | `((event: GestureResponderEvent) => void) \| undefined` |  |  |  |
| onTouchStart | `((event: GestureResponderEvent) => void) \| undefined` |  |  |  |
| overScrollMode | `'auto' \| 'always' \| 'never' \| undefined` |  |  | Used to override default value of overScroll mode.    Possible values:    - 'auto' - Default value, allow a user to over-scroll this view only if the content is large enough to meaningfully scroll.    - 'always' - Always allow a user to over-scroll this view.    - 'never' - Never allow a user to over-scroll this view. |
| pagingEnabled | `boolean \| undefined` |  |  | When true the scroll view stops on multiples of the scroll view's size when scrolling. This can be used for horizontal pagination. The default value is false. |
| persistentScrollbar | `boolean \| undefined` |  |  | Causes the scrollbars not to turn transparent when they are not in use. The default value is false. |
| pinchGestureEnabled | `boolean \| undefined` |  |  | When true, ScrollView allows use of pinch gestures to zoom in and out. The default value is true. |
| pointerEvents | `'box-none' \| 'none' \| 'box-only' \| 'auto' \| undefined` |  |  | In the absence of auto property, none is much like CSS's none value. box-none is as if you had applied the CSS class:  .box-none { pointer-events: none; } .box-none * { pointer-events: all; }  box-only is the equivalent of  .box-only { pointer-events: all; } .box-only * { pointer-events: none; }  But since pointerEvents does not affect layout/appearance, and we are already deviating from the spec by adding additional modes, we opt to not include pointerEvents on style. On some platforms, we would need to implement it as a className anyways. Using style or not is an implementation detail of the platform. |
| refreshControl | `React.ReactElement<RefreshControlProps> \| undefined` |  |  | A RefreshControl component, used to provide pull-to-refresh functionality for the ScrollView. |
| removeClippedSubviews | `boolean \| undefined` |  |  | Experimental: When true offscreen child views (whose `overflow` value is `hidden`) are removed from their native backing superview when offscreen. This can improve scrolling performance on long lists. The default value is false. |
| renderToHardwareTextureAndroid | `boolean \| undefined` |  |  | Whether this view should render itself (and all of its children) into a single hardware texture on the GPU.  On Android, this is useful for animations and interactions that only modify opacity, rotation, translation, and/or scale: in those cases, the view doesn't have to be redrawn and display lists don't need to be re-executed. The texture can just be re-used and re-composited with different parameters. The downside is that this can use up limited video memory, so this prop should be set back to false at the end of the interaction/animation. |
| role | `Role \| undefined` |  |  | Indicates to accessibility services to treat UI component like a specific role. |
| screenReaderFocusable | `boolean \| undefined` |  |  | Enables the view to be screen reader focusable, not keyboard focusable. |
| scrollEnabled | `boolean \| undefined` |  |  | When false, the content does not scroll. The default value is true |
| scrollEventThrottle | `number \| undefined` |  |  | Limits how often scroll events will be fired while scrolling, specified as a time interval in ms. This may be useful when expensive work is performed in response to scrolling. Values <= `16` will disable throttling, regardless of the refresh rate of the device. |
| scrollIndicatorInsets | `Insets \| undefined` |  |  | The amount by which the scroll view indicators are inset from the edges of the scroll view. This should normally be set to the same value as the contentInset. Defaults to {0, 0, 0, 0}. |
| scrollPerfTag | `string \| undefined` |  |  | Tag used to log scroll performance on this scroll view. Will force momentum events to be turned on (see sendMomentumEvents). This doesn't do anything out of the box and you need to implement a custom native FpsListener for it to be useful. |
| scrollsToTop | `boolean \| undefined` |  |  | When true the scroll view scrolls to top when the status bar is tapped. The default value is true. |
| scrollToOverflowEnabled | `boolean \| undefined` |  |  | When true, the scroll view can be programmatically scrolled beyond its content size. The default value is false. |
| scrollViewRef | `React.RefObject<ScrollView> \| undefined` |  |  | A ref to the Native ScrollView component. This ref can be used to call all of ScrollView's public methods, in addition to native methods like measure, measureLayout, etc. |
| shouldRasterizeIOS | `boolean \| undefined` |  |  | Whether this view should be rendered as a bitmap before compositing.  On iOS, this is useful for animations and interactions that do not modify this component's dimensions nor its children; for example, when translating the position of a static view, rasterization allows the renderer to reuse a cached bitmap of a static view and quickly composite it during each frame.  Rasterization incurs an off-screen drawing pass and the bitmap consumes memory. Test and measure when using this property. |
| showsHorizontalScrollIndicator | `boolean \| undefined` |  |  | When true, shows a horizontal scroll indicator. |
| showsVerticalScrollIndicator | `boolean \| undefined` |  |  | When true, shows a vertical scroll indicator. |
| snapToAlignment | `'start' \| 'center' \| 'end' \| undefined` |  |  | When `snapToInterval` is set, `snapToAlignment` will define the relationship of the snapping to the scroll view.      - `start` (the default) will align the snap at the left (horizontal) or top (vertical)      - `center` will align the snap in the center      - `end` will align the snap at the right (horizontal) or bottom (vertical) |
| snapToEnd | `boolean \| undefined` |  |  | Use in conjunction with `snapToOffsets`. By default, the end of the list counts as a snap offset. Set `snapToEnd` to false to disable this behavior and allow the list to scroll freely between its end and the last `snapToOffsets` offset. The default value is true. |
| snapToInterval | `number \| undefined` |  |  | When set, causes the scroll view to stop at multiples of the value of `snapToInterval`. This can be used for paginating through children that have lengths smaller than the scroll view. Used in combination with `snapToAlignment` and `decelerationRate="fast"`. Overrides less configurable `pagingEnabled` prop. |
| snapToOffsets | `number[] \| undefined` |  |  | When set, causes the scroll view to stop at the defined offsets. This can be used for paginating through variously sized children that have lengths smaller than the scroll view. Typically used in combination with `decelerationRate="fast"`. Overrides less configurable `pagingEnabled` and `snapToInterval` props. |
| snapToStart | `boolean \| undefined` |  |  | Use in conjunction with `snapToOffsets`. By default, the beginning of the list counts as a snap offset. Set `snapToStart` to false to disable this behavior and allow the list to scroll freely between its start and the first `snapToOffsets` offset. The default value is true. |
| StickyHeaderComponent | `React.ComponentType<any> \| undefined` |  |  | A React Component that will be used to render sticky headers, should be used together with stickyHeaderIndices. You may need to set this component if your sticky header uses custom transforms, for example, when you want your list to have an animated and hidable header. If component have not been provided, the default ScrollViewStickyHeader component will be used. |
| stickyHeaderHiddenOnScroll | `boolean \| undefined` |  |  | When true, Sticky header is hidden when scrolling down, and dock at the top when scrolling up. |
| stickyHeaderIndices | `number[] \| undefined` |  |  | An array of child indices determining which children get docked to the top of the screen when scrolling. For example passing `stickyHeaderIndices={[0]}` will cause the first child to be fixed to the top of the scroll view. This property is not supported in conjunction with `horizontal={true}`. |
| style | `StyleProp<ViewStyle> \| undefined` |  |  | Style |
| tabIndex | `0 \| -1 \| undefined` |  |  | Indicates whether this `View` should be focusable with a non-touch input device, eg. receive focus with a hardware keyboard. See https://developer.mozilla.org/en-US/docs/Web/HTML/Global_attributes/tabindex for more details.  Supports the following values: -  0 (View is focusable) - -1 (View is not focusable) |
| testID | `string \| undefined` |  |  | Used to locate this view in end-to-end tests. |
| tvParallaxMagnification | `number \| undefined` |  |  | *(Apple TV only)* May be used to change the appearance of the Apple TV parallax effect when this view goes in or out of focus.  Defaults to 1.0. |
| tvParallaxShiftDistanceX | `number \| undefined` |  |  | *(Apple TV only)* May be used to change the appearance of the Apple TV parallax effect when this view goes in or out of focus.  Defaults to 2.0. |
| tvParallaxShiftDistanceY | `number \| undefined` |  |  | *(Apple TV only)* May be used to change the appearance of the Apple TV parallax effect when this view goes in or out of focus.  Defaults to 2.0. |
| tvParallaxTiltAngle | `number \| undefined` |  |  | *(Apple TV only)* May be used to change the appearance of the Apple TV parallax effect when this view goes in or out of focus.  Defaults to 0.05. |
| zoomScale | `number \| undefined` |  |  | The current scale of the scroll view content. The default value is 1.0. |

## StepIndicator (step-indicator)

Where you are in a short flow (onboarding, checkout).

```tsx
import { StepIndicator } from 'appgenome';

export const Example = () => <StepIndicator step={1} count={4} />;
```

Accessibility: Announced as “Step 2 of 4”.

### StepIndicator

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| count | `number` | yes |  |  |
| step | `number` | yes |  |  |

## Card (card)

A tappable or static group with a tone (surface, alt, soft, accent). Cards enter with the brand’s stagger.

```tsx
import { Card, Txt } from 'appgenome';

export const Example = () => (
  <Card onPress={() => undefined} accessibilityLabel="This week, 4 sessions">
    <Txt variant="label">This week</Txt>
    <Txt variant="number">4</Txt>
    <Txt muted>sessions, 2 to go</Txt>
  </Card>
);
```

Accessibility: With onPress the card is one button; give it an accessibilityLabel that reads the content.

### Card

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| children | `ReactNode` | yes |  |  |
| accessibilityLabel | `string` |  |  |  |
| list | `boolean` |  |  | A grouped list of rows (ListRow). Keeps the card's side inset so rows never touch its edges, trims the vertical inset to the tight step (each row has its own vertical padding) and drops the gap (rows bring their own dividers). |
| media | `ReactNode` |  |  | A picture across the top, edge to edge: no padding around it, clipped to the card's corners (the top ones only; the content below keeps its inset). |
| onPress | `() => void` |  |  |  |
| status | `'success' \| 'warning' \| 'danger'` |  |  | A state the whole card is in (over its limit: danger; nearly: warning; met: success). Drawn as an outline in the status colour on the card's own surface, so the content's colours and their contrast stay as they are. |
| style | `StyleProp<ViewStyle>` |  |  |  |
| tone | `'surface' \| 'alt' \| 'accent' \| 'soft'` |  | `'surface'` |  |

## ListRow, ListGroup (list-row)

A row with leading visual, title, subtitle and trailing element. Height follows the brand density. ListGroup holds rows edge to edge or as an inset card, as the brand’s group gene says.

```tsx
import { Badge, IconTile, ListGroup, ListRow } from 'appgenome';

export const Example = () => (
  <ListGroup title="This week">
    <ListRow leading={<IconTile icon="classes" />} title="Classes" subtitle="3 this week" onPress={() => undefined} />
    <ListRow leading={<IconTile icon="coach" />} title="Coach" subtitle="1 new message" trailing={<Badge value={1} />} onPress={() => undefined} last />
  </ListGroup>
);
```

Accessibility: Role button when pressable; title and subtitle read together. A titled ListGroup is a list named by its title.

### ListRow

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| title | `string` | yes |  |  |
| accessibilityLabel | `string` |  |  | What a screen reader says for the row (e.g. title and subtitle). Defaults to the title. |
| done | `boolean` |  |  | Finished (a completed task): the title is struck through and muted, and the row reads as checked. |
| last | `boolean` |  |  |  |
| leading | `ReactNode` |  |  |  |
| leadingControl | `ReactNode` |  |  | A control at the start of the row (a checkbox): it sits beside the row's own button, not inside it, so each tap lands on one control (rule nested-pressable). |
| onPress | `() => void` |  |  |  |
| subtitle | `string` |  |  |  |
| trailing | `ReactNode` |  |  |  |

### ListGroup

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| children | `ReactNode` | yes |  |  |
| title | `string` |  |  |  |

## DateTile (date-tile)

A date as a compact tile for schedules.

```tsx
import { DateTile, Row, Txt } from 'appgenome';

export const Example = () => (
  <Row gap="inline">
    <DateTile iso="2027-01-05T18:30:00Z" />
    <Txt>Vinyasa 60 · 18:30</Txt>
  </Row>
);
```

Accessibility: Read as the full date.

### DateTile

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| iso | `string` | yes |  |  |

## SectionHeader (section-header)

Names a section, with an optional “See all”.

```tsx
import { SectionHeader } from 'appgenome';

export const Example = () => <SectionHeader title="Upcoming" action="See all" onAction={() => undefined} />;
```

Accessibility: Header role; the action is a separate button.

### SectionHeader

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| title | `string` | yes |  |  |
| action | `string` |  |  |  |
| onAction | `() => void` |  |  |  |

## Segmented (segmented)

Switches a view between two to four modes.

```tsx
import { useState } from 'react';
import { Segmented } from 'appgenome';

export const Example = () => {
  const [range, setRange] = useState<'week' | 'month'>('week');
  return <Segmented label="Range" value={range} onChange={setRange} options={[{ value: 'week', label: 'Week' }, { value: 'month', label: 'Month' }]} />;
};
```

Accessibility: Tab list named by `label`; each segment has selected state.

### Segmented

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| label | `string` | yes |  |  |
| onChange | `(v: T) => void` | yes |  |  |
| options | `readonly { value: T; label: string; swatch?: string }[]` | yes |  |  |
| value | `T` | yes |  |  |

## SearchField (search)

Search input with icon and clear.

```tsx
import { useState } from 'react';
import { SearchField } from 'appgenome';

export const Example = () => {
  const [q, setQ] = useState('');
  return <SearchField label="Search workouts" value={q} onChangeText={setQ} />;
};
```

Accessibility: Search role, labelled by `label`.

### SearchField

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| label | `string` | yes |  |  |
| onChangeText | `(v: string) => void` | yes |  |  |
| value | `string` | yes |  |  |

## Tabs (tabs)

In-page tabs with optional counts; the indicator slides with the brand’s select motion.

```tsx
import { useState } from 'react';
import { Tabs } from 'appgenome';

export const Example = () => {
  const [tab, setTab] = useState<'all' | 'mine'>('all');
  return <Tabs label="Posts" value={tab} onChange={setTab} options={[{ value: 'all', label: 'All', count: 24 }, { value: 'mine', label: 'Mine', count: 3 }]} />;
};
```

Accessibility: Tab list with selected state; counts are read with the label.

### Tabs

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| label | `string` | yes |  |  |
| onChange | `(v: T) => void` | yes |  |  |
| options | `readonly { value: T; label: string; count?: number }[]` | yes |  |  |
| value | `T` | yes |  |  |

## Banner (banner)

A message that stays on the page until handled: info, success or danger.

```tsx
import { Banner } from 'appgenome';

export const Example = () => (
  <Banner title="Check-ins move to Fridays" body="Body check-ins now run Friday mornings." action="Got it" onAction={() => undefined} />
);
```

Accessibility: Danger banners are announced as alerts.

### Banner

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| title | `string` | yes |  |  |
| action | `string` |  |  |  |
| body | `string` |  |  |  |
| onAction | `() => void` |  |  |  |
| tone | `'info' \| 'success' \| 'danger'` |  | `'info'` |  |

## Snackbar, useSnackbar (snackbar)

Short feedback after an action (a snackbar or toast), with an optional undo. The brand places it at the bottom, the top or a corner, shows a status glyph or not, and replaces or queues a second message.

```tsx
import { Button, Snackbar, useSnackbar } from 'appgenome';

export const Example = () => {
  const snack = useSnackbar();
  return (
    <>
      <Button label="Book class" onPress={() => snack.show('Booked Vinyasa 60, 18:30', () => undefined, 'success')} />
      <Snackbar {...snack.props} />
    </>
  );
};
```

Accessibility: Announced politely when it appears; a danger message is announced at once. With a screen reader on it stays three times longer.

### Snackbar

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| message | `string \| null` | yes |  |  |
| onDismiss | `() => void` | yes |  |  |
| action | `string` |  |  |  |
| offset | `number` |  | `0` | Extra room at its edge when pinned, e.g. the height of a bar it must not cover. Ignored in Page's slot. |
| onAction | `() => void` |  |  |  |
| tone | `SnackbarTone` |  | `'info'` | What it reports; shown as a glyph when the brand's status gene asks for one. |

## Skeleton (skeleton)

Placeholders shaped like the page while it loads. They pulse or hold still, and their bars end like the brand’s progress bars.

```tsx
import { Skeleton } from 'appgenome';

export const Example = () => <Skeleton blocks={['row', 'row', 'card']} />;
```

Accessibility: One busy progress indicator named "Loading"; the blocks themselves are not read.

### Skeleton

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| blocks | `SkeletonBlock[]` |  | `['hero', 'row', 'row', 'card']` |  |

## LineChart, Sparkline, Ring (chart)

Small charts drawn from tokens. The brand picks a smooth or straight line, an area or none, guide lines or none, and which points get a dot; rings cap like progress bars.

```tsx
import { LineChart, Ring, Row } from 'appgenome';

export const Example = () => (
  <Row gap="inline">
    <Ring value={0.7} label="70%" />
    <LineChart values={[3, 4, 3, 5, 6, 5, 7]} accessibilityLabel="Sessions per week, up from 3 to 7" />
  </Row>
);
```

Accessibility: With an accessibilityLabel a chart is one image that says what it shows; without one it is decoration.

### LineChart

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| values | `number[]` | yes |  |  |
| accessibilityLabel | `string` |  |  | What the chart shows, in words. |
| height | `number` |  |  |  |
| showDots | `boolean` |  | `true` |  |
| viewWidth | `number` |  | `VIEW_WIDTH` |  |

### Sparkline

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| values | `number[]` | yes |  |  |
| accessibilityLabel | `string` |  |  |  |

### Ring

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| value | `number` | yes |  |  |
| color | `string` |  |  |  |
| label | `string` |  |  |  |
| size | `number` |  |  |  |
| stroke | `number` |  |  |  |
| sub | `string` |  |  |  |

## Accordion (accordion)

Questions and details that open in place.

```tsx
import { Accordion } from 'appgenome';

export const Example = () => (
  <Accordion items={[{ title: 'What we store', body: 'Workouts and settings, only to run the app.' }, { title: 'Who can see it', body: 'Your coach, and members if you share.' }]} />
);
```

Accessibility: Each header is a button with expanded state.

### Accordion

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| items | `readonly { title: string; body: string }[]` | yes |  |  |

## StatTile (stat-tile)

A number with its label, change and optional trend line. Drops to a smaller role rather than truncate.

```tsx
import { Row, StatTile } from 'appgenome';

export const Example = () => (
  <Row gap="inline">
    <StatTile label="Sessions" value={42} delta={3} series={[2, 3, 2, 4, 3, 5]} />
    <StatTile label="Weight" value={81.4} unit="kg" delta={-0.6} better="down" />
  </Row>
);
```

Accessibility: Read as one sentence: label, value, unit and change.

### StatTile

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| label | `string` | yes |  |  |
| value | `string \| number` | yes |  |  |
| better | `'up' \| 'down'` |  | `'up'` | Which direction is good news (body weight: down). |
| caption | `string` |  |  | One more fact under the number ("of 2,000 budget", "3 accounts"). |
| delta | `number` |  |  | Change against the previous period, in the value's unit. |
| flex | `boolean` |  | `true` |  |
| series | `number[]` |  |  | Recent values, oldest first, for the spark trend. |
| tone | `'success' \| 'warning' \| 'danger'` |  |  | A status for the number itself (spent more than earned: danger). The status colours read 4.5:1 on the tile. |
| unit | `string` |  |  |  |

## Meter (meter)

A quantity against a limit: the amount, a bar, what is left or how far over, and the share. A budget or a quota warns when nearly full and turns danger past it; a goal turns success when met.

```tsx
import { Meter } from 'appgenome';

export const Example = () => <Meter label="Guest passes" value={5} max={4} caption="Resets on the 1st" />;
```

Accessibility: Read as one sentence: label, amount of the limit, what is left or over, and the share.

### Meter

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| label | `string` | yes |  |  |
| max | `number` | yes |  |  |
| value | `number` | yes |  |  |
| caption | `string` |  |  | One more fact under the label ("Groceries · this month"). |
| format | `(n: number) => string` |  | `fmt` | How an amount is written ("€9.50", "3.2 GB"). Defaults to the plain number. |
| leading | `ReactNode` |  |  | A leading visual (an IconTile). |
| more | `'worse' \| 'better'` |  | `'worse'` | Whether going up is bad news (a budget, a quota) or the aim (a goal). |
| near | `number` |  | `NEAR` | The share of the limit from which a budget reads "nearly" (0 to 1). |

## Breakdown, seriesColors (breakdown)

A whole split into parts: one bar of the shares and a legend with each part’s colour, amount and share. The colours come from the brand, so no colour is typed per category.

```tsx
import { Breakdown } from 'appgenome';

export const Example = () => (
  <Breakdown label="Time by class type" format={(n) => `${n} h`} items={[{ label: 'Strength', value: 12 }, { label: 'Yoga', value: 6 }]} />
);
```

Accessibility: The bar is hidden from screen readers; each legend row is read as label, amount and share.

### Breakdown

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| items | `readonly BreakdownItem[]` | yes |  |  |
| label | `string` | yes |  |  |
| format | `(n: number) => string` |  | `fmt` |  |

## FilterBar (filter-bar)

Filter chips that stay on one line: the first few, the chosen one always among them, and a More chip that opens the rest in a sheet.

```tsx
import { useState } from 'react';
import { FilterBar } from 'appgenome';

const options = ['All', 'Strength', 'Cardio', 'Yoga', 'Mobility', 'HIIT'].map((l) => ({ value: l, label: l }));

export const Example = () => {
  const [v, setV] = useState('All');
  return <FilterBar label="Class type" options={options} value={v} onChange={setV} />;
};
```

Accessibility: Each chip is a button with its selected state; the sheet is a radio group named after the filter.

### FilterBar

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| label | `string` | yes |  | What is being filtered, the sheet's title ("Category"). |
| onChange | `(v: T) => void` | yes |  |  |
| options | `readonly { value: T; label: string }[]` | yes |  |  |
| value | `T` | yes |  |  |
| max | `number` |  | `4` | How many chips show before the rest go behind More. |

## WeekStrip (week-strip)

Seven days with activity dots; tap a day to select it.

```tsx
import { WeekStrip } from 'appgenome';

const days = ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((weekday, i) => ({ key: String(i), weekday, day: String(8 + i), count: i % 2, today: i === 3 }));

export const Example = () => <WeekStrip days={days} />;
```

Accessibility: Each day reads its date and how many sessions it has.

### WeekStrip

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| days | `{ key: string; weekday: string; day: string; count: number; today?: boolean }[]` | yes |  |  |
| onSelect | `(key: string) => void` |  |  |  |
| selected | `string` |  |  |  |

## Timeline (timeline)

A day’s plan in time order; done items are marked.

```tsx
import { Timeline } from 'appgenome';

export const Example = () => (
  <Timeline
    items={[
      { key: 'a', time: '07:00', title: 'Mobility', detail: '20 min', done: true },
      { key: 'b', time: '18:00', title: 'Heavy pull', detail: '50 min' },
    ]}
  />
);
```

Accessibility: Each item reads time, title, detail and whether it is done.

### Timeline

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| items | `{ key: string; time: string; title: string; detail?: string; done?: boolean; onPress?: …` | yes |  |  |

## EmptyState (empty-state)

What to do when there is nothing to show yet.

```tsx
import { Card, EmptyState } from 'appgenome';

export const Example = () => (
  <Card>
    <EmptyState icon="search" title="No workouts match" body="Try another word or filter." action="Show all" onAction={() => undefined} />
  </Card>
);
```

Accessibility: Title is a header; the action is a button.

### EmptyState

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| icon | `IconSource` | yes |  |  |
| title | `string` | yes |  |  |
| action | `string` |  |  |  |
| body | `string` |  |  |  |
| onAction | `() => void` |  |  |  |

## PhotoHero (photo-hero)

A photo with title and one call to action; the scrim keeps text readable on any photo.

```tsx
import { PhotoHero } from 'appgenome';

export const Example = ({ photo }: { photo: number }) => (
  <PhotoHero photo={photo} eyebrow="Today" title="Upper body" meta="45 min" cta="Start" onPress={() => undefined} />
);
```

Accessibility: The photo is decorative; the whole hero is one button named by its text.

### PhotoHero

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| photo | `ImageSourcePropType` | yes |  |  |
| title | `string` | yes |  |  |
| cta | `string` |  |  |  |
| eyebrow | `string` |  |  |  |
| meta | `string` |  |  |  |
| onPress | `() => void` |  |  |  |

## Shelf (shelf)

A horizontal row of cards, sized from the brand.

```tsx
import { Card, Shelf, Txt } from 'appgenome';

export const Example = () => (
  <Shelf
    title="Programs"
    items={['Iron Cycle', 'Soft Strength', 'Engine Builder']}
    keyOf={(x) => x}
    render={(x, size) => (
      <Card tone="alt" style={{ minHeight: size.height }}>
        <Txt variant="headline">{x}</Txt>
      </Card>
    )}
  />
);
```

Accessibility: Scrolls horizontally; each card keeps its own label.

### Shelf

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| items | `readonly T[]` | yes |  |  |
| keyOf | `(item: T) => string` | yes |  |  |
| render | `(item: T, size: { width: number; height: number }) => ReactNode` | yes |  | Renders one card at the width and height the genome chose. |
| action | `string` |  |  |  |
| onAction | `() => void` |  |  |  |
| title | `string` |  |  |  |

## Sheet (sheet)

A bottom sheet for filters and short tasks.

```tsx
import { useState } from 'react';
import { Button, Sheet, Txt } from 'appgenome';

export const Example = () => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button label="Filter" kind="secondary" onPress={() => setOpen(true)} />
      <Sheet visible={open} title="Filter" onClose={() => setOpen(false)}>
        <Txt>Your filters here</Txt>
        <Button label="Apply" onPress={() => setOpen(false)} />
      </Sheet>
    </>
  );
};
```

Accessibility: Modal: focus moves into it, the scrim and back gesture close it.

### Sheet

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| children | `ReactNode` | yes |  |  |
| onClose | `() => void` | yes |  |  |
| title | `string` | yes |  |  |
| visible | `boolean` | yes |  |  |

## Dialog (dialog)

Confirms a decision. Use destructive for actions that lose data; the confirm button names the action.

```tsx
import { useState } from 'react';
import { Button, Dialog } from 'appgenome';

export const Example = () => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button label="End workout" kind="secondary" onPress={() => setOpen(true)} />
      <Dialog visible={open} title="End this workout?" body="3 logged sets will not be saved." confirm="End workout" destructive onConfirm={() => setOpen(false)} onCancel={() => setOpen(false)} />
    </>
  );
};
```

Accessibility: Alert dialog; cancel is always present and reachable.

### Dialog

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| confirm | `string` | yes |  |  |
| onCancel | `() => void` | yes |  |  |
| onConfirm | `() => void` | yes |  |  |
| title | `string` | yes |  |  |
| visible | `boolean` | yes |  |  |
| body | `string` |  |  |  |
| cancel | `string` |  |  | The quiet way out. Defaults to the library's "Cancel" (provider `strings`). |
| destructive | `boolean` |  |  |  |

## Fab, AppNav (fab)

The screen's one primary action, floating above the content. Icon only, or extended with its label.

```tsx
import { Fab } from 'appgenome';

export const Example = () => <Fab icon="plus" label="Log a workout" onPress={() => undefined} />;
```

Accessibility: Button named by its label even when only the icon shows; at least the minimum touch size.

### Fab

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| icon | `IconSource` | yes |  |  |
| label | `string` | yes |  |  |
| onPress | `() => void` | yes |  |  |

### AppNav

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| children | `ReactNode` | yes |  |  |
| current | `string \| null` | yes |  | The current destination's id; null on a detail screen (no tab lit). |
| onPick | `(id: string) => void` | yes |  |  |
| tabs | `readonly AppNavTab[]` | yes |  |  |
| action | `MainAction \| null` |  |  | The one main action of the current screen, if it has one. |
| label | `string` |  | `'Sections'` | The side menu's accessible name. |
| showTabs | `boolean` |  | `true` | False in a full-screen flow (checkout, onboarding): no tabs, no side menu. |
| title | `string` |  |  | The side menu's heading. Absent = the brand's name. |

## Link (link)

An inline text link in the accent text colour. Underlined always, or only while pressed.

```tsx
import { Link } from 'appgenome';

export const Example = () => <Link onPress={() => undefined}>See the class rules</Link>;
```

Accessibility: Role link; the touch area meets the minimum height even though the text is smaller.

### Link

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| children | `string` | yes |  |  |
| onPress | `() => void` | yes |  |  |

## Rating (rating)

One to five stars or hearts. Pass onChange to make it a control; leave it out to show a score.

```tsx
import { useState } from 'react';
import { Rating } from 'appgenome';

export const Example = () => {
  const [stars, setStars] = useState(4);
  return <Rating label="Rate this class" value={stars} onChange={setStars} />;
};
```

Accessibility: One adjustable control: screen readers swipe up and down to change it and hear "4 of 5".

### Rating

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| label | `string` | yes |  |  |
| value | `number` | yes |  |  |
| max | `number` |  | `5` |  |
| onChange | `(v: number) => void` |  |  |  |

## NumberTicker (number-ticker)

A number that changes in front of the user. Counts to the new value or cross-fades; still brands just show it.

```tsx
import { useState } from 'react';
import { Button, NumberTicker } from 'appgenome';

export const Example = () => {
  const [total, setTotal] = useState(1240);
  return (
    <>
      <NumberTicker value={total} format={(v) => `${Math.round(v).toLocaleString('en')} kg`} />
      <Button label="Log a set" kind="secondary" onPress={() => setTotal((t) => t + 400)} />
    </>
  );
};
```

Accessibility: Announced once with the final value, not every frame of the count.

### NumberTicker

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| value | `number` | yes |  |  |
| format | `(v: number) => string` |  | `(v) => String(Math.round(v))` |  |
| variant | `'number' \| 'title' \| 'display'` |  | `'number'` |  |

## NumberStepper (number-stepper)

A count changed one step at a time: reps, weight, guests. Minus and plus disable at the limits.

```tsx
import { useState } from 'react';
import { NumberStepper } from 'appgenome';

export const Example = () => {
  const [kg, setKg] = useState(60);
  return <NumberStepper label="Weight" unit="kg" value={kg} step={2.5} min={0} onChange={setKg} />;
};
```

Accessibility: Adjustable control with increment and decrement actions; each button names what it changes.

### NumberStepper

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| label | `string` | yes |  |  |
| onChange | `(v: number) => void` | yes |  |  |
| value | `number` | yes |  |  |
| labelHidden | `boolean` |  | `false` | The row it sits in already says what it counts (a bag line): the label is only read out. |
| max | `number` |  | `Number.MAX_SAFE_INTEGER` |  |
| min | `number` |  | `0` |  |
| step | `number` |  | `1` |  |
| unit | `string` |  |  |  |

## OtpInput (otp-input)

A one-time code in separate cells, typed into one hidden field so paste and SMS autofill work.

```tsx
import { useState } from 'react';
import { OtpInput } from 'appgenome';

export const Example = () => {
  const [code, setCode] = useState('');
  return <OtpInput label="Code from the text message" value={code} onChange={setCode} />;
};
```

Accessibility: One text field with the one-time-code content type, so iOS and Android offer the code from the message.

### OtpInput

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| label | `string` | yes |  |  |
| onChange | `(v: string) => void` | yes |  |  |
| value | `string` | yes |  |  |
| error | `string` |  |  |  |
| length | `number` |  | `6` |  |

## Select (select)

Pick one of several options. The list opens in a bottom sheet; the trigger is a field or a chip.

```tsx
import { useState } from 'react';
import { Select } from 'appgenome';

const GOALS = [
  { value: 'strength', label: 'Get stronger' },
  { value: 'fat', label: 'Lose fat' },
  { value: 'move', label: 'Move better' },
] as const;

export const Example = () => {
  const [goal, setGoal] = useState<(typeof GOALS)[number]['value'] | null>(null);
  return <Select label="Main goal" value={goal} options={GOALS} onChange={setGoal} />;
};
```

Accessibility: The trigger reads its label and current value; options are a radio group in the sheet.

### Select

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| label | `string` | yes |  |  |
| onChange | `(v: T) => void` | yes |  |  |
| options | `readonly { value: T; label: string; swatch?: string }[]` | yes |  |  |
| value | `T \| null` | yes |  |  |
| placeholder | `string` |  |  | Shown before anything is chosen. Defaults to the library's "Choose". |

## ChipGroup (chip-group)

Several filters on at once. Wraps or scrolls sideways; selected chips fill with the tint or gain a check.

```tsx
import { useState } from 'react';
import { ChipGroup } from 'appgenome';

const KINDS = [
  { value: 'strength', label: 'Strength' },
  { value: 'cardio', label: 'Cardio' },
  { value: 'yoga', label: 'Yoga' },
  { value: 'hiit', label: 'HIIT' },
] as const;

export const Example = () => {
  const [on, setOn] = useState<(typeof KINDS)[number]['value'][]>(['strength']);
  return <ChipGroup label="Class types" value={on} options={KINDS} onChange={setOn} />;
};
```

Accessibility: Each chip is a checkbox with its checked state.

### ChipGroup

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| label | `string` | yes |  |  |
| onChange | `(v: T[]) => void` | yes |  |  |
| options | `readonly { value: T; label: string; swatch?: string }[]` | yes |  |  |
| value | `readonly T[]` | yes |  |  |
| labelHidden | `boolean` |  | `false` | The chips say it all (a single toggle chip): the label is only read out. |
| single | `boolean` |  | `false` | One choice only: the chips read as radio buttons and a tap replaces the choice. |

## AvatarGroup (avatar-group)

Who is in: a class, a squad. Overlapping or spaced, with a count for the rest.

```tsx
import { AvatarGroup } from 'appgenome';

export const Example = () => <AvatarGroup names={['Alex Moreno', 'Sam Lee', 'Priya Nair', 'Jo Kim', 'Dan Ruiz', 'Mia Chen']} />;
```

Accessibility: Read as one element: the number of people and their names.

### AvatarGroup

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| names | `readonly string[]` | yes |  |  |
| max | `number` |  | `4` |  |
| size | `'sm' \| 'md' \| 'lg'` |  | `'sm'` |  |

## Calendar (calendar)

A month to pick a day from. Today in the accent, the chosen day filled or ringed, dots under busy days.

```tsx
import { useState } from 'react';
import { Calendar } from 'appgenome';

export const Example = () => {
  const [day, setDay] = useState<string | null>(null);
  return <Calendar value={day} onChange={setDay} marks={['2026-12-14', '2026-12-16']} month="2026-12-01" />;
};
```

Accessibility: Each day is a button with its full date as the name and its selected state; month arrows are named.

### Calendar

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| onChange | `(iso: string) => void` | yes |  |  |
| value | `string \| null` | yes |  |  |
| marks | `readonly string[]` |  | `[]` |  |
| month | `string` |  |  |  |

## ActionSheet (action-sheet)

What you can do with one thing, from the bottom of the screen. Rows or a grid of tiles; destructive actions in red.

```tsx
import { useState } from 'react';
import { ActionSheet, Button } from 'appgenome';

export const Example = () => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button label="Workout options" kind="secondary" onPress={() => setOpen(true)} />
      <ActionSheet
        visible={open}
        title="Leg day"
        onClose={() => setOpen(false)}
        actions={[
          { label: 'Edit', icon: 'edit', onPress: () => undefined },
          { label: 'Share', icon: 'share', onPress: () => undefined },
          { label: 'Delete', icon: 'delete', destructive: true, onPress: () => undefined },
        ]}
      />
    </>
  );
};
```

Accessibility: Modal sheet; Cancel is always there and tapping outside closes it.

### ActionSheet

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| actions | `readonly SheetAction[]` | yes |  |  |
| onClose | `() => void` | yes |  |  |
| title | `string` | yes |  |  |
| visible | `boolean` | yes |  |  |
| cancel | `string` |  |  | Defaults to the library's "Cancel" (provider `strings`). |

## SideNav, AppNav (side-nav)

A side menu of grouped links (docs, dashboards). How the current page stands out, the group titles and the edge line come from the brand.

```tsx
import { useState } from 'react';
import { SideNav } from 'appgenome';

export const Example = () => {
  const [page, setPage] = useState('install');
  return (
    <SideNav
      label="Docs"
      value={page}
      onChange={setPage}
      groups={[
        { title: 'Start here', items: [{ id: 'intro', label: 'Introduction' }, { id: 'install', label: 'Installation' }] },
        { title: 'Components', items: [{ id: 'button', label: 'Button' }, { id: 'tabs', label: 'Tabs' }] },
      ]}
    />
  );
};
```

Accessibility: A navigation landmark named by `label`; each entry is a link and the current one is announced as selected. Every entry is a full touch target.

### SideNav

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| groups | `readonly SideNavGroup[]` | yes |  |  |
| label | `string` | yes |  |  |
| onChange | `(id: string) => void` | yes |  |  |
| value | `string` | yes |  |  |

### AppNav

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| children | `ReactNode` | yes |  |  |
| current | `string \| null` | yes |  | The current destination's id; null on a detail screen (no tab lit). |
| onPick | `(id: string) => void` | yes |  |  |
| tabs | `readonly AppNavTab[]` | yes |  |  |
| action | `MainAction \| null` |  |  | The one main action of the current screen, if it has one. |
| label | `string` |  | `'Sections'` | The side menu's accessible name. |
| showTabs | `boolean` |  | `true` | False in a full-screen flow (checkout, onboarding): no tabs, no side menu. |
| title | `string` |  |  | The side menu's heading. Absent = the brand's name. |

## PageIndex (page-index)

Docs, handbooks and settings areas: the pages down the side, "On this page" beside or above the page, and a pager. On a phone the index moves into a sheet behind a menu button, a row of chips, or after the page, as the brand decides.

```tsx
import { useState } from 'react';
import { PageIndex, Txt } from 'appgenome';

export const Example = () => {
  const [page, setPage] = useState('install');
  return (
    <PageIndex
      label="Docs"
      value={page}
      onChange={setPage}
      groups={[
        { title: 'Start here', items: [{ id: 'intro', label: 'Introduction' }, { id: 'install', label: 'Installation' }] },
        { title: 'Components', items: [{ id: 'button', label: 'Button' }] },
      ]}
      sections={[{ id: 'steps', label: 'Steps' }, { id: 'packages', label: 'Packages' }]}
      onSection={(id) => undefined /* scroll to the section with this id */}
      prev={{ id: 'intro', label: 'Introduction' }}
      next={{ id: 'button', label: 'Button' }}
    >
      <Txt variant="title">Installation</Txt>
    </PageIndex>
  );
};
```

Accessibility: The index is a navigation landmark named by `label`; on a phone the menu button says what it opens and the sheet has a title. "On this page" folds as an expandable control. Pager links say which way they go ("Next: Button").

### PageIndex

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| children | `ReactNode` | yes |  |  |
| groups | `readonly SideNavGroup[]` | yes |  |  |
| label | `string` | yes |  | What the index is ("Documentation"): names the menu and its landmark. |
| onChange | `(id: string) => void` | yes |  |  |
| value | `string` | yes |  |  |
| next | `PageLink` |  |  |  |
| onSection | `(id: string) => void` |  |  |  |
| prev | `PageLink` |  |  |  |
| sections | `readonly PageSection[]` |  | `[]` | The open page's sections, for "On this page". |
| title | `string` |  |  | The open page's title, shown in the narrow menu bar. Defaults to the open item's label. |

## Menu (menu)

What you can do with one thing, behind a "…" button: a popover under it or a bottom sheet, icons before or after the labels, and destructive items set apart.

```tsx
import { Menu } from 'appgenome';

export const Example = () => (
  <Menu
    label="Class options"
    items={[
      { label: 'Share', icon: 'share', onPress: () => undefined },
      { label: 'Add to calendar', icon: 'calendar', onPress: () => undefined },
      { label: 'Cancel booking', icon: 'delete', destructive: true, onPress: () => undefined },
    ]}
  />
);
```

Accessibility: The trigger is a button named by `label`; the items form a menu and each is a button.

### Menu

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| items | `readonly MenuItem[]` | yes |  |  |
| label | `string` | yes |  |  |
| icon | `IconSource` |  | `'more'` |  |

## FabMenu (fab-menu)

One floating button that opens a few related actions above it (log a workout, a meal, a check-in). Actions as labelled pills or small icons with labels beside them.

```tsx
import { FabMenu } from 'appgenome';

export const Example = () => (
  <FabMenu
    icon="plus"
    label="Log"
    actions={[
      { label: 'Workout', icon: 'train', onPress: () => undefined },
      { label: 'Meal', icon: 'nutrition', onPress: () => undefined },
    ]}
  />
);
```

Accessibility: The main button changes its name to Close while open; every action is a button with its label.

### FabMenu

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| actions | `readonly { label: string; icon: IconSource; onPress: () => void }[]` | yes |  |  |
| icon | `IconSource` | yes |  |  |
| label | `string` | yes |  |  |

## TimePicker (time-picker)

Asks for a time: spinning wheels, a typed field, or chips of the times on offer; in the page or in a sheet.

```tsx
import { useState } from 'react';
import { TimePicker } from 'appgenome';

export const Example = () => {
  const [time, setTime] = useState<string | null>('18:30');
  return <TimePicker label="Class time" value={time} onChange={setTime} slots={['07:00', '12:15', '18:30', '20:00']} />;
};
```

Accessibility: Wheels are adjustable controls: swipe up or down with a screen reader to change the hour or minute.

### TimePicker

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| label | `string` | yes |  |  |
| onChange | `(time: string) => void` | yes |  |  |
| value | `string \| null` | yes |  |  |
| slots | `readonly string[]` |  |  |  |

## RefreshScroll (refresh)

A scroll view that refreshes when pulled down, with the brand’s tint on the spinner.

```tsx
import { useState } from 'react';
import { RefreshScroll, Txt } from 'appgenome';

export const Example = () => {
  const [busy, setBusy] = useState(false);
  return (
    <RefreshScroll refreshing={busy} onRefresh={() => setBusy(false)}>
      <Txt>Today’s classes</Txt>
    </RefreshScroll>
  );
};
```

Accessibility: Pulling is a gesture only: also offer a way to reload that is a button.

### RefreshScroll

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| children | `ReactNode` | yes |  |  |
| onRefresh | `() => void` | yes |  |  |
| refreshing | `boolean` | yes |  |  |

## SwipeRow (swipe-row)

A row with actions behind it, revealed by swiping left: glyph and word, glyph or word, in full colour or tinted.

```tsx
import { ListRow, SwipeRow } from 'appgenome';

export const Example = () => (
  <SwipeRow actions={[{ label: 'Cancel', icon: 'delete', destructive: true, onPress: () => undefined }]}>
    <ListRow title="Vinyasa 60" subtitle="Today, 18:30" />
  </SwipeRow>
);
```

Accessibility: The actions are also the row’s accessibility actions, so screen reader users reach them without swiping.

### SwipeRow

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| actions | `readonly SwipeAction[]` | yes |  |  |
| children | `ReactNode` | yes |  |  |

## ChatThread (chat)

A conversation with a coach or the gym’s assistant. Bubble shape, how your own messages are filled, whether replies sit in bubbles, and how the speaker is shown come from the brand.

```tsx
import { ChatThread } from 'appgenome';

export const Example = () => (
  <ChatThread
    label="Coach Sam"
    messages={[
      { id: '1', from: 'them', name: 'Sam', text: 'How did the deadlifts feel?' },
      { id: '2', from: 'me', text: 'Heavy, but clean.' },
    ]}
  />
);
```

Accessibility: A log region named by `label`; each message is read with its sender.

### ChatThread

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| label | `string` | yes |  |  |
| messages | `readonly ChatMessage[]` | yes |  |  |

## Carousel (carousel)

Pages that snap one at a time: part of the next one showing, or one full page with a pager under it.

```tsx
import { Card, Carousel, Txt } from 'appgenome';

export const Example = () => (
  <Carousel
    label="Coaches"
    items={['Sam', 'Priya', 'Jo']}
    keyOf={(n) => n}
    renderItem={(n) => (
      <Card>
        <Txt variant="headline">{n}</Txt>
      </Card>
    )}
  />
);
```

Accessibility: A region named by `label`; the pager says which step of how many is showing.

### Carousel

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| items | `readonly T[]` | yes |  |  |
| keyOf | `(item: T) => string` | yes |  |  |
| label | `string` | yes |  |  |
| renderItem | `(item: T, index: number) => ReactNode` | yes |  |  |

## DataTable (table)

A table for the dashboard: rows divided by lines, stripes or space, a header that stays on screen, numbers lined up at the end.

```tsx
import { DataTable } from 'appgenome';

type Member = { id: string; name: string; visits: number };

export const Example = () => (
  <DataTable<Member>
    label="Members"
    keyOf={(m) => m.id}
    rows={[{ id: '1', name: 'Alex Moreno', visits: 12 }, { id: '2', name: 'Sam Lee', visits: 7 }]}
    columns={[
      { key: 'name', label: 'Name', value: (m) => m.name },
      { key: 'visits', label: 'Visits', numeric: true, value: (m) => String(m.visits) },
    ]}
  />
);
```

Accessibility: Table, row, column header and cell roles, so screen readers announce the column with each value.

### DataTable

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| columns | `readonly TableColumn<T>[]` | yes |  |  |
| keyOf | `(row: T) => string` | yes |  |  |
| label | `string` | yes |  |  |
| rows | `readonly T[]` | yes |  |  |
| maxHeight | `number` |  |  |  |
| wrap | `boolean` |  |  |  |

## CommandPalette (command)

Find any page or action by typing (⌘K on the web): near the top of the window or in its middle, results grouped under titles like the side menu’s.

```tsx
import { useState } from 'react';
import { Button, CommandPalette } from 'appgenome';

export const Example = () => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button label="Search" kind="secondary" onPress={() => setOpen(true)} />
      <CommandPalette
        visible={open}
        onClose={() => setOpen(false)}
        label="Go to"
        commands={[
          { id: 'members', label: 'Members', group: 'Pages', onRun: () => undefined },
          { id: 'new-class', label: 'New class', group: 'Actions', icon: 'plus', onRun: () => undefined },
        ]}
      />
    </>
  );
};
```

Accessibility: A modal dialog with a search field; Enter runs the first match and Escape closes it.

### CommandPalette

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| commands | `readonly Command[]` | yes |  |  |
| label | `string` | yes |  |  |
| onClose | `() => void` | yes |  |  |
| visible | `boolean` | yes |  |  |

## NavRail (nav-rail)

The tab bar on its side, for tablets and narrow windows: labels like the tab bar’s and an optional floating action at the top.

```tsx
import { useState } from 'react';
import { NavRail } from 'appgenome';

export const Example = () => {
  const [tab, setTab] = useState('home');
  return (
    <NavRail
      label="Main"
      value={tab}
      onChange={setTab}
      items={[
        { id: 'home', label: 'Home', icon: 'home' },
        { id: 'classes', label: 'Classes', icon: 'classes' },
      ]}
    />
  );
};
```

Accessibility: A navigation landmark; each entry is a tab and the current one is announced as selected.

### NavRail

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| items | `readonly NavRailItem[]` | yes |  |  |
| label | `string` | yes |  |  |
| onChange | `(id: string) => void` | yes |  |  |
| value | `string` | yes |  |  |
| action | `ReactNode` |  |  |  |

## Tooltip (tooltip)

A short hint on hover or keyboard focus, or on a long press on touch screens. Its tone follows the brand’s floating messages.

```tsx
import { IconButton, Tooltip } from 'appgenome';

export const Example = () => (
  <Tooltip label="Export as CSV">
    <IconButton icon="share" label="Export" onPress={() => undefined} />
  </Tooltip>
);
```

Accessibility: The hint is also the accessibility hint; never put information only in a tooltip.

### Tooltip

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| children | `ReactNode` | yes |  |  |
| label | `string` | yes |  |  |

## IconToggle (toggle)

An on/off icon button (save, follow, mute): tinted or accent-filled when on.

```tsx
import { useState } from 'react';
import { IconToggle } from 'appgenome';

export const Example = () => {
  const [saved, setSaved] = useState(false);
  return <IconToggle icon="heart" label="Save class" value={saved} onChange={setSaved} />;
};
```

Accessibility: A toggle button: read as pressed or not pressed.

### IconToggle

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| icon | `IconSource` | yes |  |  |
| label | `string` | yes |  |  |
| onChange | `(on: boolean) => void` | yes |  |  |
| value | `boolean` | yes |  |  |

## Breadcrumb (breadcrumb)

Where a page sits in the docs or dashboard, separated by chevrons, slashes or dots.

```tsx
import { Breadcrumb } from 'appgenome';

export const Example = () => <Breadcrumb label="You are here" items={[{ label: 'Docs', onPress: () => undefined }, { label: 'Components', onPress: () => undefined }, { label: 'Menu' }]} />;
```

Accessibility: A navigation landmark; the current page is marked aria-current.

### Breadcrumb

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| items | `readonly { label: string; onPress?: () => void }[]` | yes |  |  |
| label | `string` | yes |  |  |

## Pagination (pagination)

Pages of a long list: numbers marked like the tabs, or "Page 2 of 9" with previous and next.

```tsx
import { useState } from 'react';
import { Pagination } from 'appgenome';

export const Example = () => {
  const [page, setPage] = useState(4);
  return <Pagination label="Members pages" page={page} count={12} onChange={setPage} />;
};
```

Accessibility: Each number is read as "Page n of m"; the current one is selected.

### Pagination

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| count | `number` | yes |  |  |
| label | `string` | yes |  |  |
| onChange | `(page: number) => void` | yes |  |  |
| page | `number` | yes |  |  |

## ButtonGroup (button-group)

Buttons that belong together, spaced apart or connected in one outline.

```tsx
import { ButtonGroup } from 'appgenome';

export const Example = () => (
  <ButtonGroup label="Timer" buttons={[{ label: 'Pause', onPress: () => undefined }, { label: 'Skip', onPress: () => undefined }]} />
);
```

Accessibility: A group named by `label`; each part is a button.

### ButtonGroup

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| buttons | `readonly { label: string; onPress: () => void }[]` | yes |  |  |
| label | `string` | yes |  |  |

## Combobox (combobox)

Pick one or several from a long list by typing: matches under the field or in a sheet, picks as chips or a count.

```tsx
import { useState } from 'react';
import { Combobox } from 'appgenome';

export const Example = () => {
  const [picked, setPicked] = useState<string[]>([]);
  return (
    <Combobox
      label="Exercises"
      multiple
      value={picked}
      onChange={setPicked}
      options={[
        { value: 'squat', label: 'Back squat' },
        { value: 'deadlift', label: 'Deadlift' },
        { value: 'row', label: 'Barbell row' },
      ]}
    />
  );
};
```

Accessibility: Matches are radios (one) or checkboxes (several) in a list named by the label.

### Combobox

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| label | `string` | yes |  |  |
| onChange | `(value: T[]) => void` | yes |  |  |
| options | `readonly { value: T; label: string }[]` | yes |  |  |
| value | `readonly T[]` | yes |  |  |
| multiple | `boolean` |  |  |  |

## TabBar, AppNav, useMainAction (tab-bar)

Bottom navigation. Indicator, labels and an optional centre action come from the brand. AppNav places the tabs and the one main action for the platform: a tab bar with the action in the top bar on iOS, the M3 navigation bar with a floating action on Android, a side menu with the action on top on a wide web window.

```tsx
import { useState } from 'react';
import { TabBar, type IconName } from 'appgenome';

export const Example = () => {
  const [tab, setTab] = useState('home');
  const items = (['home', 'train', 'progress', 'profile'] as const satisfies readonly IconName[]).map((id) => ({ id, label: id[0]!.toUpperCase() + id.slice(1), icon: id, active: tab === id, onPress: () => setTab(id) }));
  return <TabBar items={items} />;
};
```

Accessibility: Tab list; the active tab is selected; labels stay readable even when the brand hides them visually.

### TabBar

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| items | `TabBarItem[]` | yes |  |  |
| center | `ReactNode` |  |  |  |

### AppNav

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| children | `ReactNode` | yes |  |  |
| current | `string \| null` | yes |  | The current destination's id; null on a detail screen (no tab lit). |
| onPick | `(id: string) => void` | yes |  |  |
| tabs | `readonly AppNavTab[]` | yes |  |  |
| action | `MainAction \| null` |  |  | The one main action of the current screen, if it has one. |
| label | `string` |  | `'Sections'` | The side menu's accessible name. |
| showTabs | `boolean` |  | `true` | False in a full-screen flow (checkout, onboarding): no tabs, no side menu. |
| title | `string` |  |  | The side menu's heading. Absent = the brand's name. |

## TopBar, Brandmark (top-bar)

The bar at the top of a screen: brandmark or title, and trailing actions.

```tsx
import { Brandmark, IconButton, TopBar } from 'appgenome';

export const Example = () => (
  <TopBar leading={<Brandmark />} trailing={<IconButton icon="profile" label="Profile" onPress={() => undefined} />} />
);
```

Accessibility: Brandmark reads the app name; trailing actions need labels.

### TopBar

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| leading | `ReactNode` |  |  |  |
| title | `string` |  |  |  |
| trailing | `ReactNode` |  |  |  |

### Brandmark

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| name | `string` |  |  |  |

## Other components

### MarketingPage

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| facts | `MarketingFacts` | yes |  |  |
| onAction | `(id: string) => unknown` | yes |  |  |
| page | `MarketingSpec` | yes |  |  |

### PromoFrame

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| children | `ReactNode` | yes |  |  |
| format | `PromoFormat` | yes |  |  |
| label | `string` | yes |  | What the image says, for people who cannot see it (also its alt text where it is published). |
| tone | `PromoTone` |  | `'soft'` | soft: a pale brand fill (default); brand: the full brand colour, for one image in a set; plain: the page colour. |
| width | `number` |  |  | Shown width in px; leave out to draw it at its exported size. |

### PromoTitle

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| title | `string` | yes |  |  |
| sub | `string` |  |  |  |

### PromoDevice

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| children | `ReactNode` | yes |  |  |
| share | `number` |  | `PROMO_DEVICE.share` |  |

### AppgenomeProvider

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| children | `ReactNode` | yes |  |  |
| ambient | `Ambient` |  |  | Dress the brand for the hour and the weather (see ambientise). Leave out to keep the brand as it is. |
| brand | `AppSpec` |  |  | From createBrand() or brandFromJson(). Leave out for the grey skeleton. |
| catalog | `Catalog` |  | `DESIGN_CATALOG` | The app's domain catalog (`domain.catalog`, see defineDomain): fonts are looked up in it and navigation reads intent labels from it. Defaults to the design catalog, which has no domain. |
| designCheck | `DesignCheckOption` |  | `true` | Development only (never in a production build): checks the rendered screen against the layout rules and shows a pill with what breaks them (web; console warnings on native). `false` switches it off; `{ ignore: ['font-sizes'] }` skips rules. Silence one part of the screen with `data-design-ignore="rule"` on it. |
| fallback | `ReactNode` |  | `null` | Rendered while the brand's fonts load. |
| frame | `Frame` |  | `'full'` | `full` (default): the app fills whatever holds it. `phone`: on a window wider than `ui.layout.phone` it sits in a phone-width column, full height, and sheets and dialogs open inside that column (on the web) instead of over the whole window. Use it on the outermost provider. |
| logo | `ImageSourcePropType` |  |  | Leave out to show a monogram (the name's initial on the accent) in the brandmark. |
| photo | `ImageSourcePropType` |  |  |  |
| platform | `DesignPlatform` |  | `platformOf(Platform.OS)` | Which platform's design to draw: `ios`, `android` or `web`. Defaults to the one the app runs on (Platform.OS), so one brand looks native on each. |
| rules | `RuleConfig` |  |  | The app's design rules (usually `appgenome.rules.ts`): the highest level, final. Raise or lower any rule, tune its params within bounds, lock it against scopes. Loosening an accessibility rule needs a `reason`. Read by the design check, the tree rules and the screen scripts. A nested provider uses its parent's rules. |
| strings | `Partial<LibraryStrings>` |  |  | The library's own words (Undo, Cancel, Close…), in your language or voice. Anything left out keeps its default; nested providers inherit. |
| trends | `Trends` |  |  | The domain's trends (engine/tuning.ts): the genome leans toward what its apps commonly do. |
| tuning | `Tuning` |  |  | Changes made by eye in dev mode (usually `tuning.json` next to the brand, written by `npm run tune -- serve`): gene pins and token steps, on top of the library's own defaults. Defaults to the brand's `tuning`, if any. |
| tuningKey | `string` |  |  | Which app the tuning belongs to, so nested providers of one app share it. Defaults to the brand's name. |

### RuleScope

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| children | `ReactNode` | yes |  |  |
| reason | `string` |  |  |  |
| rules | `Readonly<Record<string, 'off'>>` |  |  |  |
| screen | `boolean` |  |  |  |

### Bars

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| values | `number[]` | yes |  |  |
| labels | `string[]` |  |  |  |
| size | `'sm' \| 'md'` |  | `'sm'` |  |

### Grid

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| items | `readonly T[]` | yes |  |  |
| keyOf | `(item: T) => string` | yes |  |  |
| render | `(item: T, index: number) => ReactNode` | yes |  |  |
| columns | `number` |  |  | A fixed number of columns. Wins over `minItemWidth`. |
| gap | `Space` |  | `'gutter'` |  |
| minItemWidth | `number` |  |  | The narrowest an item may get; the grid fits as many columns as it can. |

### List

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| data | `readonly T[]` | yes |  |  |
| keyOf | `(item: T) => string` | yes |  |  |
| renderItem | `(item: T, index: number) => ReactElement` | yes |  |  |
| empty | `ReactElement` |  |  | Shown when `data` is empty. |
| header | `ReactElement` |  |  |  |
| onEndReached | `() => void` |  |  | Load the next page. |
| padded | `boolean` |  | `true` |  |

### Page

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| children | `ReactNode` | yes |  |  |
| fab | `ReactNode` |  |  | The screen's floating action (a Fab). Sits above the snackbar. |
| footer | `ReactNode` |  |  | A bar fixed under the scrolling content (price + Add to bag, Back + Continue). |
| onRefresh | `() => Promise<unknown>` |  |  |  |
| padded | `boolean` |  | `true` |  |
| snackbar | `ReactNode` |  |  | A Snackbar. Sits above the footer, under the fab. |

### Row

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| children | `ReactNode` | yes |  |  |
| gap | `Space` |  | `'stack'` |  |
| style | `StyleProp<ViewStyle>` |  |  |  |
| wrap | `boolean` |  |  |  |

### Tap

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| children | `ReactNode` | yes |  |  |
| align | `'center' \| 'flex-start' \| 'flex-end' \| 'stretch'` |  | `'center'` |  |
| busy | `boolean` |  |  |  |
| checked | `boolean` |  |  |  |
| disabled | `boolean` |  |  | Shown but not usable; screen readers say "dimmed". |
| expanded | `boolean` |  |  | For controls that open and close something (accordion, select). |
| hint | `string` |  |  | What happens on activation, when the label alone does not say. |
| label | `string` |  |  |  |
| onPress | `() => void` |  |  |  |
| pressed | `boolean` |  |  | A toggle button that is on (a saved heart): read as "pressed". Not for choices among several; use `selected`. |
| role | `'button' \| 'link' \| 'tab' \| 'switch' \| 'checkbox' \| 'radio'` |  | `'button'` |  |
| selected | `boolean` |  |  | The chosen one among several (a tab, a segment). |
| style | `StyleProp<ViewStyle>` |  |  |  |

### BarContext

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| value | `T` | yes |  |  |
| children | `ReactNode \| undefined` |  |  |  |

### Pressy

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| children | `ReactNode` | yes |  |  |
| accessibilityLabel | `string` |  |  |  |
| accessibilityRole | `'button' \| 'link' \| 'tab'` |  | `'button'` |  |
| accessibilityState | `{ selected?: boolean; pressed?: boolean; checked?: boolean }` |  |  | `selected` for a choice among several; `pressed` for a toggle button (on or off); `checked` for a done mark. |
| onPress | `() => void` |  |  |  |
| outer | `StyleProp<ViewStyle>` |  |  | Layout of the touch area itself (width in a grid, flex in a row). |
| style | `StyleProp<ViewStyle>` |  |  |  |

### Swatch

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| color | `string` | yes |  |  |

### ScreenTitle

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| title | `string` | yes |  |  |
| overline | `string` |  |  |  |
| right | `ReactNode` |  |  |  |

### BackButton

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| onPress | `() => void` | yes |  |  |
| label | `string` |  |  |  |

### Price

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| amount | `number` | yes |  |  |
| compareAt | `number` |  |  | The old price. Shown only when it is higher than `amount`. |
| currency | `string` |  | `'USD'` | ISO 4217 code. |
| exact | `boolean` |  | `false` | Always show cents (totals), instead of dropping ".00" from whole amounts. |
| locale | `string` |  |  | BCP 47 tag. Defaults to the device's. |
| saving | `boolean` |  | `false` | Show the saving as a percentage after the old price. |
| size | `'md' \| 'lg'` |  | `'md'` | `lg` for a product page's main price. |

### Enter

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| children | `ReactNode` | yes |  |  |
| index | `number` |  | `0` |  |
| role | `MotionRole` |  | `'enter'` |  |
| style | `StyleProp<ViewStyle>` |  |  |  |

### Exit

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| children | `ReactNode` | yes |  |  |
| show | `boolean` | yes |  |  |
| onExited | `() => void` |  |  | After it has left and unmounted (move the item elsewhere, drop it from state). |
| role | `'exit' \| 'overlayOut'` |  | `'exit'` | `exit` for content leaving a screen or list; `overlayOut` for things that float (a toast, a chip). |
| style | `StyleProp<ViewStyle>` |  |  |  |

### Selectable

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| children | `ReactNode` | yes |  |  |
| on | `boolean` | yes |  |  |
| style | `StyleProp<ViewStyle>` |  |  |  |

### Staggered

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| children | `ReactNode` | yes |  |  |

### Field

| Prop | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| ask | `'toggle'` | yes |  |  |
| label | `string` | yes |  |  |
| onChange | `(v: boolean) => void` | yes |  |  |
| value | `boolean` | yes |  |  |
| hint | `string` |  |  |  |
| labelHidden | `boolean` |  |  | A heading above, or the row it sits in, already asks the question: the label is only read out (pick, multi, amount). |
