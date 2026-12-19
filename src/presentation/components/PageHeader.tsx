import type { ComponentChildren } from 'preact';
import { t } from '../i18n/ptBR';
import { Icon } from './Icon';

interface PageHeaderProps {
  readonly title: string;
  readonly onBack?: () => void;
  readonly children?: ComponentChildren;
}

export function PageHeader({ title, onBack, children }: PageHeaderProps) {
  return (
    <header class="page-header">
      {onBack && <button type="button" class="round" aria-label={t.common.back} onClick={onBack}><Icon name="back" /></button>}
      <h1>{title}</h1>
      {children}
    </header>
  );
}
