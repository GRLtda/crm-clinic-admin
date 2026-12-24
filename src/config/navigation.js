import {
  LayoutDashboard, Building2, CreditCard, Landmark, LayoutGrid, Megaphone, HardDrive, BookOpen,
  Users, UserPlus, UserCog, Bell, MessageSquare, Star, Sparkles, ShieldAlert, MessageSquareHeart,
  ScrollText, BadgeDollarSign, House, Menu, Activity, Send, Mail, Smartphone, Rocket, ShieldCheck,
  Contact, MessagesSquare, ClipboardList, Power,
} from 'lucide-vue-next'

/**
 * Menu do painel: uma fonte só para a sidebar (desktop), a barra inferior e o menu "Mais" (mobile).
 * Estrutura igual à do crm-clinica: seções com título, itens simples e categorias expansíveis
 * (`key` + `children`). Ver docs/SIDEBAR.md e docs/STYLE_GUIDE.md.
 *
 * Regra de organização: o que é DADO DE CLÍNICA (clínicas, usuários, assinaturas, armazenamento,
 * WhatsApp de cada clínica) fica na seção "Clínicas"; o que é operação da PLATAFORMA (financeiro,
 * comunicação do admin, Lia, equipe) fica nas outras. Não misture as duas.
 *
 * Cada link pode restringir papéis com `roles`; categoria sem filho visível some, e seção sem item some.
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
    title: 'Clínicas',
    // Itens soltos: a própria seção já se chama "Clínicas", uma categoria com o mesmo nome seria repetição.
    links: [
      { icon: Building2, text: 'Todas as clínicas', to: '/clinics' },
      { icon: Users, text: 'Usuários', to: '/users' },
      { icon: CreditCard, text: 'Assinaturas', to: '/subscriptions' },
      { icon: HardDrive, text: 'Armazenamento', to: '/storage', roles: ADMIN },
      { icon: Smartphone, text: 'WhatsApp das clínicas', to: '/whatsapp-clinicas' },
    ],
  },
  {
    title: 'Plataforma',
    links: [
      {
        key: 'finance', icon: Landmark, text: 'Financeiro',
        children: [
          { icon: Landmark, text: 'Central Financeira', to: '/finance', roles: SUPER },
          { icon: Activity, text: 'Saúde do faturamento', to: '/billing', roles: ADMIN },
          { icon: LayoutGrid, text: 'Planos', to: '/plans', roles: ADMIN },
        ],
      },
      {
        key: 'communication', icon: MessageSquare, text: 'Comunicação',
        children: [
          { icon: Mail, text: 'E-mails', to: '/emails', roles: ADMIN },
          { icon: Megaphone, text: 'Comunicados', to: '/comunicados', roles: ADMIN },
          { icon: Bell, text: 'Notificações', to: '/notifications' },
          { icon: MessageSquare, text: 'WhatsApp da plataforma', to: '/whatsapp' },
          { icon: Send, text: 'Disparos', to: '/broadcasts' },
        ],
      },
      {
        key: 'growth', icon: Rocket, text: 'Crescimento',
        children: [
          { icon: Megaphone, text: 'Campanhas', to: '/campaigns' },
          { icon: UserPlus, text: 'Convites', to: '/invitations' },
          { icon: Star, text: 'Avaliações', to: '/surveys' },
          { icon: BookOpen, text: 'Blog', to: '/blog', roles: ADMIN },
        ],
      },
      {
        key: 'lia', icon: Sparkles, text: 'Lia',
        children: [
          { icon: Sparkles, text: 'Uso e tokens', to: '/lia', exact: true, roles: ADMIN },
          { icon: Power, text: 'Liberação', to: '/lia/access', roles: ADMIN },
          { icon: ShieldAlert, text: 'Erros e qualidade', to: '/lia/quality', roles: ADMIN },
          { icon: MessageSquareHeart, text: 'Feedbacks', to: '/lia/feedback', roles: ADMIN },
        ],
      },
    ],
  },
  {
    title: 'Equipe e auditoria',
    links: [
      { icon: UserCog, text: 'Equipe admin', to: '/team', roles: SUPER },
      {
        key: 'audit', icon: ShieldCheck, text: 'Auditoria',
        children: [
          { icon: ScrollText, text: 'Sistema', to: '/audit/system', roles: ADMIN },
          { icon: BadgeDollarSign, text: 'Financeira', to: '/audit/financial', roles: SUPER },
        ],
      },
    ],
  },
]

const allowed = (link, role) => !link.roles || link.roles.includes(role)

/** Seções do perfil: filtra por papel, remove categorias sem filho visível e seções vazias. */
export function navSectionsFor(role) {
  return NAV_SECTIONS
    .map((section) => ({
      ...section,
      links: section.links
        .filter((link) => allowed(link, role))
        .map((link) => (link.children ? { ...link, children: link.children.filter((child) => allowed(child, role)) } : link))
        .filter((link) => !link.children || link.children.length),
    }))
    .filter((section) => section.links.length)
}

/** Menu "Mais" do celular: itens soltos da seção e cada categoria como um grupo com título próprio. */
export function mobileGroupsFor(role) {
  const groups = []
  for (const section of navSectionsFor(role)) {
    const loose = section.links.filter((link) => !link.children)
    if (loose.length) groups.push({ title: section.title, links: loose })
    for (const link of section.links.filter((item) => item.children)) groups.push({ title: link.text, links: link.children })
  }
  return groups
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

/** Categoria (pai) com algum filho ativo na rota atual. */
export function isGroupActive(link, path) {
  return Boolean(link.children?.some((child) => isLinkActive(child, path)))
}

/** Nome da categoria (ou da seção) do link ativo, para o breadcrumb da topbar. */
export function sectionOf(path, role) {
  for (const section of navSectionsFor(role)) {
    for (const link of section.links) {
      if (link.children ? isGroupActive(link, path) : isLinkActive(link, path)) return link.children ? link.text : section.title
    }
  }
  return null
}
