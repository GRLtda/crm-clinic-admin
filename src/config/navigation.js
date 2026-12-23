import {
  LayoutDashboard, Building2, CreditCard, Landmark, LayoutGrid, Megaphone, HardDrive, BookOpen,
  Users, UserPlus, UserCog, Bell, MessageSquare, Star, Sparkles, ShieldAlert, MessageSquareHeart,
  ScrollText, BadgeDollarSign, House, Menu, Activity, Send, Mail,
  Contact, MessagesSquare, ClipboardList,
} from 'lucide-vue-next'

/**
 * Menu do painel: uma fonte só para a sidebar (desktop), a barra inferior e o menu "Mais" (mobile).
 * Cada link pode restringir papéis com `roles`; seções sem link visível somem.
 * Ver docs/SIDEBAR.md e docs/STYLE_GUIDE.md.
 */
const ADMIN = ['super admin', 'admin']
const SUPER = ['super admin']

export const NAV_SECTIONS = [
  { title: null, links: [{ icon: LayoutDashboard, text: 'Dashboard', to: '/' }] },
  {
    title: 'Operação',
    links: [
      { icon: Contact, text: 'Leads', to: '/operation/leads' },
      { icon: MessagesSquare, text: 'Atendimentos', to: '/operation/conversations' },
      { icon: ClipboardList, text: 'Protocolos', to: '/operation/protocols' },
    ],
  },
  {
    title: 'Gestão',
    links: [
      { icon: Building2, text: 'Clínicas', to: '/clinics' },
      { icon: CreditCard, text: 'Assinaturas', to: '/subscriptions' },
      { icon: Landmark, text: 'Central Financeira', to: '/finance', roles: SUPER },
      { icon: Activity, text: 'Saúde do faturamento', to: '/billing', roles: ADMIN },
      { icon: LayoutGrid, text: 'Planos', to: '/plans', roles: ADMIN },
      { icon: Megaphone, text: 'Campanhas', to: '/campaigns' },
      { icon: HardDrive, text: 'Armazenamento', to: '/storage', roles: ADMIN },
      { icon: BookOpen, text: 'Blog', to: '/blog', roles: ADMIN },
    ],
  },
  {
    title: 'Pessoas',
    links: [
      { icon: Users, text: 'Usuários', to: '/users' },
      { icon: UserPlus, text: 'Convites', to: '/invitations' },
      { icon: UserCog, text: 'Equipe admin', to: '/team', roles: SUPER },
    ],
  },
  {
    title: 'Comunicação',
    links: [
      { icon: Mail, text: 'E-mails', to: '/emails', roles: ADMIN },
      { icon: Megaphone, text: 'Comunicados', to: '/comunicados', roles: ADMIN },
      { icon: Bell, text: 'Notificações', to: '/notifications' },
      { icon: MessageSquare, text: 'WhatsApp', to: '/whatsapp' },
      { icon: Send, text: 'Disparos', to: '/broadcasts' },
      { icon: Star, text: 'Avaliações', to: '/surveys' },
    ],
  },
  {
    title: 'Lia',
    links: [
      { icon: Sparkles, text: 'Uso e tokens', to: '/lia', exact: true, roles: ADMIN },
      { icon: ShieldAlert, text: 'Erros e qualidade', to: '/lia/quality', roles: ADMIN },
      { icon: MessageSquareHeart, text: 'Feedbacks', to: '/lia/feedback', roles: ADMIN },
    ],
  },
  {
    title: 'Auditoria',
    links: [
      { icon: ScrollText, text: 'Sistema', to: '/audit/system', roles: ADMIN },
      { icon: BadgeDollarSign, text: 'Financeira', to: '/audit/financial', roles: SUPER },
    ],
  },
]

const allowed = (link, role) => !link.roles || link.roles.includes(role)

export function navSectionsFor(role) {
  return NAV_SECTIONS
    .map((section) => ({ ...section, links: section.links.filter((link) => allowed(link, role)) }))
    .filter((section) => section.links.length)
}

/** Abas da barra inferior no celular: 4 destinos + "Mais". */
export function bottomTabsFor(role) {
  const isAdmin = ADMIN.includes(role)
  const isSuper = SUPER.includes(role)
  return [
    { icon: House, text: 'Início', to: '/', exact: true },
    { icon: Building2, text: 'Clínicas', to: '/clinics' },
    isSuper ? { icon: Landmark, text: 'Financeiro', to: '/finance' } : { icon: CreditCard, text: 'Assinaturas', to: '/subscriptions' },
    isAdmin ? { icon: Sparkles, text: 'Lia', to: '/lia' } : { icon: Users, text: 'Usuários', to: '/users' },
    { icon: Menu, text: 'Mais', more: true },
  ]
}

/** Link ativo: exato para "/" e "/lia"; por prefixo para o resto (ex.: /clinics/123). */
export function isLinkActive(link, path) {
  if (!link.to) return false
  if (link.to === '/' || link.exact) return path === link.to
  return path === link.to || path.startsWith(`${link.to}/`)
}

/** Nome da seção do link ativo, para o breadcrumb da topbar. */
export function sectionOf(path, role) {
  for (const section of navSectionsFor(role)) {
    if (section.links.some((link) => isLinkActive(link, path))) return section.title
  }
  return null
}
