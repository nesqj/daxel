import { useState } from 'react'
import { t } from '../i18n.js'

// Termos de uso e Política de privacidade (no mesmo jeito do Brixa, com o texto do Daxel).
// TEXTO-MODELO: revise com um advogado antes de usar como documento oficial.
const TERMOS = [
  ['1. Sobre o serviço', 'O Daxel é um sistema para lojas montarem um catálogo online: cadastrar produtos com fotos, preços e categorias, e receber pedidos dos clientes pelo WhatsApp. O Daxel não faz vendas, cobranças nem entregas: a negociação e o pagamento acontecem direto entre a loja e o cliente.'],
  ['2. Conta e acesso', 'Cada loja tem uma conta, acessada com e-mail e senha. Você é responsável por manter a senha em segredo e por tudo o que for feito com a sua conta.'],
  ['3. Uso correto', 'Não é permitido usar o catálogo para vender produtos ilegais, enganar clientes ou publicar fotos e textos sem ter o direito de usá-los. Catálogos usados de forma indevida podem ser suspensos.'],
  ['4. Preços e produtos', 'Os produtos, preços, fotos e descrições mostrados no catálogo são cadastrados pela loja, que é responsável por eles e pelo que oferece aos clientes, incluindo o que diz o Código de Defesa do Consumidor.'],
  ['5. Custo', 'O uso do Daxel é gratuito no momento. Se isso mudar, avisaremos antes, e você poderá decidir se continua.'],
  ['6. Disponibilidade', 'Trabalhamos para manter o sistema e os catálogos no ar, mas podem acontecer interrupções para manutenção ou por falhas de terceiros (internet, servidores).'],
  ['7. Mudanças nos termos', 'Estes termos podem ser atualizados. Quando isso acontecer, a versão nova fica disponível nesta tela.'],
]
const PRIVACIDADE = [
  ['1. Quais dados guardamos', 'Seu nome, e-mail e foto de perfil; os dados da loja (nome, logo, cores, WhatsApp, Instagram); e os produtos, fotos e categorias que você cadastra.'],
  ['2. O que fica público', 'O catálogo da loja é aberto para qualquer pessoa com o link: nome e logo da loja, descrição, WhatsApp, Instagram, produtos, fotos e preços. Seu e-mail e seus dados de acesso nunca aparecem no catálogo.'],
  ['3. Dados dos clientes', 'O Daxel não guarda dados dos clientes que visitam o catálogo. O pedido é montado no aparelho do cliente e enviado por ele mesmo pelo WhatsApp.'],
  ['4. Para que usamos', 'Somente para fazer o sistema e o catálogo funcionarem. Não vendemos nem compartilhamos seus dados com terceiros para fins de propaganda.'],
  ['5. Onde ficam guardados', 'Os dados ficam em servidores de nuvem contratados para hospedar o sistema, com acesso protegido por senha. Cada loja só mexe nos próprios dados.'],
  ['6. Seus direitos (LGPD)', 'Você pode pedir acesso, correção ou exclusão dos seus dados. Para isso, ou para tirar dúvidas sobre privacidade, fale com o administrador do sistema.'],
]

export default function Termos() {
  const [aba, setAba] = useState('termos')
  const secoes = aba === 'termos' ? TERMOS : PRIVACIDADE
  return (
    <section className="termos">
      <h2>{t('Termos e políticas')}</h2>
      <div className="an-abas">
        <button className={aba === 'termos' ? 'on' : ''} onClick={() => setAba('termos')}>{t('Termos de uso')}</button>
        <button className={aba === 'privacidade' ? 'on' : ''} onClick={() => setAba('privacidade')}>{t('Política de privacidade')}</button>
      </div>
      {secoes.map(([titulo, texto]) => (
        <div key={titulo} className="termos-secao">
          <h3>{titulo}</h3>
          <p>{texto}</p>
        </div>
      ))}
    </section>
  )
}
