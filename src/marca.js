// Marca do sistema (arquivos em public/logos). O administrador da plataforma pode trocar
// o nome, as cores e os logos (painel → Marca); sem isso, valem os padrões abaixo.
export const LOGO_PADRAO = '/logos/daxel-simbolo.svg'
export const NOME_APP = 'Daxel'
// endereço público dos catálogos: <site>/<endereço da loja>
export const linkDoCatalogo = (slug) => `${window.location.origin}/${slug}`

let marca = {}
export const definirMarca = (m) => { marca = m || {} }
export const marcaAtual = () => marca
export const nomeDoSistema = () => String(marca.nome || '').trim() || NOME_APP
const escuroAgora = () => typeof document === 'undefined' || document.documentElement.dataset.theme !== 'light'
// logo próprio da plataforma (no tema escuro usa o dele; sem ele, o do tema claro). Sem logo próprio: ''
export const logoProprio = (escuro = escuroAgora()) => (escuro ? marca.logoEscuro || marca.logo : marca.logo) || ''
export const logoDoSistema = (escuro) => logoProprio(escuro) || LOGO_PADRAO
