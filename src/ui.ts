/**
 * appgenome UI: the public entry. Everything a React Native app imports
 * comes from here; nothing here reaches the demo apps or the website.
 */
export { createBrand, type BrandOptions } from './library/brand';
export { BRAND_PROMPT, BrandJsonSchema, brandFromJson, parseBrandJson, SKELETON_JSON, skeletonBrand, type BrandJson } from './library/brand-json';
export { AppgenomeProvider } from './runtime/AppgenomeProvider';
export { useTheme, type Theme } from './runtime/theme';
export type { AppSpec } from './engine/spec';

// Atoms
export { Bars, Button, Card, Chip, Divider, List, Page, ProgressLine, Row, Tap, Txt } from './archetypes/ui/primitives';
export { Avatar, Badge, Checkbox, RadioGroup, Slider, Spinner, Switch, TextField } from './archetypes/ui/controls';
export { Icon, IconButton, IconTile, Pressy, Skeleton, Swatch, type IconName, type IconSource } from './archetypes/ui/kit';
export { haptic, StepIndicator } from './archetypes/ui/blocks';
// Molecules
export { Accordion, Banner, EmptyState, SearchField, Segmented, Snackbar, Tabs, useSnackbar } from './archetypes/ui/controls';
export { DateTile, ListRow, ScreenTitle, SectionHeader, todayLine } from './archetypes/ui/kit';
export { StatTile, Timeline, WeekStrip } from './archetypes/ui/blocks';
// Organisms
export { Dialog, Sheet } from './archetypes/ui/controls';
export { PhotoHero } from './archetypes/ui/kit';
export { Shelf } from './archetypes/ui/blocks';
export { BackButton, Brandmark, TabBar, TopBar } from './archetypes/nav/shared';
// Charts
export { ActionSheet, AvatarGroup, Calendar, ChipGroup, Fab, Link, NumberStepper, NumberTicker, OtpInput, Rating, Select, type SheetAction } from './archetypes/ui/extended';
export { LineChart, Ring, Sparkline } from './archetypes/ui/charts';
// Motion
export { Enter, Selectable, Staggered } from './archetypes/ui/motion';
export { Field, useFieldControl, type FieldProps, type Option } from './archetypes/ui/field';
export { BEHAVIOUR_RULES, controlFor, FIELD_CONTROLS, FIELD_RULES, ICON_STYLES, iconStrokeOf, MOTION_STYLES, motionFrames, type ControlChoice, type FieldAsk, type FieldKind, type Frames, type MotionPart } from './engine/behaviour';

export { ambientise, daylightAt, weatherFromCode, DAYLIGHTS, WEATHERS, type Ambient, type Daylight, type Weather } from './engine/ambient';
