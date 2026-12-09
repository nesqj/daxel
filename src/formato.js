// Formatação para a tela: datas e horas no formato do idioma, e cores.
import { idioma } from './i18n.js'

// data de um momento salvo (timestamp): 13/11/2026 ou 11/13/2026
export const dataTs = (ts) => (ts ? new Date(ts).toLocaleDateString(idioma()) : '-')
export const hora = (ts) => (ts ? new Date(ts).toLocaleTimeString(idioma(), { hour: '2-digit', minute: '2-digit' }) : '')
export const momento = (ts) => (ts ? `${dataTs(ts)} ${hora(ts)}` : '-')
export const numero = (n) => Number(n || 0).toLocaleString(idioma())

// cor de texto legível sobre uma cor de fundo (#rrggbb)
export function corTextoSobre(hex) {
  const n = parseInt(hex.slice(1), 16)
  const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 }
  const L = 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255)
  return L > 0.18 ? '#10131a' : '#ffffff'
}
export const hexValido = (s) => /^#[0-9a-f]{6}$/i.test(s || '')
// dinheiro em reais (R$ 1.234,56)
export const brl = (v) => Number(v || 0).toLocaleString(idioma(), { style: 'currency', currency: 'BRL' })
