import { useMemo } from 'react';
import { View } from 'react-native';
import { controlFor, type ControlChoice, type FieldAsk } from '../../engine/behaviour';
import { useTheme } from '../../runtime/theme';
import { useRules } from '../../runtime/rules-context';
import { fieldTuning } from '../../rules/config';
import { Checkbox, RadioGroup, Segmented, Slider, Switch } from './controls';
import { ChipGroup, NumberStepper, Select } from './extended';
import { Txt } from './primitives';

export type Option<T extends string> = {
  value: T;
  label: string;
  /** A colour from the data (a product's colourway), drawn as a small dot before the label. */
  swatch?: string;
};
type Common = {
  label: string;
  hint?: string;
  /** A heading above, or the row it sits in, already asks the question: the label is only read out (pick, multi, amount). */
  labelHidden?: boolean;
};

/**
 * A field asks one business question; the brand decides the control.
 *
 * `ask` names the question's shape: a yes or no (`toggle`), one of several
 * (`pick`), any of several (`multi`) or a number (`amount`). The genome picks
 * the control this brand prefers (switch or checkbox or chip; segments or radio
 * rows or chips or a menu; chips or checks; stepper or slider) and the field
 * rules rule out the wrong ones for this question: a setting that `applies`
 * `now` is never a checkbox, one that waits for Save never a switch, eight
 * options never segments, a range of a hundred never a stepper. `use` says what
 * the answer is for: a `count` of things is always stepped, a `setting` is never
 * a chip. Options may carry a `swatch` colour, drawn before their label.
 */
export type FieldProps<T extends string = string> =
  | (Common & {
      ask: 'toggle';
      /** `now`: takes effect on tap (default). `on-save`: part of a form that is saved later. */
      applies?: 'now' | 'on-save';
      /** `setting` (default): a preference, never a chip. `filter`: narrows a list, so a chip is allowed. */
      use?: 'setting' | 'filter';
      value: boolean;
      onChange: (v: boolean) => void;
    })
  | (Common & { ask: 'pick'; options: readonly Option<T>[]; value: T; onChange: (v: T) => void })
  | (Common & { ask: 'multi'; options: readonly Option<T>[]; value: readonly T[]; onChange: (v: T[]) => void })
  | (Common & {
      ask: 'amount';
      /** `measure` (default): a value on a scale. `count`: whole things (items, guests), always a stepper. */
      use?: 'count' | 'measure';
      min: number;
      max: number;
      step?: number;
      unit?: string;
      /** How the value reads ("7 · Hard"); a stepper shows it under the number. */
      format?: (v: number) => string;
      value: number;
      onChange: (v: number) => void;
    });

const askOf = <T extends string>(p: FieldProps<T>): FieldAsk => {
  if (p.ask === 'toggle') return { kind: 'toggle', applies: p.applies ?? 'now', use: p.use ?? 'setting' };
  if (p.ask === 'amount') return { kind: 'amount', min: p.min, max: p.max, step: p.step ?? 1, use: p.use ?? 'measure' };
  return { kind: p.ask, options: p.options.map((o) => o.label) };
};

/** Which control a field gets with the current brand, and why (for docs and studios). */
export const useFieldControl = <T extends string>(p: FieldProps<T>): ControlChoice => controlFor(useTheme().genes, askOf(p), useFieldTuning());

/** The app's field rules (switched off, limits moved), from its resolved rules. */
const useFieldTuning = () => {
  const rules = useRules();
  return useMemo(() => fieldTuning(rules), [rules]);
};

const Hint = ({ text }: { text?: string }) => (text ? <Txt variant="caption">{text}</Txt> : null);

export const Field = <T extends string = string>(p: FieldProps<T>) => {
  const theme = useTheme();
  const { control } = controlFor(theme.genes, askOf(p), useFieldTuning());
  const gap = { gap: theme.ui.space.tight };
  // Radio and checkbox rows are padded out to the touch target, so their marks already sit below the label.
  const padded = { gap: 0 };
  if (p.ask === 'toggle') {
    if (control === 'switch') return <Switch value={p.value} onChange={p.onChange} label={p.label} hint={p.hint} />;
    return (
      <View style={gap}>
        {control === 'checkbox' ? (
          <Checkbox checked={p.value} onChange={p.onChange} label={p.label} />
        ) : (
          <ChipGroup value={p.value ? ['on'] : []} options={[{ value: 'on', label: p.label }]} onChange={(v) => p.onChange(v.length > 0)} label={p.label} labelHidden />
        )}
        <Hint text={p.hint} />
      </View>
    );
  }
  if (p.ask === 'pick') {
    const body =
      control === 'segmented' ? (
        <View style={gap}>
          {p.labelHidden ? null : <Txt variant="label">{p.label}</Txt>}
          <Segmented value={p.value} options={p.options} onChange={p.onChange} label={p.label} />
        </View>
      ) : control === 'radio' ? (
        <View style={padded}>
          {p.labelHidden ? null : <Txt variant="label">{p.label}</Txt>}
          <RadioGroup value={p.value} options={p.options} onChange={p.onChange} label={p.label} />
        </View>
      ) : control === 'chips' ? (
        <ChipGroup single value={[p.value]} options={p.options} onChange={(v) => p.onChange(v[0] ?? p.value)} label={p.label} labelHidden={p.labelHidden} />
      ) : (
        <Select value={p.value} options={p.options} onChange={p.onChange} label={p.label} />
      );
    return (
      <View style={gap}>
        {body}
        <Hint text={p.hint} />
      </View>
    );
  }
  if (p.ask === 'multi') {
    return (
      <View style={gap}>
        {control === 'chips' ? (
          <ChipGroup value={p.value} options={p.options} onChange={p.onChange} label={p.label} labelHidden={p.labelHidden} />
        ) : (
          <View accessibilityLabel={p.label} style={padded}>
            {p.labelHidden ? null : <Txt variant="label">{p.label}</Txt>}
            {p.options.map((o) => {
              const on = p.value.includes(o.value);
              return <Checkbox key={o.value} checked={on} label={o.label} onChange={() => p.onChange(on ? p.value.filter((v) => v !== o.value) : [...p.value, o.value])} />;
            })}
          </View>
        )}
        <Hint text={p.hint} />
      </View>
    );
  }
  const step = p.step ?? 1;
  const format = p.format ?? ((v: number) => (p.unit ? `${v} ${p.unit}` : String(v)));
  return (
    <View style={gap}>
      {control === 'stepper' ? (
        <NumberStepper value={p.value} onChange={p.onChange} label={p.label} labelHidden={p.labelHidden} min={p.min} max={p.max} step={step} unit={p.unit} />
      ) : (
        <Slider value={p.value} min={p.min} max={p.max} step={step} onChange={p.onChange} label={p.label} labelHidden={p.labelHidden} format={format} />
      )}
      <Hint text={control === 'stepper' && p.format ? p.format(p.value) : p.hint} />
    </View>
  );
};
