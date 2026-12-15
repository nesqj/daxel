// Assistência Técnica do catálogo: os tipos de aparelho, os modelos (dos aparelhos Apple) e os reparos de cada tipo.
// Sem preços: o cliente monta o pedido de orçamento e a loja responde o valor pelo WhatsApp.
// Cada texto tem o português (pt) e o inglês (en), conforme o idioma do catálogo.

// reparos que se repetem em vários aparelhos
const R = {
  tela: { id: 'tela', pt: ['Tela', 'A tela está quebrada, não responde ao toque ou mostra linhas e cores estranhas.'], en: ['Screen', 'The screen is cracked, does not respond to touch or shows odd lines and colors.'] },
  bateria: { id: 'bateria', pt: ['Bateria', 'A bateria dura pouco, está estufada ou o aparelho desliga sozinho.'], en: ['Battery', 'The battery drains fast, is swollen or the device shuts down on its own.'] },
  traseira: { id: 'traseira', pt: ['Traseira', 'O vidro de trás está trincado ou quebrado.'], en: ['Back glass', 'The back glass is cracked or broken.'] },
  carga: { id: 'carga', pt: ['Conector de carga', 'Não carrega, carrega com mau contato ou não conecta ao computador.'], en: ['Charging port', 'Does not charge, charges intermittently or does not connect to a computer.'] },
  camera: { id: 'camera', pt: ['Câmera', 'A câmera não abre, treme, fica embaçada ou tira fotos ruins.'], en: ['Camera', 'The camera does not open, shakes, is blurry or takes poor photos.'] },
  lente: { id: 'lente', pt: ['Lente da câmera', 'O vidro da lente da câmera está trincado ou riscado.'], en: ['Camera lens', 'The camera lens glass is cracked or scratched.'] },
  som: { id: 'som', pt: ['Alto-falante', 'Som baixo, chiando ou sem som em músicas, vídeos e chamadas.'], en: ['Speaker', 'Low, crackling or no sound in music, videos and calls.'] },
  microfone: { id: 'microfone', pt: ['Microfone', 'As pessoas não te ouvem nas chamadas ou o som sai abafado.'], en: ['Microphone', 'People cannot hear you on calls or the sound is muffled.'] },
  botoes: { id: 'botoes', pt: ['Botões', 'Botão de ligar, volume ou outro não funciona ou está duro.'], en: ['Buttons', 'Power, volume or another button does not work or is stuck.'] },
  faceid: { id: 'faceid', pt: ['Face ID / Touch ID', 'O reconhecimento do rosto ou da digital parou de funcionar.'], en: ['Face ID / Touch ID', 'Face or fingerprint recognition stopped working.'] },
  naoLiga: { id: 'nao-liga', pt: ['Não liga', 'O aparelho não liga, fica na tela preta ou reiniciando.'], en: ['Will not turn on', 'The device does not turn on, stays black or keeps restarting.'] },
  molhou: { id: 'molhou', pt: ['Molhou', 'O aparelho caiu na água ou pegou umidade.'], en: ['Water damage', 'The device got wet or was exposed to moisture.'] },
  limpeza: { id: 'limpeza', pt: ['Limpeza', 'Limpeza interna e externa, alto-falantes, entradas e ventilação.'], en: ['Cleaning', 'Internal and external cleaning, speakers, ports and vents.'] },
  software: { id: 'software', pt: ['Sistema / lentidão', 'Está lento, travando, com vírus ou precisa formatar e atualizar.'], en: ['Software / slow', 'It is slow, freezing, has malware or needs a reset and update.'] },
  teclado: { id: 'teclado', pt: ['Teclado', 'Teclas que não funcionam, grudam ou repetem.'], en: ['Keyboard', 'Keys that do not work, stick or repeat.'] },
  trackpad: { id: 'trackpad', pt: ['Trackpad', 'O trackpad não clica, não responde ou mexe sozinho.'], en: ['Trackpad', 'The trackpad does not click, respond or moves on its own.'] },
  aquece: { id: 'aquece', pt: ['Esquentando / barulho', 'Esquenta muito, desliga sozinho ou a ventoinha faz barulho.'], en: ['Overheating / noise', 'Gets very hot, shuts down or the fan is noisy.'] },
  conexao: { id: 'conexao', pt: ['Conexão', 'Não conecta no Bluetooth, no Wi-Fi ou perde o sinal.'], en: ['Connection', 'Does not connect over Bluetooth or Wi-Fi, or loses signal.'] },
  analogico: { id: 'analogico', pt: ['Analógico', 'O analógico mexe sozinho (drift), está duro ou falhando.'], en: ['Thumbstick', 'The stick drifts, is stiff or not working.'] },
  hdmi: { id: 'hdmi', pt: ['Saída de vídeo (HDMI)', 'Sem imagem na TV ou a imagem falha.'], en: ['Video output (HDMI)', 'No picture on the TV or the picture flickers.'] },
  leitor: { id: 'leitor', pt: ['Leitor de disco', 'Não lê, não aceita ou não solta o disco.'], en: ['Disc drive', 'Does not read, accept or eject discs.'] },
  helice: { id: 'helice', pt: ['Hélices e braços', 'Hélice ou braço quebrado depois de uma queda.'], en: ['Propellers and arms', 'Broken propeller or arm after a crash.'] },
  gimbal: { id: 'gimbal', pt: ['Câmera / gimbal', 'A câmera treme, fica torta ou o gimbal não estabiliza.'], en: ['Camera / gimbal', 'The camera shakes, is tilted or the gimbal does not stabilize.'] },
  queda: { id: 'queda', pt: ['Queda', 'O aparelho caiu e ficou com algum defeito.'], en: ['Drop damage', 'The device was dropped and has a problem.'] },
  outro: { id: 'outro', pt: ['Outro problema', 'Não achou o seu problema? Conte para a gente em "Detalhes".'], en: ['Other problem', 'Could not find your problem? Tell us under "Details".'] },
}
const celular = [R.tela, R.bateria, R.traseira, R.carga, R.camera, R.lente, R.som, R.microfone, R.botoes, R.faceid, R.naoLiga, R.molhou, R.limpeza, R.software, R.outro]
const computador = [R.tela, R.bateria, R.teclado, R.trackpad, R.carga, R.naoLiga, R.molhou, R.aquece, R.software, R.limpeza, R.outro]

// tipos de aparelho. modelos: grupos de modelos (aparelhos Apple); sem modelos, o cliente escreve a marca e o modelo
export const TIPOS = [
  {
    id: 'iphone', icone: 'celular', pt: 'iPhone', en: 'iPhone', reparos: celular,
    modelos: [
      ['iPhone 17', ['iPhone 17', 'iPhone Air', 'iPhone 17 Pro', 'iPhone 17 Pro Max']],
      ['iPhone 16', ['iPhone 16e', 'iPhone 16', 'iPhone 16 Plus', 'iPhone 16 Pro', 'iPhone 16 Pro Max']],
      ['iPhone 15', ['iPhone 15', 'iPhone 15 Plus', 'iPhone 15 Pro', 'iPhone 15 Pro Max']],
      ['iPhone 14', ['iPhone 14', 'iPhone 14 Plus', 'iPhone 14 Pro', 'iPhone 14 Pro Max']],
      ['iPhone 13', ['iPhone 13 mini', 'iPhone 13', 'iPhone 13 Pro', 'iPhone 13 Pro Max']],
      ['iPhone 12', ['iPhone 12 mini', 'iPhone 12', 'iPhone 12 Pro', 'iPhone 12 Pro Max']],
      ['iPhone 11', ['iPhone 11', 'iPhone 11 Pro', 'iPhone 11 Pro Max']],
      ['iPhone SE', ['iPhone SE (2ª geração)', 'iPhone SE (3ª geração)']],
      ['iPhone X', ['iPhone X', 'iPhone XR', 'iPhone XS', 'iPhone XS Max']],
    ],
  },
  { id: 'ipad', icone: 'tablet', pt: 'iPad', en: 'iPad', reparos: celular.filter((r) => r !== R.traseira && r !== R.lente),
    modelos: [['iPad', ['iPad', 'iPad mini', 'iPad Air', 'iPad Pro']]] },
  { id: 'mac', icone: 'notebook', pt: 'Mac', en: 'Mac', reparos: computador,
    modelos: [['Mac', ['MacBook Air', 'MacBook Pro', 'iMac', 'Mac mini', 'Mac Studio']]] },
  { id: 'watch', icone: 'relogio', pt: 'Apple Watch', en: 'Apple Watch', reparos: [R.tela, R.bateria, R.botoes, R.carga, R.naoLiga, R.molhou, R.conexao, R.outro],
    modelos: [['Apple Watch', ['Apple Watch Ultra', 'Apple Watch Series', 'Apple Watch SE']]] },
  { id: 'airpods', icone: 'fone', pt: 'AirPods', en: 'AirPods', reparos: [R.bateria, R.som, R.microfone, R.carga, R.conexao, R.limpeza, R.outro],
    modelos: [['AirPods', ['AirPods', 'AirPods Pro', 'AirPods Max']]] },
  { id: 'celular', icone: 'android', pt: 'Outros celulares', en: 'Other phones', reparos: celular, exemplo: 'Samsung Galaxy S24, Motorola Edge 50…' },
  { id: 'notebook', icone: 'notebook', pt: 'Notebooks', en: 'Laptops', reparos: computador, exemplo: 'Dell Inspiron 15, Lenovo IdeaPad…' },
  { id: 'videogame', icone: 'videogame', pt: 'Videogames', en: 'Game consoles', reparos: [R.naoLiga, R.aquece, R.hdmi, R.leitor, R.conexao, R.limpeza, R.software, R.outro], exemplo: 'PlayStation 5, Xbox Series S, Nintendo Switch…' },
  { id: 'controle', icone: 'controle', pt: 'Controles', en: 'Controllers', reparos: [R.analogico, R.botoes, R.bateria, R.carga, R.conexao, R.outro], exemplo: 'DualSense (PS5), controle do Xbox…' },
  { id: 'drone', icone: 'drone', pt: 'Drones', en: 'Drones', reparos: [R.helice, R.gimbal, R.bateria, R.conexao, R.queda, R.molhou, R.outro], exemplo: 'DJI Mini 4 Pro, DJI Air 3…' },
  { id: 'outro', icone: 'etiqueta', pt: 'Outro aparelho', en: 'Other device', reparos: [R.tela, R.bateria, R.carga, R.naoLiga, R.molhou, R.queda, R.outro], exemplo: 'Tablet Samsung, caixa de som JBL…' },
]

export const tipoPorId = (id) => TIPOS.find((x) => x.id === id)
export const nomeTipo = (tipo, lingua) => (lingua === 'en' ? tipo.en : tipo.pt)
export const textoReparo = (r, lingua) => (lingua === 'en' ? r.en : r.pt) // [nome, descrição]
