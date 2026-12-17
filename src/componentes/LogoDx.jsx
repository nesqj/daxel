// Logo do Daxel no padrão Material 3: o símbolo (quadrado arredondado azul com o "dx" branco e o ponto laranja-claro)
// e o nome ao lado. Mesmo desenho de public/logos/daxel.svg.
export default function LogoDx({ className = '', titulo = 'Daxel' }) {
  return (
    <span className={'logo-dx ' + className}>
      <svg className="logo-dx-simbolo" viewBox="0 0 512 512" aria-hidden="true">
        <rect width="512" height="512" rx="144" fill="#4355b9" />
        <g transform="translate(33 36) scale(0.86)">
          <circle cx="150" cy="314" r="72" fill="none" stroke="#fff" strokeWidth="60" />
          <rect x="222" y="96" width="60" height="320" rx="30" fill="#fff" />
          <path d="M335 236 L415 392 M415 236 L335 392" stroke="#fff" strokeWidth="50" strokeLinecap="round" fill="none" />
          <circle cx="415" cy="140" r="27" fill="#ffb68e" />
        </g>
      </svg>
      <span className="logo-dx-nome">{titulo}</span>
    </span>
  )
}
