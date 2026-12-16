
import { describe, expect, it } from 'vitest'
import { navSectionsFor, mobileGroupsFor, sectionOf } from '../src/config/navigation'
import { buildOperationChart, operationStatus } from '../src/utils/whatszuOperations'

const path = '/whatsapp-operacao'
const links = sections => sections.flatMap(({ links }) => links.flatMap(link => link.children ?? [link]))

describe('Whatszu no admin', () => {
  it('só mostra a operação no menu quando o servidor autorizou a conta de super admin', () => {
    expect(links(navSectionsFor('super admin', false)).some(link => link.to === path)).toBe(false)
    expect(links(navSectionsFor('admin', true)).some(link => link.to === path)).toBe(false)
    expect(links(navSectionsFor('super admin', true)).some(link => link.to === path)).toBe(true)
    expect(links(mobileGroupsFor('super admin', true)).some(link => link.to === path)).toBe(true)
    expect(sectionOf(path, 'super admin', true)).toBe('Comunicação')
  })

  it('exibe reconexão e mantém horas sem eventos no gráfico', () => {
    expect(operationStatus('RECONNECTING')).toEqual({ label: 'Reconectando', variant: 'warning' })
    const result = buildOperationChart(
      [{ hour: '2026-12-16T02:00:00Z', total: 8, delivered: 6 }],
      [{ hour: '2026-12-16T01:00:00Z', errors: 2 }],
      6, Date.parse('2026-12-16T02:10:00Z'),
    )
    expect(result.labels.slice(-2)).toEqual(['22:00', '23:00'])
    expect(result.attempted).toEqual([0, 0, 0, 0, 0, 8])
    expect(result.delivered.at(-1)).toBe(6)
    expect(result.errors.slice(-2)).toEqual([2, 0])
  })
})
