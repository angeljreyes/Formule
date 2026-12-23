<script setup lang="ts">
import { nextTick, onBeforeUnmount, shallowRef, useId, useTemplateRef } from 'vue';
import type { QuestionType } from '@/domain';
import { QUESTION_TYPE_LABELS } from '@/forms/questionLabels';
import EditorIcon from './EditorIcon.vue';

/** Botón que despliega los tipos de pregunta. `compact` lo reduce a un icono. */
defineProps<{ label: string; compact?: boolean }>();
const emit = defineEmits<{ select: [type: QuestionType] }>();

const TYPES = Object.entries(QUESTION_TYPE_LABELS) as [QuestionType, string][];

const menuId = useId();
const open = shallowRef(false);
const root = useTemplateRef<HTMLElement>('root');
const trigger = useTemplateRef<HTMLButtonElement>('trigger');
const menu = useTemplateRef<HTMLElement>('menu');

async function show() {
  open.value = true;
  document.addEventListener('pointerdown', onOutsidePointer);
  await nextTick();
  menu.value?.scrollIntoView?.({ block: 'nearest' });
  items()[0]?.focus({ preventScroll: true });
}

function hide({ restoreFocus = false } = {}) {
  open.value = false;
  document.removeEventListener('pointerdown', onOutsidePointer);
  if (restoreFocus) trigger.value?.focus();
}

function select(type: QuestionType) {
  hide();
  emit('select', type);
}

function onOutsidePointer(event: PointerEvent) {
  if (!root.value?.contains(event.target as Node)) hide();
}

function items(): HTMLElement[] {
  return [...(menu.value?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])];
}

function onMenuKeydown(event: KeyboardEvent) {
  const all = items();
  const current = all.indexOf(document.activeElement as HTMLElement);
  const targets: Record<string, number> = {
    ArrowDown: (current + 1) % all.length,
    ArrowUp: (current - 1 + all.length) % all.length,
    Home: 0,
    End: all.length - 1,
  };
  const target = targets[event.key];
  if (target !== undefined) {
    event.preventDefault();
    all[target]?.focus();
  } else if (event.key === 'Escape') {
    event.preventDefault();
    hide({ restoreFocus: true });
  } else if (event.key === 'Tab') {
    hide({ restoreFocus: true });
  }
}

onBeforeUnmount(() => hide());
</script>

<template>
  <div ref="root" class="add-menu" :class="{ 'add-menu--open': open }">
    <button
      ref="trigger"
      type="button"
      class="add-menu-trigger"
      :class="compact ? 'add-menu-trigger--compact' : 'add-menu-trigger--full'"
      :aria-label="compact ? label : undefined"
      :title="compact ? label : undefined"
      aria-haspopup="menu"
      :aria-expanded="open"
      :aria-controls="open ? menuId : undefined"
      @click="open ? hide() : show()"
    >
      <EditorIcon name="plus" />
      <template v-if="!compact">{{ label }}</template>
    </button>

    <div
      v-if="open"
      :id="menuId"
      ref="menu"
      class="add-menu-list"
      role="menu"
      :aria-label="label"
      @keydown="onMenuKeydown"
    >
      <button
        v-for="[type, name] in TYPES"
        :key="type"
        type="button"
        class="add-menu-item"
        role="menuitem"
        tabindex="-1"
        @click="select(type)"
      >
        {{ name }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.add-menu {
  position: relative;
  width: fit-content;
}

.add-menu-trigger {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.55rem;
  border: 1.5px solid var(--surface1);
  background: var(--base);
  color: var(--text);
  cursor: pointer;
  transition:
    background-color 150ms ease,
    border-color 150ms ease,
    color 150ms ease;
}

.add-menu-trigger:hover,
.add-menu--open .add-menu-trigger {
  border-color: var(--mauve);
  color: var(--mauve);
}

.add-menu-trigger--full {
  padding: 0.65rem 1.2rem 0.65rem 1rem;
  border-radius: 999px;
  font-weight: 560;
}

.add-menu-trigger--compact {
  position: relative;
  width: 1.75rem;
  height: 1.75rem;
  padding: 0;
  border-radius: 50%;
}

/* Área táctil más amplia que el círculo visible. */
.add-menu-trigger--compact::after {
  content: '';
  position: absolute;
  inset: -0.6rem;
}

.add-menu-list {
  position: absolute;
  z-index: 10;
  top: calc(100% + 0.4rem);
  left: 0;
  display: grid;
  min-width: 13rem;
  padding: 0.35rem;
  border: 1px solid var(--surface0);
  border-radius: var(--radius);
  background: var(--base);
  box-shadow: 0 0.6rem 1.8rem rgb(0 0 0 / 16%);
  scroll-margin-block: 5rem 1rem;
}

.add-menu-item {
  padding: 0.5rem 0.75rem;
  border: 0;
  border-radius: 7px;
  background: none;
  text-align: start;
  cursor: pointer;
}

.add-menu-item:hover,
.add-menu-item:focus-visible {
  outline: none;
  background: var(--mauve-tint);
}
</style>
