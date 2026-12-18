"use client"

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardFooter } from '@/app/components/ui/card';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Badge } from '@/app/components/ui/badge';
import PageLoader from '@/app/components/ui/page-loader';
import { useSettings } from '@/app/components/contexts/SettingsContext';
import { useToast } from '@/app/components/ui/toast';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bot,
  Send,
  User,
  Sparkles,
  TrendingUp,
  TrendingDown,
  Lock,
  Info,
  Crown,
} from 'lucide-react';

const SUGGESTIONS = [
  '¿En qué categoría gasto más?',
  'Resume mis finanzas del último mes',
  '¿Cómo van mis metas y ahorros?',
  'Compara mis gastos con el mes anterior',
  'Revisa mis presupuestos y pagos pendientes',
];

export default function AssistantPage() {
  const { formatCurrency } = useSettings();
  const { toast } = useToast();
  const { t } = useTranslation();

  const [isLoading, setIsLoading] = useState(true);
  const [status, setStatus] = useState({
    plan: 'free',
    label: 'Free',
    isPro: false,
    providerConfigured: false,
    aiUsage: { used: 0, limit: 0, remaining: 0 },
  });

  const [messages, setMessages] = useState([
    {
      id: 1,
      sender: 'ai',
      text: '¡Hola! Soy Altus AI. Puedo analizar tus cuentas multimoneda, transacciones reales, presupuestos, pagos pendientes y metas compartidas. ¿Qué te gustaría revisar hoy?',
    },
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  const messagesEndRef = useRef(null);

  useEffect(() => {
    const loadStatus = async () => {
      try {
        const res = await fetch('/api/assistant');
        if (res.ok) {
          const data = await res.json();
          setStatus(data);
        }
      } catch (error) {
        console.error('Error cargando estado del asistente:', error);
      } finally {
        setIsLoading(false);
      }
    };
    loadStatus();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const handleSend = async (rawText) => {
    const text = rawText.trim();
    if (!text || isTyping || !status.isPro) return;

    const history = messages
      .slice(-8)
      .map((m) => ({ sender: m.sender, text: m.text }));

    const userMsg = { id: Date.now(), sender: 'user', text };
    setMessages((prev) => [...prev, userMsg]);
    setInputValue('');
    setIsTyping(true);

    try {
      const res = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text, history }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        toast.error(data.error || 'No se pudo obtener respuesta del asistente');
        setMessages((prev) => [
          ...prev,
          {
            id: Date.now() + 1,
            sender: 'ai',
            text: data.error || 'Ocurrió un error al procesar tu consulta.',
            isError: true,
          },
        ]);
        return;
      }

      if (data.aiUsage) {
        setStatus((prev) => ({ ...prev, aiUsage: data.aiUsage }));
      }

      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          sender: 'ai',
          text: data.reply,
          metrics: data.metrics,
          mode: data.mode,
        },
      ]);
    } catch (error) {
      console.error('Error en chat:', error);
      toast.error('Error de conexión con el asistente');
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <PageLoader loading={isLoading} message={t('common.loading')}>
      <div className="p-6 max-w-4xl mx-auto space-y-5 flex flex-col h-[calc(100vh-5rem)]">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-gradient-to-br from-indigo-500/80 to-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-indigo-500/20">
              <Bot className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
                {t('nav.assistant', 'Asistente IA')} <Sparkles className="h-5 w-5 text-indigo-500" />
              </h1>
              <p className="text-sm text-muted-foreground">
                Análisis conectado a tus datos financieros reales
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Badge variant={status.isPro ? 'default' : 'secondary'} className="gap-1">
              {status.isPro ? <Crown className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
              {status.label}
            </Badge>
            {status.isPro && status.aiUsage.limit > 0 && (
              <Badge variant="outline" className="font-mono text-xs">
                {status.aiUsage.remaining}/{status.aiUsage.limit} consultas
              </Badge>
            )}
          </div>
        </div>

        {/* Mode Notice */}
        {status.isPro && !status.providerConfigured && (
          <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-3 text-xs text-blue-700 dark:text-blue-400 flex items-center gap-2 shrink-0">
            <Info className="h-4 w-4 shrink-0" />
            <span>
              <strong>Modo analítico local activo:</strong> respondo con tus datos reales de PostgreSQL sin consumir tu cuota. Configura <code>GEMINI_API_KEY</code> o <code>OPENAI_API_KEY</code> en el entorno para activar respuestas LLM generativas.
            </span>
          </div>
        )}

        {/* Free Plan Upgrade Gate */}
        {!status.isPro ? (
          <Card className="flex-1 flex items-center justify-center border-indigo-500/20 bg-gradient-to-br from-indigo-500/5 via-background to-primary/5">
            <CardContent className="max-w-md text-center space-y-5 p-8">
              <div className="w-16 h-16 rounded-2xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center mx-auto">
                <Lock className="h-8 w-8" />
              </div>
              <div className="space-y-2">
                <h2 className="text-2xl font-bold">Desbloquea Altus AI con Pro</h2>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Haz preguntas en lenguaje natural sobre tus gastos, comparativas mensuales, presupuestos y metas compartidas con hasta <strong>100 consultas de IA al mes</strong>.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-2 justify-center">
                <Button asChild className="bg-indigo-600 hover:bg-indigo-700 text-white">
                  <Link href="/pricing">Ver Planes</Link>
                </Button>
                <Button asChild variant="outline">
                  <Link href="/settings?tab=billing">Ir a Facturación</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card className="flex-1 flex flex-col shadow-md overflow-hidden border-indigo-500/10">
            {/* Message Area */}
            <CardContent className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 bg-muted/20">
              <AnimatePresence initial={false}>
                {messages.map((msg) => (
                  <motion.div
                    key={msg.id}
                    initial={{ opacity: 0, y: 10, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    className={`flex items-start gap-3 ${msg.sender === 'user' ? 'flex-row-reverse' : ''}`}
                  >
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                        msg.sender === 'user'
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-indigo-500 text-white shadow-sm'
                      }`}
                    >
                      {msg.sender === 'user' ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
                    </div>
                    <div
                      className={`flex flex-col gap-2 max-w-[82%] ${
                        msg.sender === 'user' ? 'items-end' : 'items-start'
                      }`}
                    >
                      <div
                        className={`p-3.5 rounded-2xl text-sm whitespace-pre-wrap leading-relaxed ${
                          msg.sender === 'user'
                            ? 'bg-primary text-primary-foreground rounded-tr-sm shadow-sm'
                            : msg.isError
                            ? 'bg-destructive/10 text-destructive border border-destructive/20 rounded-tl-sm'
                            : 'bg-card text-card-foreground border shadow-sm rounded-tl-sm'
                        }`}
                      >
                        {msg.text}
                      </div>

                      {msg.metrics && (
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 w-full">
                          <div className="bg-emerald-500/10 border border-emerald-500/20 p-2.5 rounded-lg text-emerald-700 dark:text-emerald-400">
                            <div className="flex items-center gap-1 text-[10px] uppercase font-semibold">
                              <TrendingUp className="h-3 w-3" /> Ingresos Mes
                            </div>
                            <p className="text-sm font-bold mt-0.5">
                              {formatCurrency(msg.metrics.totalIncome)}
                            </p>
                          </div>
                          <div className="bg-rose-500/10 border border-rose-500/20 p-2.5 rounded-lg text-rose-700 dark:text-rose-400">
                            <div className="flex items-center gap-1 text-[10px] uppercase font-semibold">
                              <TrendingDown className="h-3 w-3" /> Gastos Mes
                            </div>
                            <p className="text-sm font-bold mt-0.5">
                              {formatCurrency(msg.metrics.totalExpenses)}
                            </p>
                          </div>
                          <div className="bg-blue-500/10 border border-blue-500/20 p-2.5 rounded-lg text-blue-700 dark:text-blue-400 col-span-2 sm:col-span-1">
                            <div className="text-[10px] uppercase font-semibold">Tasa Ahorro</div>
                            <p className="text-sm font-bold mt-0.5">
                              {Number(msg.metrics.savingsRate || 0).toFixed(1)}%
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  </motion.div>
                ))}

                {isTyping && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex items-start gap-3"
                  >
                    <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 bg-indigo-500 text-white shadow-sm">
                      <Bot className="h-4 w-4" />
                    </div>
                    <div className="bg-card border shadow-sm p-3.5 rounded-2xl rounded-tl-sm flex gap-1.5 items-center">
                      <span className="w-2 h-2 bg-indigo-500/60 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                      <span className="w-2 h-2 bg-indigo-500/60 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                      <span className="w-2 h-2 bg-indigo-500/60 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
              <div ref={messagesEndRef} />
            </CardContent>

            {/* Suggestions Area */}
            {messages.length === 1 && (
              <div className="p-3 bg-muted/20 border-t border-b flex gap-2 overflow-x-auto hide-scrollbar">
                {SUGGESTIONS.map((sug, i) => (
                  <Button
                    key={i}
                    variant="secondary"
                    size="sm"
                    className="whitespace-nowrap rounded-full text-xs"
                    onClick={() => handleSend(sug)}
                    disabled={isTyping}
                  >
                    {sug}
                  </Button>
                ))}
              </div>
            )}

            {/* Input Area */}
            <CardFooter className="p-4 bg-card border-t shrink-0">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSend(inputValue);
                }}
                className="flex w-full gap-2 items-center"
              >
                <Input
                  placeholder="Pregunta sobre tus gastos, presupuestos o metas..."
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  className="flex-1 rounded-full px-4 focus-visible:ring-indigo-500"
                  disabled={isTyping || (status.aiUsage.limit > 0 && status.aiUsage.remaining <= 0 && status.providerConfigured)}
                />
                <Button
                  type="submit"
                  size="icon"
                  disabled={!inputValue.trim() || isTyping}
                  className="rounded-full bg-indigo-600 hover:bg-indigo-700 text-white"
                >
                  <Send className="h-4 w-4" />
                </Button>
              </form>
            </CardFooter>
          </Card>
        )}
      </div>
    </PageLoader>
  );
}
