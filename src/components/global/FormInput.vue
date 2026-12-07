<script setup>
import { formatPhone } from '../../directives/phone-mask.js'
import { formatCPF } from '../../directives/cpf-mask.js'
import { formatCNPJ } from '../../directives/cnpj-mask.js'
import { Check, CircleAlert } from 'lucide-vue-next'
import { ref, useId, computed } from 'vue'

const props = defineProps({
  modelValue: [String, Boolean, Number],
  label: String,
  name: String,
  type: { type: String, default: 'text' },
  placeholder: String,
  autocomplete: String,
  phoneMask: { type: Boolean, default: false },
  cpfMask: { type: Boolean, default: false },
  cnpjMask: { type: Boolean, default: false },
  required: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  // Mensagem de erro do campo (validação local ou da API). Vazio = sem erro.
  error: { type: String, default: '' },
  hint: { type: String, default: '' },
  min: { type: [String, Number], default: undefined },
  max: { type: [String, Number], default: undefined },
  id: String,
  maxlength: Number,
})
const emit = defineEmits(['update:modelValue'])

const inputRef = ref(null)
const generatedId = useId()
const inputId = computed(() => props.id || props.name || generatedId)

// Expose the input element to parent components
defineExpose({ inputRef })

function handleInput(event) {
  if (props.type === 'checkbox') {
    emit('update:modelValue', event.target.checked)
    return
  }

  let value = event.target.value
  if (props.phoneMask) {
    value = formatPhone(value)
    if (event.target.value !== value) {
       event.target.value = value
    }
  } else if (props.cpfMask) {
     value = formatCPF(value)
     if (event.target.value !== value) {
       event.target.value = value
    }
  } else if (props.cnpjMask) {
     value = formatCNPJ(value)
     if (event.target.value !== value) {
       event.target.value = value
    }
  }
  emit('update:modelValue', value)
}

function handleBlur(event) {
  if (props.type !== 'checkbox') {
    emit('update:modelValue', event.target.value)
  }
}
</script>

<template>
  <div class="form-group" :class="{ 'checkbox-group': type === 'checkbox' }">
    <label v-if="label && type !== 'checkbox'" class="form-label" :for="inputId">
      {{ label }}
      <span v-if="required" class="required-asterisk">*</span>
    </label>

    <div v-if="type === 'checkbox'" class="checkbox-wrapper">
       <label class="custom-checkbox-label">
         <input
          type="checkbox"
          :name="name"
          :checked="modelValue"
          @change="handleInput"
          class="hidden-native-checkbox"
          :disabled="disabled"
          :id="name || label"
        />
        <div class="custom-checkbox-box">
          <Check :size="14" stroke-width="3" v-if="modelValue" class="check-icon" />
        </div>
        <span v-if="label" class="checkbox-text">
          {{ label }}
          <span v-if="required" class="required-asterisk">*</span>
        </span>
      </label>
    </div>

    <input
      v-else
      ref="inputRef"
      :id="inputId"
      :maxlength="maxlength"
      :type="type"
      :name="name"
      :placeholder="placeholder"
      :value="modelValue"
      :autocomplete="autocomplete"
      @input="handleInput"
      @blur="handleBlur"
      v-phone-mask="phoneMask"
      v-cpf-mask="cpfMask"
      v-cnpj-mask="cnpjMask"
      class="form-input"
      :class="{ 'has-error': error }"
      :disabled="disabled"
      :min="min"
      :max="max"
      :aria-invalid="error ? 'true' : undefined"
      :aria-describedby="error ? `${inputId}-error` : undefined"
    />
    <p v-if="error && type !== 'checkbox'" :id="`${inputId}-error`" class="field-error" role="alert"><CircleAlert :size="14" aria-hidden="true" />{{ error }}</p>
    <p v-else-if="hint && type !== 'checkbox'" class="field-hint">{{ hint }}</p>
  </div>
</template>

<style scoped>
.form-group { text-align: left; margin-bottom: 1rem; display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.form-label { display: block; font-weight: 600; font-size: 0.8125rem; color: var(--slate-700); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; width: 100%; }
.form-input {
  width: 100%; min-height: 42px; padding: 0 0.75rem; border-radius: var(--radius-md); border: 1px solid var(--borda-controle);
  background: var(--branco); color: var(--slate-900); font: inherit; font-size: 0.875rem; transition: border-color .15s, box-shadow .15s;
}
.form-input:hover:not(:disabled) { border-color: var(--borda-hover); }
.form-input:focus { outline: none; border-color: var(--azul-principal); box-shadow: var(--shadow-foco); }
.form-input:disabled { background: var(--cinza-claro); color: var(--cinza-texto); cursor: not-allowed; }
.form-input::placeholder { color: var(--slate-400); }
.required-asterisk { color: var(--erro-texto); margin-left: 0.2rem; }
.form-input.has-error { border-color: var(--borda-erro); box-shadow: var(--shadow-erro); }
.field-error, .field-hint { font-size: 0.75rem; margin: 0; }
.field-error { display: flex; align-items: center; gap: 6px; color: var(--erro-texto); font-weight: 500; }
.field-hint { color: var(--slate-500); }

/* --- Styled Custom Checkbox --- */
.checkbox-group {
  margin-bottom: 1rem;
}

.checkbox-wrapper {
  display: flex;
  align-items: center;
}

.custom-checkbox-label {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  cursor: pointer;
  user-select: none;
}

/* Oculta o checkbox nativo mas mantém acessibilidade */
.hidden-native-checkbox {
  position: absolute;
  opacity: 0;
  width: 0;
  height: 0;
  margin: 0;
}

.custom-checkbox-box {
  width: 1.25rem;
  height: 1.25rem;
  border: 1.5px solid var(--borda-hover);
  border-radius: 6px;
  background-color: var(--branco);
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
  color: white; /* Cor do ícone */
  flex-shrink: 0;
}

/* Estado Checked */
.hidden-native-checkbox:checked + .custom-checkbox-box {
  background-color: var(--azul-principal);
  border-color: var(--azul-principal);
  box-shadow: 0 4px 6px -1px rgba(59, 130, 246, 0.3); /* Sombra suave */
}

/* Estado Disabled */
.hidden-native-checkbox:disabled + .custom-checkbox-box {
  background-color: #f1f5f9;
  border-color: #d1d5db;
  cursor: not-allowed;
}

/* Hover Effect */
.custom-checkbox-label:hover .custom-checkbox-box {
  border-color: var(--azul-principal);
}

.hidden-native-checkbox:checked + .custom-checkbox-box:hover {
  background-color: var(--azul-escuro); /* Leve escurecimento ao hover no checked */
  border-color: var(--azul-escuro);
}

/* Icon Animation */
.check-icon {
  animation: scale-in 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275);
}

@keyframes scale-in {
  from { transform: scale(0); opacity: 0; }
  to { transform: scale(1); opacity: 1; }
}

.checkbox-text {
  font-size: 0.875rem;
  color: #374151; /* --cinza-texto levemente mais escuro para contraste */
  font-weight: 500;
  transition: color 0.2s;
}

.custom-checkbox-label:hover .checkbox-text {
  color: #111827; /* Preto ao hover */
}
</style>
