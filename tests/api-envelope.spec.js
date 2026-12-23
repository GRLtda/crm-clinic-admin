import { describe, expect, it } from 'vitest'
import { normalizeError, toAdminV2, unwrapResponse } from '../src/utils/apiResponse'

describe('painel na v2', () => {
  it('monta a base v2 a partir da variável que já está no deploy', () => {
    for (const base of ['https://api.x.com/admin', 'https://api.x.com/admin/', 'https://api.x.com', 'https://api.x.com/v1/admin', 'https://api.x.com/v2/admin']) {
      expect(toAdminV2(base)).toBe('https://api.x.com/v2/admin')
    }
    expect(toAdminV2('/admin')).toBe('/v2/admin')
  })

  it('entrega o data do envelope e não mexe no que não é envelope', () => {
    const meta = { request_id: 'r' }
    expect(unwrapResponse({ data: { success: true, data: { items: [1] }, meta } }).data).toEqual({ items: [1] })
    expect(unwrapResponse({ data: 'binário' }).data).toBe('binário')
    expect(unwrapResponse({ data: { success: true, ip: '1' } }).data).toEqual({ success: true, ip: '1' })
  })

  it('erro: campos viram mapa e os extras voltam para a raiz', () => {
    const error = normalizeError({ response: { data: {
      success: false, code: 'CONFLICT', message: 'Confira o e-mail.',
      error: { code: 'CONFLICT', message: 'Confira o e-mail.', details: { fields: [{ field: 'to', message: 'E-mail inválido.' }], mustChangePassword: true } },
    } } })
    expect(error.response.data).toMatchObject({ message: 'Confira o e-mail.', code: 'CONFLICT', fields: { to: 'E-mail inválido.' }, mustChangePassword: true })
  })
})
