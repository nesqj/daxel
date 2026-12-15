// Login e conta: as telas usam por aqui (a ligação com o Supabase fica em src/infra/auth.js)
export { SENHA_MINIMA, entrar, cadastrar, enviarRecuperacao, trocarSenha } from '../infra/auth.js'
// o app já tem o endereço e a chave do Supabase? (sem isso, mostra a tela de configuração)
export { supabaseConfigurado } from '../infra/supabase.js'
