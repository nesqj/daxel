// Estatísticas do catálogo para o painel: busca os números já somados e monta o resumo.
import { estatisticasDaLoja } from '../infra/banco.js'
import { resumirEstatisticas } from '../dominio/catalogo.js'

export async function buscarEstatisticas(dados, dias) {
  const brutos = await estatisticasDaLoja(dados.loja.id, dias)
  return resumirEstatisticas(brutos, dados.produtos, dias)
}
