import { BookOpen, HeartHandshake, Sparkles } from "lucide-react";
import { Link } from "wouter";
import { meditations, prayers, reflections } from "@/data/spiritualContent";
import { WindowFrame } from "./PublicWindows";

function DevotionalCard({ title, reference, text, practice }: { title: string; reference?: string; text: string; practice?: string }) {
  return <article className="devotional-item reveal-card">{reference && <p className="devotional-reference">{reference}</p>}<h2>{title}</h2><p>{text}</p>{practice && <p className="practice-note"><strong>Para levar contigo:</strong> {practice}</p>}</article>;
}

export function WordWindow() {
  return <WindowFrame title="Uma palavra para hoje" eyebrow="Leitura e esperança"><p className="window-intro">Escolhe a leitura que mais conversa com o momento que estás a viver. As frases abaixo são reflexões, não citações literais da Bíblia.</p><div className="devotional-list">{meditations.map((item) => <DevotionalCard key={item.reference} {...item} />)}</div><Link className="window-action" href="/oracoes">Segue para as orações <HeartHandshake size={16} /></Link></WindowFrame>;
}

export function PrayerWindow() {
  return <WindowFrame title="Orações para o caminho" eyebrow="Um momento de paz"><p className="window-intro">Ora com as tuas próprias palavras. Estas sugestões são um ponto de partida; cada pessoa pode falar com Deus à sua maneira.</p><div className="devotional-list">{prayers.map((item, index) => <article className="prayer-card reveal-card" key={item.title}><span className="prayer-count">{String(index + 1).padStart(2, "0")}</span><h2>{item.title}</h2><p>{item.text}</p></article>)}</div><p className="small-note">A oração pode acompanhar o teu caminho; procura também apoio de pessoas de confiança ou de profissionais quando precisares.</p></WindowFrame>;
}

export function ReflectionWindow() {
  return <WindowFrame title="Pausa para reflectir" eyebrow="Reflexões"><div className="reflection-lead"><Sparkles size={18} aria-hidden="true"/><p>Nem todos os dias precisam de grandes respostas. Às vezes, um pouco de silêncio ajuda-nos a ouvir melhor.</p></div><div className="devotional-list">{reflections.map((item) => <DevotionalCard key={item.reference} {...item} practice="Reserva alguns minutos para pensar ou escrever." />)}</div><div className="reflection-footer"><BookOpen size={17} /><span>As referências convidam à leitura da Bíblia completa.</span></div></WindowFrame>;
}
