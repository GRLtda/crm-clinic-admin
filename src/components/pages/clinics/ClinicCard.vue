<template>
    <RouterLink :to="'/clinics/' + clinic._id" class="clinic-card">
      <div class="card-header">
        <div class="logo-wrapper">
          <img v-if="clinic.logoUrl && !logoFailed" :src="clinic.logoUrl" :alt="clinic.name" class="logo" @error="logoFailed = true" />
          <Building2 v-else :size="24" class="logo-placeholder" />
        </div>
        <div class="info-header">
          <h3 class="clinic-name">{{ clinic.name }}</h3>
          <div class="tags-row">
            <span class="clinic-plan">{{ clinic.plan }}</span>
            <span 
              v-if="clinic.subscriptionStatus" 
              class="status-tag"
              :class="statusClasses[clinic.subscriptionStatus] || 'status-gray'"
            >
              {{ statusLabels[clinic.subscriptionStatus] || clinic.subscriptionStatus }}
            </span>
            <span v-if="clinic.overdue" class="status-tag status-orange">{{ overdueLabel(clinic.overdue) }}</span>
          </div>
        </div>
      </div>
  
      <div class="card-body">
        <div class="info-item">
          <span class="label">Responsável</span>
          <span class="value">{{ clinic.responsibleName || 'Não definido' }}</span>
        </div>
        <div class="info-item">
          <span class="label">Proprietário(a)</span>
          <span class="value">{{ clinic.owner?.name || 'Não definido' }}</span>
        </div>
        <div class="info-item">
          <span class="label">Localização</span>
          <span class="value">
            {{ clinic.address?.city ? `${clinic.address.city} - ${clinic.address.state}` : 'Não informada' }}
          </span>
        </div>
        <div class="info-item">
          <span class="label">CNPJ</span>
          <span class="value">{{ clinic.cnpj || 'Não cadastrado' }}</span>
        </div>
      </div>
  
      <div class="card-footer">
        <span class="date-label">
          <CalendarDays :size="14" />
          Criado em: {{ formatDate(clinic.createdAt) }}
        </span>
      </div>
    </RouterLink>
  </template>
  
  <script setup>
  import { RouterLink } from 'vue-router'
  import { ref, watch } from 'vue'
  import { Building2, CalendarDays } from 'lucide-vue-next'
  import { overdueLabel } from '../../../utils/overdue.js'
  
  const props = defineProps({
    clinic: {
      type: Object,
      required: true
    }
  })
  const logoFailed = ref(false)
  watch(() => props.clinic.logoUrl, () => { logoFailed.value = false })
  
  const formatDate = (dateString) => {
    const options = { day: '2-digit', month: '2-digit', year: 'numeric' }
    return new Date(dateString).toLocaleDateString('pt-BR', options)
  }

  const statusLabels = {
    active: 'Ativo',
    past_due: 'Atrasado',
    canceled: 'Cancelado',
    incomplete: 'Incompleto',
    incomplete_expired: 'Expirado',
    trialing: 'Em Teste',
    unpaid: 'Não Pago',
    lifetime: 'Vitalício'
  }

  const statusClasses = {
    active: 'status-green',
    past_due: 'status-orange',
    canceled: 'status-red',
    incomplete: 'status-gray',
    incomplete_expired: 'status-gray',
    trialing: 'status-blue',
    unpaid: 'status-red',
    lifetime: 'status-purple'
  }
  </script>
  
  <style scoped>
  .clinic-card {
    display: flex;
    flex-direction: column;
    background-color: #fff;
    border: 1px solid var(--borda-superficie);
    border-radius: 0.75rem;
    box-shadow: var(--shadow-card);
    transition: box-shadow 0.2s ease;
    overflow: hidden;
    text-decoration: none;
    color: inherit;
  }
  .clinic-card:hover {
    box-shadow: 0 4px 10px rgba(0, 0, 0, 0.08);
    border-color: #d1d5db;
  }
  
  .card-header {
    display: flex;
    align-items: center;
    gap: 1rem;
    padding: 1.5rem;
  }
  
  .logo-wrapper {
    flex-shrink: 0;
    width: 52px;
    height: 52px;
    border-radius: 50%;
    background-color: #f1f5f9;
    display: flex;
    align-items: center;
    justify-content: center;
    border: 1px solid #e5e7eb;
  }
  .logo {
    width: 100%;
    height: 100%;
    object-fit: cover;
    border-radius: 50%;
  }
  .logo-placeholder {
    color: #94a3b8;
  }
  
  .info-header {
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
  }
  .clinic-name {
    font-size: 1.125rem;
    font-weight: 600;
    color: var(--gray-900);
    margin: 0;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .tags-row {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    flex-wrap: wrap;
  }
  .clinic-plan {
    font-size: 0.75rem;
    font-weight: 500;
    color: var(--color-primary, #0284c7);
    background-color: var(--color-primary-light, #e0f2fe);
    padding: 0.125rem 0.5rem;
    border-radius: 99px;
    text-transform: capitalize;
  }
  
  .status-tag {
    font-size: 0.75rem;
    font-weight: 500;
    padding: 0.125rem 0.5rem;
    border-radius: 99px;
    text-transform: capitalize;
  }

  .status-green { color: var(--sucesso-texto); background-color: var(--sucesso-fundo); }
  .status-blue { color: #0047d6; background-color: #dbeafe; }
  .status-orange { color: #9a3412; background-color: #ffedd5; }
  .status-red { color: var(--erro-texto); background-color: #fee2e2; }
  .status-gray { color: var(--gray-700); background-color: #f1f5f9; }
  .status-purple { color: #6b21a8; background-color: var(--roxo-fundo); border: 1px solid #d8b4fe; }
  
  .card-body {
    padding: 0 1.5rem 1.5rem;
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }
  .info-item {
    display: flex;
    flex-direction: column;
  }
  .label {
    font-size: 0.75rem;
    font-weight: 500;
    color: #64748b;
    text-transform: uppercase;
    margin-bottom: 0.25rem;
  }
  .value {
    font-size: 0.875rem;
    font-weight: 500;
    color: var(--gray-700);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  
  .card-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 1rem 1.5rem;
    background-color: #f9fafb;
    border-top: 1px solid #e5e7eb;
  }
  .date-label {
    display: flex;
    align-items: center;
    gap: 0.375rem;
    font-size: 0.75rem;
    color: #64748b;
  }
  </style>
