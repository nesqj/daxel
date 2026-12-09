// Foto de perfil (ou a primeira letra do nome, se não tiver foto)
export function Avatar({ perfil, nome, grande }) {
  return perfil?.avatar
    ? <img className={'avatar' + (grande ? ' avatar-grande' : '')} src={perfil.avatar} alt="" />
    : <span className={'avatar avatar-letra' + (grande ? ' avatar-grande' : '')}>{(nome || '?').trim()[0]?.toUpperCase()}</span>
}
