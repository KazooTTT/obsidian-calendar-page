import type { Moment } from 'moment';
import { PERIODICITY_LABELS } from '../constants';
import type { DetailEntry, IndexedNotes, Periodicity } from '../types';
import { formatDetailRange, getDateUid } from '../utils/dates';

const DETAIL_ORDER: Periodicity[] = [
	'daily',
	'weekly',
	'monthly',
	'quarterly',
	'yearly',
];

function formatMonthPeriodLabel(
	date: Moment,
	kind: 'monthly' | 'quarterly' | 'yearly',
): string {
	switch (kind) {
		case 'monthly':
			return date.format('YYYY年M月');
		case 'quarterly':
			return `${date.format('YYYY')}年第${date.quarter()}季度`;
		case 'yearly':
			return date.format('YYYY年');
	}
}

export interface DetailPanelActions {
	onOpen: (path: string) => void;
	onCreate: (kind: Periodicity, date: Moment) => void;
	onDelete: (path: string) => void;
	onBindPreview: (
		target: HTMLElement,
		path: string,
		label: string,
	) => void;
}

export function buildDetailEntries(
	date: Moment,
	notes: IndexedNotes,
): DetailEntry[] {
	return DETAIL_ORDER.map((kind) => {
		const uid = getDateUid(date, kind);
		const file = notes[kind][uid] ?? null;
		return {
			kind,
			label: PERIODICITY_LABELS[kind],
			title: file?.basename ?? null,
			dateRange: formatDetailRange(date, kind),
			exists: !!file,
			path: file?.path ?? null,
		};
	});
}

export function buildMonthPeriodEntries(
	month: Moment,
	notes: IndexedNotes,
): DetailEntry[] {
	const currentMonth = month.clone().startOf('month');
	const periods: Array<{
		kind: 'monthly' | 'quarterly' | 'yearly';
		date: Moment;
	}> = [
		{ kind: 'monthly', date: currentMonth.clone().endOf('month') },
		{
			kind: 'quarterly',
			date: currentMonth.clone().endOf('quarter'),
		},
		{
			kind: 'yearly',
			date: currentMonth.clone().endOf('year'),
		},
	];

	return periods.map(({ kind, date }) => {
		const file = notes[kind][getDateUid(date, kind)] ?? null;
		return {
			kind,
			label: PERIODICITY_LABELS[kind],
			periodLabel: formatMonthPeriodLabel(date, kind),
			title: file?.basename ?? null,
			dateRange: formatDetailRange(date, kind),
			exists: !!file,
			path: file?.path ?? null,
		};
	});
}

export class DetailPanel {
	private container: HTMLElement;
	private listEl: HTMLElement;
	private actions: DetailPanelActions | null = null;
	private currentMonth: Moment | null = null;

	constructor(parent: HTMLElement) {
		this.container = parent.createDiv('periodic-calendar-page__detail');
		this.listEl = this.container.createDiv('periodic-calendar-page__detail-list');
	}

	setActions(actions: DetailPanelActions): void {
		this.actions = actions;
	}

	getContainer(): HTMLElement {
		return this.container;
	}

	renderMonth(month: Moment, notes: IndexedNotes): void {
		this.currentMonth = month.clone().startOf('month');
		this.listEl.empty();

		const entries = buildMonthPeriodEntries(month, notes);
		for (const entry of entries) {
			this.renderEntry(entry);
		}
	}

	private renderEntry(entry: DetailEntry): void {
		const card = this.listEl.createDiv('periodic-calendar-page__detail-card');
		card.addClass(`periodic-calendar-page__detail-card--${entry.kind}`);
		if (entry.exists) {
			card.addClass('is-exists');
			if (entry.path) {
				this.actions?.onBindPreview(card, entry.path, entry.label);
			}
		} else {
			card.addClass('is-missing');
		}

		const header = card.createDiv('periodic-calendar-page__detail-card-header');
		header.createSpan({
			cls: `periodic-calendar-page__year-period-badge periodic-calendar-page__year-period-badge--${entry.kind}`,
			text: entry.label,
		});

		const body = header.createDiv('periodic-calendar-page__detail-card-body');
		if (entry.periodLabel) {
			body.createDiv({
				cls: 'periodic-calendar-page__detail-card-period',
				text: entry.periodLabel,
			});
		}
		body.createDiv({
			cls: 'periodic-calendar-page__detail-card-title',
			text: entry.exists ? entry.title ?? '—' : '未创建',
		});
		if (entry.dateRange) {
			body.createDiv({
				cls: 'periodic-calendar-page__detail-card-range',
				text: `日期范围：${entry.dateRange}`,
			});
		}

		header.createSpan({
			cls: `periodic-calendar-page__year-period-status${entry.exists ? ' is-ok' : ''}`,
			text: entry.exists ? '✓' : '—',
		});

		const actionBar = card.createDiv({ cls: 'periodic-calendar-page__detail-card-actions' });

		if (entry.exists && entry.path) {
			this.createActionButton(actionBar, '打开', () => {
				this.actions?.onOpen(entry.path!);
			});
			this.createActionButton(actionBar, '删除', () => {
				this.actions?.onDelete(entry.path!);
			}, true);
		} else {
			this.createActionButton(actionBar, '创建', () => {
				if (this.currentMonth) {
					this.actions?.onCreate(entry.kind, this.currentMonth);
				}
			});
		}
	}

	private createActionButton(
		parent: HTMLElement,
		label: string,
		onClick: () => void,
		isDanger = false,
	): void {
		const btn = parent.createEl('button', {
			cls: `periodic-calendar-page__detail-action${isDanger ? ' is-danger' : ''}`,
			text: label,
		});
		btn.addEventListener('click', (event) => {
			event.stopPropagation();
			onClick();
		});
	}
}
