// Logo do Daxel: quadrado roxo com o "dx" branco e o ponto verde-claro
// (só o símbolo, sem o nome escrito ao lado). Mesmo desenho de public/logos/daxel.svg.
export default function LogoDx({ className = '', titulo = 'Daxel' }) {
  return (
    <span className={'logo-dx ' + className}>
      <svg className="logo-dx-simbolo" viewBox="0 0 512 512" role="img" aria-label={titulo}>
        <rect width="512" height="512" rx="102" fill="#6042a6" />
        <circle cx="166.5" cy="310.5" r="70.75" fill="none" stroke="#fff" strokeWidth="59.5" />
        <rect x="234" y="99" width="62" height="312" rx="31" fill="#fff" />
        <path d="M337 233 L424 388 M424 233 L337 388" stroke="#fff" strokeWidth="46" strokeLinecap="round" fill="none" />
        <circle cx="418" cy="139" r="27" fill="#b3f2b3" />
      </svg>
    </span>
  )
}
