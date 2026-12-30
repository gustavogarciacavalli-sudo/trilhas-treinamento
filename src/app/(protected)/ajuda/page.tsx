import type { Metadata } from "next";
import { HelpCircle, MessageCircle } from "lucide-react";
import { MotionFade } from "@/components/shared/motion-fade";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Ajuda",
};

const FAQ_ITEMS = [
  {
    q: "Como libero uma trilha que está com cadeado?",
    a: 'Clique no botão "Tenho um código" na trilha bloqueada (ou no topo do painel) e informe o código de ativação enviado junto ao seu kit. O acesso é liberado imediatamente.',
  },
  {
    q: "Posso acumular mais de um kit na mesma conta?",
    a: "Sim! O acesso é cumulativo. Sempre que você adquirir um novo kit, basta ativar o código na sua conta atual que as novas trilhas são somadas às anteriores.",
  },
  {
    q: "O código de ativação pode ser usado mais de uma vez?",
    a: "Não. Cada código é de uso único e fica vinculado permanentemente à conta que o ativou. Se precisar de um novo acesso, fale com nossa equipe pelo WhatsApp.",
  },
  {
    q: "Meu progresso fica salvo se eu trocar de celular ou computador?",
    a: "Sim. Todo o seu progresso fica vinculado à sua conta e sincronizado entre celular e computador.",
  },
];

export default function HelpPage() {
  const rawPhone = process.env.NEXT_PUBLIC_WHATSAPP_SUPPORT_NUMBER || "";
  const cleanPhone = rawPhone.replace(/\D/g, "");
  const message = encodeURIComponent(
    "Olá! Preciso de ajuda na plataforma Vendpago Academy."
  );
  const whatsappUrl = cleanPhone
    ? `https://wa.me/${cleanPhone}?text=${message}`
    : `https://wa.me/?text=${message}`;

  return (
    <MotionFade className="space-y-8">
      <PageHeader
        eyebrow="Suporte ao Aluno"
        title="Central de"
        highlight="ajuda"
        description="Tire suas dúvidas rápidas abaixo ou fale diretamente com nossa equipe técnica pelo WhatsApp."
      />

      <Card featured>
        <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5">
            <CardTitle className="text-xl">
              Atendimento rápido pelo WhatsApp
            </CardTitle>
            <CardDescription>
              Dúvidas sobre ativação de kit, instalação ou alguma aula
              específica? Nossa equipe responde diretamente no WhatsApp.
            </CardDescription>
          </div>
          <Button asChild size="lg" className="w-full shrink-0 sm:w-auto">
            <a href={whatsappUrl} target="_blank" rel="noopener noreferrer">
              <MessageCircle className="h-4 w-4" />
              Falar no WhatsApp
            </a>
          </Button>
        </CardHeader>
      </Card>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-foreground">
          Perguntas frequentes
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {FAQ_ITEMS.map((item) => (
            <Card key={item.q}>
              <CardHeader className="space-y-2 pb-3">
                <CardTitle className="flex items-start gap-2 text-base">
                  <HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <span>{item.q}</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {item.a}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    </MotionFade>
  );
}
