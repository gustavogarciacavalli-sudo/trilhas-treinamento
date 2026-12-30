"use client";

import * as React from "react";
import { Sparkles } from "lucide-react";

const GREETINGS = [
  "O que vamos aprender hoje, {nome}?",
  "Bora dominar mais um equipamento, {nome}?",
  "{nome}, sua próxima aula está esperando.",
  "Um passo por vez. Qual é o de hoje?",
  "Que bom ter você de volta! Vamos continuar?",
  "Mãos à obra, {nome}: hora de aprender.",
  "Cada aula é um chamado a menos. Vamos lá?",
  "Pronto para virar especialista, {nome}?",
  "Curiosidade ligada? Então vamos.",
  "Dez minutos hoje já fazem diferença.",
];

const STORAGE_KEY = "vendpago_last_greeting_index";

export function DynamicGreeting({ firstName }: { firstName: string }) {
  const [index, setIndex] = React.useState<number>(0);

  React.useEffect(() => {
    try {
      const prevRaw = window.localStorage.getItem(STORAGE_KEY);
      const prev = prevRaw !== null ? Number(prevRaw) : -1;

      let next = Math.floor(Math.random() * GREETINGS.length);
      if (GREETINGS.length > 1 && next === prev) {
        next = (next + 1 + Math.floor(Math.random() * (GREETINGS.length - 1))) % GREETINGS.length;
      }

      window.localStorage.setItem(STORAGE_KEY, String(next));
      setIndex(next);
    } catch {
      // mantém fallback inicial
    }
  }, []);

  const rawText = GREETINGS[index] || GREETINGS[0];
  const formatted = rawText.replaceAll("{nome}", firstName);

  return (
    <div className="space-y-3">
      <span className="tag-cosmic">
        <Sparkles className="h-3.5 w-3.5" />
        Vendpago Academy
      </span>
      <h1 className="text-2xl font-bold leading-tight tracking-[-0.05em] text-foreground sm:text-4xl">
        {formatted}
      </h1>
    </div>
  );
}
