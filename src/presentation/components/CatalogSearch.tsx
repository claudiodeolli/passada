import { useState } from 'preact/hooks';
import type { TreadmillModel } from '../../domain/treadmill';
import { useApp } from '../appContext';
import { formatNumber } from '../format';
import { t } from '../i18n/ptBR';
import { TextField } from './fields';

const normalize = (text: string) => text.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');

function matches({ brand, model }: TreadmillModel, query: string): boolean {
  const name = normalize(`${brand} ${model}`);
  return normalize(query).split(/\s+/).every((word) => name.includes(word));
}

function describeLimits({ speedKmh, inclinePercent, supportsFtms }: TreadmillModel): string {
  return [
    t.treadmill.limits(formatNumber(speedKmh.min), formatNumber(speedKmh.max)),
    inclinePercent && t.treadmill.inclineLimits(inclinePercent.min, inclinePercent.max),
    supportsFtms && t.treadmill.ftms,
  ].filter(Boolean).join(', ');
}

export function CatalogSearch({ onSelect }: { readonly onSelect: (model: TreadmillModel) => void }) {
  const { catalog } = useApp();
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<TreadmillModel | null>(null);
  const results = catalog.filter((model) => matches(model, query.trim()));
  const select = (model: TreadmillModel) => {
    setSelected(model);
    onSelect(model);
  };

  return (
    <div class="catalog">
      <TextField type="search" label={t.treadmill.catalog} placeholder={t.treadmill.catalogPlaceholder} value={query} onChange={setQuery} />
      {results.length === 0 && <p class="hint">{t.treadmill.catalogEmpty}</p>}
      <ul>
        {results.map((model) => (
          <li key={`${model.brand} ${model.model}`}>
            <button type="button" aria-pressed={model === selected} onClick={() => select(model)}>
              {model.brand} {model.model}<small>{describeLimits(model)}</small>
            </button>
          </li>
        ))}
      </ul>
      <p class="hint">
        {t.treadmill.catalogHint}
        {selected && <> <a href={selected.sourceUrl} target="_blank" rel="noreferrer">{t.treadmill.source}</a></>}
      </p>
    </div>
  );
}
