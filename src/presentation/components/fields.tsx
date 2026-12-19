import type { ComponentChildren } from 'preact';
import { useId, useState } from 'preact/hooks';
import { formatNumber } from '../format';
import { t } from '../i18n/ptBR';
import { Icon } from './Icon';

interface NumberInputProps {
  readonly label: string;
  readonly value: number;
  readonly min?: number;
  readonly max?: number;
  readonly isInteger?: boolean;
  readonly onChange: (value: number) => void;
}

function parseNumber(text: string): number | null {
  const value = Number(text.replace(',', '.'));
  return text.trim() === '' || Number.isNaN(value) ? null : value;
}

/** Keeps the raw text while typing so a trailing comma or an empty field is not rewritten under the user's finger. */
export function NumberInput({ label, value, min = 0, max = 999, isInteger = false, onChange }: NumberInputProps) {
  const [draft, setDraft] = useState<string | null>(null);

  const handleInput = (text: string) => {
    setDraft(text);
    const parsed = parseNumber(text);
    if (parsed === null) return;
    const bounded = Math.min(max, Math.max(min, parsed));
    onChange(isInteger ? Math.round(bounded) : bounded);
  };

  return (
    <input
      class="number"
      type="text"
      inputMode={min < 0 ? 'text' : isInteger ? 'numeric' : 'decimal'}
      aria-label={label}
      value={draft ?? formatNumber(value)}
      onFocus={(event) => event.currentTarget.select()}
      onInput={(event) => handleInput(event.currentTarget.value)}
      onBlur={() => setDraft(null)}
    />
  );
}

export function NumberField(props: NumberInputProps) {
  return (
    <div class="field">
      <span class="field-label">{props.label}</span>
      <NumberInput {...props} />
    </div>
  );
}

interface DurationFieldProps {
  readonly label: string;
  readonly seconds: number;
  readonly onChange: (seconds: number) => void;
}

const MAX_MINUTES = 600;

export function DurationField({ label, seconds, onChange }: DurationFieldProps) {
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return (
    <div class="field">
      <span class="field-label">{label}</span>
      <div class="duration">
        <NumberInput label={t.workouts.minutesOf(label)} value={minutes} max={MAX_MINUTES} isInteger
          onChange={(value) => onChange(value * 60 + remainder)} />
        <span>{t.common.minutes}</span>
        <NumberInput label={t.workouts.secondsOf(label)} value={remainder} max={59} isInteger
          onChange={(value) => onChange(minutes * 60 + value)} />
        <span>{t.common.seconds}</span>
      </div>
    </div>
  );
}

interface StepperProps {
  readonly label: string;
  readonly value: string;
  readonly onStep: (direction: 1 | -1) => void;
}

export function Stepper({ label, value, onStep }: StepperProps) {
  return (
    <div class="stepper">
      <button type="button" class="round" aria-label={t.common.decrease(label)} onClick={() => onStep(-1)}><Icon name="minus" /></button>
      <output aria-label={label}><span key={value}>{value}</span></output>
      <button type="button" class="round" aria-label={t.common.increase(label)} onClick={() => onStep(1)}><Icon name="plus" /></button>
    </div>
  );
}

interface TextFieldProps {
  readonly label: string;
  readonly value: string;
  readonly placeholder?: string;
  readonly type?: 'text' | 'date' | 'search';
  readonly onChange: (value: string) => void;
}

export function TextField({ label, value, placeholder, type = 'text', onChange }: TextFieldProps) {
  // Preact types inputs as a union per literal type, which rejects a dynamic one.
  const inputType = { type } as { type: 'text' };
  return (
    <label class="field">
      <span class="field-label">{label}</span>
      <input {...inputType} value={value} placeholder={placeholder} autoComplete="off"
        onInput={(event) => onChange(event.currentTarget.value)} />
    </label>
  );
}

interface ToggleProps {
  readonly label: string;
  readonly hint?: string;
  readonly isOn: boolean;
  readonly onChange: (isOn: boolean) => void;
}

export function Toggle({ label, hint, isOn, onChange }: ToggleProps) {
  const id = useId();
  return (
    <div class="toggle">
      <label for={id}>{label}{hint && <small>{hint}</small>}</label>
      <input id={id} type="checkbox" role="switch" checked={isOn} onChange={(event) => onChange(event.currentTarget.checked)} />
    </div>
  );
}

interface ChoiceProps<T extends string> {
  readonly label: string;
  readonly options: readonly { readonly value: T; readonly label: string }[];
  readonly value: T;
  readonly onChange: (value: T) => void;
}

export function Choice<T extends string>({ label, options, value, onChange }: ChoiceProps<T>) {
  return (
    <div class="choice" role="group" aria-label={label}>
      {options.map((option) => (
        <button key={option.value} type="button" aria-pressed={option.value === value} onClick={() => onChange(option.value)}>
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function Section({ title, children }: { readonly title: string; readonly children: ComponentChildren }) {
  return (
    <section class="section">
      <h2>{title}</h2>
      {children}
    </section>
  );
}
