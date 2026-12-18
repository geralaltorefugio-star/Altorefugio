import { BookOpen, HeartHandshake, Sparkles } from "lucide-react";
import { Link } from "wouter";
import { WindowFrame } from "./PublicWindows";

const meditations = [
  {
    title: "Quando precisas de força",
    reference: "Isaías 40:28–31",
    text: "Há dias em que o cansaço pesa. Esta passagem lembra-nos que a esperança em Deus renova as forças e ajuda-nos a continuar, um passo de cada vez.",
    practice: "Respira fundo. Entrega a Deus aquilo que hoje não consegues carregar sozinho.",
  },
  {
    title: "Quando procuras paz",
    reference: "Filipenses 4:6–7",
    text: "A oração pode ser o primeiro lugar onde pousamos as nossas preocupações. Fala com Deus com sinceridade e deixa espaço para a paz cuidar do teu coração.",
    practice: "Nomeia em silêncio uma preocupação e transforma-a numa oração simples.",
  },
  {
    title: "Quando precisas de direcção",
    reference: "Provérbios 3:5–6",
    text: "Nem sempre vemos o caminho todo. A fé convida-nos a confiar em Deus e a procurar orientação com humildade, enquanto damos o próximo passo.",
    practice: "Pede sabedoria para uma decisão concreta que tens pela frente.",
  },
];

const prayers = [
  { title: "Oração para começar o dia", text: "Senhor, obrigado por este novo dia. Guia os meus passos, guarda as minhas palavras e ajuda-me a tratar cada pessoa com amor. Dá-me coragem para o que é difícil e gratidão para o que é simples. Ámen." },
  { title: "Oração nos momentos difíceis", text: "Meu Deus, conhece o que vai no meu coração. Dá-me calma para atravessar esta fase, força para não desistir e sabedoria para pedir ajuda quando precisar. Que eu encontre esperança mesmo no meio da incerteza. Ámen." },
  { title: "Oração pela família", text: "Senhor, abençoa a minha família. Ensina-nos a ouvir, a perdoar e a cuidar uns dos outros. Que haja paz em nossa casa, alimento na mesa e união nos dias bons e nos dias difíceis. Ámen." },
];

function DevotionalCard({ title, reference, text, practice }: { title: string; reference: string; text: string; practice: string }) {
  return <article className="devotional-item reveal-card"><p className="devotional-reference">{reference}</p><h2>{title}</h2><p>{text}</p><p className="practice-note"><strong>Para levar contigo:</strong> {practice}</p></article>;
}

export function WordWindow() {
  return <WindowFrame title="Uma palavra para hoje" eyebrow="Leitura e esperança"><div className="devotional-list">{meditations.map((item) => <DevotionalCard key={item.reference} {...item} />)}</div><Link className="window-action" href="/oracoes">Segue para as orações <HeartHandshake size={16} /></Link></WindowFrame>;
}

export function PrayerWindow() {
  return <WindowFrame title="Orações para o caminho" eyebrow="Um momento de paz"><p className="window-intro">Ora com as tuas próprias palavras. Estas sugestões são um ponto de partida; cada pessoa pode falar com Deus à sua maneira.</p><div className="devotional-list">{prayers.map((item, index) => <article className="prayer-card reveal-card" key={item.title}><span className="prayer-count">0{index + 1}</span><h2>{item.title}</h2><p>{item.text}</p></article>)}</div><p className="small-note">A oração não substitui o apoio de pessoas de confiança ou de profissionais quando precisares.</p></WindowFrame>;
}

export function ReflectionWindow() {
  return <WindowFrame title="Pausa para reflectir" eyebrow="Reflexões"><div className="reflection-lead"><Sparkles size={18} aria-hidden="true"/><p>Nem todos os dias precisam de grandes respostas. Às vezes, um pouco de silêncio ajuda-nos a ouvir melhor.</p></div><div className="devotional-list">{[
    { title: "O que posso agradecer hoje?", reference: "Salmo 118:24", text: "Procura uma pequena coisa boa no teu dia. A gratidão não apaga as dificuldades, mas ajuda-nos a ver que elas não são tudo." },
    { title: "Quem precisa do meu cuidado?", reference: "Gálatas 6:2", text: "Uma mensagem, uma visita ou uma escuta atenta podem ser uma forma concreta de partilhar o peso de alguém." },
    { title: "Que passo posso dar agora?", reference: "Mateus 6:34", text: "Não precisas de resolver tudo hoje. Escolhe uma atitude boa e possível para este momento." },
  ].map((item) => <DevotionalCard key={item.reference} {...item} practice="Reserva alguns minutos para pensar ou escrever." />)}</div><div className="reflection-footer"><BookOpen size={17} /><span>As referências convidam à leitura da Bíblia completa.</span></div></WindowFrame>;
}
