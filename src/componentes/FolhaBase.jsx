// Fundo escuro + folha por cima, com o movimento de useFolhaMovel (fecha tocando fora, no Esc ou arrastando para baixo).
// children pode ser uma função que recebe "fechar" (para os botões de dentro fecharem com a animação).
import { useFolhaMovel } from './useFolhaMovel.js'

export default function FolhaBase({ classeFundo = '', classeFolha = '', rotulo, onFechar, lado, children }) {
  const { folha, fundo, fechar } = useFolhaMovel(onFechar, { lado })
  return (
    <div ref={fundo} className={'notif-fundo ' + classeFundo} onClick={() => fechar()}>
      <div ref={folha} className={'notif-folha ' + classeFolha} role="dialog" aria-modal="true" aria-label={rotulo} onClick={(e) => e.stopPropagation()}>
        {typeof children === 'function' ? children(fechar) : children}
      </div>
    </div>
  )
}
