// Logo "dx" desenhada (sem quadrado): as letras pegam a cor do texto (brancas no tema escuro, escuras no claro)
// e o ponto é sempre laranja. Mesmo desenho de public/logos/daxel-simbolo.svg.
export default function LogoDx({ className = '', titulo = 'Daxel' }) {
  return (
    <svg className={'logo-bx ' + className} viewBox="38 86 410 340" role="img" aria-label={titulo}>
      <circle cx="150" cy="314" r="72" fill="none" stroke="currentColor" strokeWidth="60" />
      <rect x="222" y="96" width="60" height="320" rx="30" fill="currentColor" />
      <path d="M335 236 L415 392 M415 236 L335 392" stroke="currentColor" strokeWidth="50" strokeLinecap="round" fill="none" />
      <circle cx="415" cy="140" r="27" fill="#FF6A3D" />
    </svg>
  )
}
