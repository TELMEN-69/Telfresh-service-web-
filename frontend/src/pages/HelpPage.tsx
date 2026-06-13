import { ChevronDown, LifeBuoy, MessageCircle, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import AdminSupportChat from '../components/AdminSupportChat';

const faqs = [
  {
    question: 'Premium үйлчилгээг хэрхэн захиалах вэ?',
    answer: 'Үйлчилгээгээ сонгоод цаг сонгоод захиалгаа баталгаажуулна. Төлбөр нь аюулгүй байдлаар хийгдэнэ.',
  },
  {
    question: 'Захиалгуудаа хэрхэн удирдах вэ?',
    answer: 'Захиалгын хэсгээс дахин товлох, цуцлах эсвэл дэлгэрэнгүй мэдээлэл харах боломжтой.',
  },
  {
    question: 'Ямар төлбөрийн сонголтууд байдаг вэ?',
    answer: 'Бид карт, дотоод шилжүүлэг болон wallet-ийн төлбөрийг дэмждэг.',
  },
];

const supportCards = [
  {
    icon: LifeBuoy,
    title: 'Захиалга, буцаалт & лавлагааны 24/7 дэмжлэг',
    description: 'Захиалга, буцаалт, concierge хүсэлтүүдэд 24/7 хугацаанд хариулна.',
    accentClass: 'text-emerald-400',
  },
  {
    icon: MessageCircle,
    title: 'Баг руу мессеж илгээх',
    description: 'Мессежээ илгээж, хүсэлтээ админд шууд хүргэх боломжтой.',
    accentClass: 'text-cyan-400',
  },
  {
    icon: ShieldCheck,
    title: 'Түншүүдийн найдвартай бодлого',
    description: 'Аюулгүй төлбөр, үйлчилгээний баталгаа болон нууцлалын хамгаалалт.',
    accentClass: 'text-violet-400',
  },
];

export default function HelpPage() {
  const [openIndex, setOpenIndex] = useState<number>(0);

  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="space-y-6">
        <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/85 p-8 shadow-glow shadow-slate-950/20 backdrop-blur-xl">
          <h1 className="text-4xl font-semibold text-white">Тусламж & Дэмжлэг</h1>
          <p className="mt-3 max-w-3xl text-slate-400">
            Хурдан хариулт авах, premium дэмжлэгтэй холбогдох, эсвэл манай concierge багтай шууд чатлах боломжтой.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/85 p-8 shadow-glow shadow-slate-950/20 backdrop-blur-xl">
            <h2 className="text-2xl font-semibold text-white">Түгээмэл асуултууд</h2>
            <div className="mt-6 space-y-4">
              {faqs.map((item, index) => (
                <button
                  key={item.question}
                  onClick={() => setOpenIndex(openIndex === index ? -1 : index)}
                  className="w-full rounded-[1.75rem] border border-slate-800/80 bg-slate-900/80 p-4 text-left transition hover:border-emerald-400/30 hover:bg-slate-900/95"
                >
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-white">{item.question}</span>
                    <ChevronDown
                      className={`h-5 w-5 text-emerald-400 transition-transform duration-200 ${
                        openIndex === index ? 'rotate-180' : ''
                      }`}
                    />
                  </div>
                  {openIndex === index ? <p className="mt-4 leading-6 text-slate-400">{item.answer}</p> : null}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/85 p-8 shadow-glow shadow-slate-950/20 backdrop-blur-xl">
            <h2 className="text-2xl font-semibold text-white">Бизнесийн тусламж</h2>
            <div className="mt-6 space-y-4 text-slate-300">
              {supportCards.map((card) => {
                const Icon = card.icon;
                return (
                  <div key={card.title} className="rounded-3xl bg-slate-900/80 p-6">
                    <div className="flex items-center gap-3">
                      <Icon className={`h-5 w-5 ${card.accentClass}`} />
                      <p className="font-semibold text-white">{card.title}</p>
                    </div>
                    <p className="mt-3 text-slate-400">{card.description}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="w-full">
          <AdminSupportChat />
        </div>
      </div>
    </section>
  );
}
