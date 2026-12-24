import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '../stores/auth.js'
import LoginView from '../views/LoginView.vue'
import AdminLayout from '../layouts/AdminLayout.vue'

const routes = [
  {
    path: '/login',
    name: 'login',
    component: LoginView,
    meta: {
      title: 'Login - Admin'
    }
  },
  {
    path: '/change-password',
    name: 'change-password',
    component: () => import('../views/ChangePasswordView.vue'),
    meta: {
      requiresAuth: true,
      title: 'Alterar Senha'
    }
  },
  {
    path: '/',
    component: AdminLayout,
    meta: {
      requiresAuth: true
    },
    children: [
      { path: '/blog/:id?', name: 'blog', component: () => import('../views/BlogView.vue'), meta: { title: 'Blog', roles: ['super admin', 'admin'] } },
      { path: '/lia', name: 'lia-usage', component: () => import('../views/LiaUsageView.vue'), meta: { title: 'Lia: uso e tokens', roles: ['super admin', 'admin'] } },
      { path: '/lia/access', name: 'lia-access', component: () => import('../views/LiaAccessView.vue'), meta: { title: 'Lia: liberação', roles: ['super admin', 'admin'] } },
      { path: '/lia/quality', name: 'lia-quality', component: () => import('../views/LiaQualityView.vue'), meta: { title: 'Lia: erros e qualidade', roles: ['super admin', 'admin'] } },
      { path: '/lia/feedback', name: 'lia-feedback', component: () => import('../views/LiaFeedbackView.vue'), meta: { title: 'Qualidade da Lia', roles: ['super admin', 'admin'] } },
      { path: '/storage', name: 'storage', component: () => import('../views/StorageView.vue'), meta: { title: 'Armazenamento', roles: ['super admin', 'admin'] } },
      {
        path: '',
        name: 'dashboard',
        component: () => import('../views/DashboardView.vue'),
        meta: {
          title: 'Dashboard'
        }
      },
      {
        path: '/invitations',
        name: 'invitations-list',
        component: () => import('../views/InvitationsView.vue'),
        meta: {
          title: 'Convites'
        }
      },
      {
        path: '/team',
        name: 'admin-team',
        component: () => import('../views/AdminManagementView.vue'),
        meta: {
          title: 'Equipe Admin'
        }
      },
      {
        path: '/users',
        name: 'users-list',
        component: () => import('../views/UsersListView.vue'),
        meta: {
          title: 'Usuários'
        }
      },
      {
        path: '/clinics',
        name: 'clinics-list',
        component: () => import('../views/ClinicsListView.vue'),
        meta: {
          title: 'Clínicas'
        }
      },
      {
        path: '/clinics/:id',
        name: 'clinic-detail',
        component: () => import('../views/ClinicDetailView.vue'),
        meta: {
          title: 'Detalhes da Clínica'
        }
      },
      {
        path: '/operation/leads',
        name: 'leads',
        component: () => import('../views/LeadsView.vue'),
        meta: { title: 'Leads' }
      },
      {
        path: '/operation/conversations',
        name: 'operation-conversations',
        component: () => import('../views/ConversationsView.vue'),
        meta: { title: 'Atendimentos' }
      },
      {
        path: '/operation/protocols',
        name: 'operation-protocols',
        component: () => import('../views/ProtocolsView.vue'),
        meta: { title: 'Protocolos' }
      },
      {
        path: '/campaigns',
        name: 'signup-campaigns',
        component: () => import('../views/SignupCampaignsView.vue'),
        meta: { title: 'Campanhas de cadastro' }
      },
      {
        path: '/campaigns/:id',
        name: 'signup-campaign-detail',
        component: () => import('../views/SignupCampaignDetailView.vue'),
        meta: { title: 'Detalhes da campanha' }
      },
      {
        path: '/subscriptions',
        name: 'subscriptions-list',
        component: () => import('../views/SubscriptionsView.vue'),
        meta: {
          title: 'Assinaturas'
        }
      },
      {
        path: '/billing',
        name: 'billing-center',
        component: () => import('../views/BillingCenterView.vue'),
        meta: { title: 'Saúde do faturamento', roles: ['super admin', 'admin'] }
      },
      {
        path: '/finance',
        name: 'finance',
        component: () => import('../views/FinanceView.vue'),
        meta: { title: 'Central Financeira', roles: ['super admin'] }
      },
      {
        path: '/whatsapp',
        name: 'whatsapp-connection',
        component: () => import('../views/WhatsappView.vue'),
        meta: {
          title: 'WhatsApp da plataforma'
        }
      },
      {
        path: '/whatsapp-clinicas',
        name: 'whatsapp-clinics',
        component: () => import('../views/WhatsappClinicsView.vue'),
        meta: { title: 'WhatsApp das clínicas' }
      },
      {
        path: '/broadcasts',
        name: 'broadcasts',
        component: () => import('../views/BroadcastsView.vue'),
        meta: { title: 'Disparos' }
      },
      {
        path: '/broadcasts/:id',
        name: 'broadcast-detail',
        component: () => import('../views/BroadcastDetailView.vue'),
        meta: { title: 'Acompanhar disparo' }
      },
      {
        path: '/plans',
        name: 'plans-manager',
        component: () => import('../views/PlansManagerView.vue'),
        meta: {
          title: 'Gerenciar Planos'
        }
      },
      {
        path: '/surveys',
        name: 'surveys-list',
        component: () => import('../views/SurveysView.vue'),
        meta: {
          title: 'Avaliações'
        }
      },
      {
        path: '/notifications',
        name: 'admin-notifications',
        component: () => import('../views/AdminNotificationsView.vue'),
        meta: {
          title: 'Disparar Notificações'
        }
      },
      {
        path: '/emails',
        name: 'emails-management',
        component: () => import('../views/EmailsView.vue'),
        meta: { title: 'E-mails', roles: ['super admin', 'admin'] }
      },
      {
        path: '/comunicados',
        name: 'email-broadcasts',
        component: () => import('../views/EmailBroadcastsView.vue'),
        meta: { title: 'Comunicados por e-mail', roles: ['super admin', 'admin'] }
      },
      {
        path: '/audit/system',
        name: 'system-audit',
        component: () => import('../views/SystemAuditView.vue'),
        meta: { title: 'Auditoria do Sistema', roles: ['super admin', 'admin'] }
      },
      {
        path: '/audit/financial',
        name: 'financial-audit',
        component: () => import('../views/FinancialAuditView.vue'),
        meta: { title: 'Auditoria Financeira', roles: ['super admin'] }
      }
    ]
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

/**
 * 🛡️ Guarda de Navegação (Navigation Guard)
 */
router.beforeEach((to, from, next) => {
  const authStore = useAuthStore()

  const requiresAuth = to.meta.requiresAuth
  const isAuthenticated = authStore.isAuthenticated
  const mustChange = authStore.mustChangePassword
  const allowedRoles = to.meta.roles

  // 1. Se não estiver autenticado e a rota requer auth -> Login
  if (requiresAuth && !isAuthenticated) {
    return next({ name: 'login' })
  }

  // 2. Se estiver autenticado e for para o Login -> Dashboard
  if (!requiresAuth && isAuthenticated && to.name === 'login') {
    return next({ name: 'dashboard' })
  }

  // 3. Se precisar alterar senha e não estiver na rota de alteração -> Change Password
  if (isAuthenticated && mustChange && to.name !== 'change-password') {
    return next({ name: 'change-password' })
  }

  // 4. Se já alterou senha e tentar entrar na rota de alteração -> Dashboard
  if (isAuthenticated && !mustChange && to.name === 'change-password') {
    return next({ name: 'dashboard' })
  }

  if (isAuthenticated && allowedRoles && !allowedRoles.includes(authStore.user?.role)) {
    return next({ name: 'dashboard' })
  }

  next()
})

export default router
