import { FOCUS_RING } from '@/design-kit/ui';

/** Native input / select / textarea look: 44px high, 16px text so iOS does not zoom. */
export const FIELD = `block min-h-11 w-full rounded-control border border-border bg-bg px-3 text-base text-text disabled:opacity-60 ${FOCUS_RING}`;
export const LABEL = 'mb-1 block text-sm font-medium text-text';
