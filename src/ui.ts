/**
 * appgenome UI: the public entry. Everything a React Native app imports
 * comes from here; nothing here reaches the demo apps or the website.
 */
export { createBrand, type BrandOptions } from './library/brand';
export { appBrandPrompt, appBrandSchema, appFromJson, parseAppBrandJson, SKELETON_DESIGN, skeletonAppFor, skeletonDesign, skeletonJsonFor, type BrandJson, type BrandJsonResult } from './library/brand-json';
// Domains: the library knows none. An app defines its own (fitness in src/domain/fitness is one example).
export { defineDomain, featuresOf, profilesOf, type Domain } from './engine/domain';
export {
  catalogFromModel,
  sitemapOf,
  taskPriority,
  type DomainModel,
  type FieldKind as ModelFieldKind,
  type Frequency,
  type Importance,
  type ObjectDef,
  type Sitemap,
  type SitemapPage,
  type TaskDef,
  type TaskVerb,
} from './engine/model';
export {
  checkMarketing,
  MARKETING_RULES,
  MARKETING_WIDE,
  marketingSpec,
  STORY,
  type MarketingAction,
  type MarketingFacts,
  type MarketingSection,
  type MarketingSpec,
  type SectionId,
} from './engine/marketing';
export { MarketingPage } from './archetypes/marketing';
export { PromoFrame, PromoTitle, PromoDevice, type PromoTone } from './archetypes/promo';
export { PROMO_FORMATS, PROMO_FORMAT_IDS, PROMO_BASE_WIDTH, promoScale, type PromoFormat, type PromoFormatSpec } from './engine/promo';
export { DESIGN_FONTS, DESIGN_TONES } from './engine/design-catalog';
export { STYLE_DIMS, vec, type StyleVector } from './engine/vector';
export { DESIGN_BRAND_PROMPT, DESIGN_CATALOG, DesignBrandSchema, designFromJson, parseDesignBrandJson, type DesignBrand, type DesignBrandResult } from './library/brand-json';
export { appNameFromFile, brandFromLogoColours, paletteFromImageUrl, paletteFromPixels, type LogoPalette, type PaletteOptions } from './library/logo-colours';
export { LIBRARY_STRINGS, useStrings, type LibraryStrings } from './runtime/strings';
export type { BlockDef, BodyPlan, Catalog, FontPairingDef, IntentDef, NavArchetypeDef, ProfileDef, ScreenArchetypeDef, ToneDef } from './engine/catalog';
export type { Frame } from './archetypes/ui/overlay';
export { AppgenomeProvider } from './runtime/AppgenomeProvider';
export { useAction, useActions } from './runtime/app-context';
export { PLATFORM_LABEL, PLATFORMS, platformOf, type DesignPlatform } from './engine/platform';
export { auditDom, DESIGN_RULES, type AuditOptions, type DesignFinding, type DesignRule, type DesignRuleId } from './runtime/design-audit';
export type { DesignCheckOption } from './runtime/design-check-host';
export { RULEBOOK } from './rules/registry';
export { RUNTIME_RULES, type ProtectedRuleId, type RuntimeRuleId } from './rules/catalogue';
export { defineRules, PRESETS, resolveRules, scopeMayLoosen, type BrandRules, type Preset, type RuleConfig, type RuleSetting, type RulesMap } from './rules/config';
export type { Category, Level, ParamValue, ResolvedRule, ResolvedRules, RuleMeta, Severity, Where } from './rules/types';
export { RuleScope } from './runtime/rule-scope';
export { useRules } from './runtime/rules-context';
export { useTheme, type Theme } from './runtime/theme';
export type { AppSpec } from './engine/spec';
export { upgradeSpec, V1_COLOR_RENAMES } from './engine/migrate';

// Atoms
export { Bars, Button, Card, Chip, Divider, Grid, List, Page, ProgressLine, Row, Tap, Txt } from './archetypes/ui/primitives';
export { buttonTreatment, mediumStyleFor, resolveEmphasis, type ActionTone, type ButtonKind, type ButtonTreatment, type Emphasis } from './archetypes/ui/emphasis';
export { Avatar, Badge, Checkbox, RadioGroup, Slider, Spinner, Switch, TextField, type BadgeTone, type TextFieldInputProps } from './archetypes/ui/controls';
export { BarContext, barTone, Icon, IconButton, IconTile, Pressy, Skeleton, Swatch, type IconButtonTone, type IconName, type IconSource } from './archetypes/ui/kit';
export { haptic, StepIndicator } from './archetypes/ui/blocks';
export { SideNav, type SideNavGroup, type SideNavItem } from './archetypes/ui/sidenav';
export { PageIndex, type PageLink, type PageSection } from './archetypes/ui/page-index';
export { ScrollArea, scrollbarCss, scrollbarLook, type ScrollbarLook } from './archetypes/ui/scrollbar';
// Molecules
export { Accordion, Banner, EmptyState, SearchField, Segmented, Snackbar, Tabs, useSnackbar, type SnackbarTone } from './archetypes/ui/controls';
export { DateTile, ListGroup, ListRow, ScreenTitle, SectionHeader, todayLine } from './archetypes/ui/kit';
export { StatTile, Timeline, WeekStrip } from './archetypes/ui/blocks';
// Organisms
export { Dialog, Sheet } from './archetypes/ui/controls';
export { PhotoHero } from './archetypes/ui/kit';
export { Shelf } from './archetypes/ui/blocks';
export { ZoomView } from './archetypes/ui/zoom';
export { BackButton, Brandmark, TabBar, TopBar, useLabelOf, type TabBarItem } from './archetypes/nav/shared';
export { AppNav, actionPlacement, useMainAction, type ActionPlacement, type AppNavTab, type MainAction } from './archetypes/nav/app-nav';
// Charts
export { ActionSheet, AvatarGroup, Calendar, ChipGroup, Fab, formatPrice, Link, NumberStepper, NumberTicker, OtpInput, Price, Rating, Select, type SheetAction } from './archetypes/ui/extended';
export { LineChart, Ring, Sparkline } from './archetypes/ui/charts';
// Data patterns: a quantity against a limit, a whole in parts, a filter that stays on one line
export { Breakdown, FilterBar, Meter, type BreakdownItem, type DataStatus } from './archetypes/ui/data';
export { seriesColors } from './engine/color';
export { definePalettes, traceRoles, PALETTE_TONES, PALETTE_FAMILIES, ROLE_PALETTE } from './engine/palettes';
export type { Palettes, TonalPalette, PaletteFamily, Tone, RoleTrace } from './engine/palettes';
// From the component-gaps survey (Flutter, Apple HIG, shadcn/ui)
export {
  Breadcrumb,
  ButtonGroup,
  Carousel,
  ChatThread,
  Combobox,
  CommandPalette,
  DataTable,
  FabMenu,
  IconToggle,
  Menu,
  NavRail,
  Pagination,
  RefreshScroll,
  SwipeRow,
  TimePicker,
  Tooltip,
  type ChatMessage,
  type Command,
  type MenuItem,
  type NavRailItem,
  type SwipeAction,
  type TableColumn,
} from './archetypes/ui/extras';
// Motion
export { Enter, Exit, Selectable, Staggered } from './archetypes/ui/motion';
export { Field, useFieldControl, type FieldProps, type Option } from './archetypes/ui/field';
export { BEHAVIOUR_RULES, controlFor, FIELD_CONTROLS, FIELD_RULES, GLYPH_SHAPE, GLYPH_STYLES, ICON_STYLES, iconStrokeOf, MOTION_STYLES, motionFrames, type ControlChoice, type FieldAsk, type FieldKind, type GlyphMeaning, type Frames, type MotionPart } from './engine/behaviour';

export { ambientise, daylightAt, weatherFromCode, DAYLIGHTS, WEATHERS, type Ambient, type Daylight, type Weather } from './engine/ambient';
// Tuning: changes made by eye in dev mode (Alt+T on the web) or by an AI through `npm run tune`
export { EMPTY_TUNING, mergeTuning, parseTuning, TrendsSchema, TuneChangeSchema, TuningSchema, TUNE_SCOPES, type Trends, type TuneChange, type TuneScope, type Tuning } from './engine/tuning';
export { applyTuneChanges, buildTrends, describeForAi, inspectComponent, shuffleComponent, TrendSourceSchema, type ComponentState, type TrendSource } from './library/tune';
