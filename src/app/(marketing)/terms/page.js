import Link from 'next/link';
import { FileText } from 'lucide-react';

export const metadata = {
  title: 'Términos de Servicio',
  description:
    'Condiciones de uso de Altus Finance, planes de suscripción, pagos y descargo de responsabilidad financiera.',
};

export default function TermsPage() {
  return (
    <article className="container mx-auto max-w-4xl px-4 py-16 sm:px-6 md:py-24">
      <header className="mb-12 space-y-4 border-b border-border pb-8">
        <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-xs font-medium text-primary">
          <FileText className="h-3.5 w-3.5" />
          Condiciones Legales
        </div>
        <h1 className="text-4xl font-extrabold tracking-tight md:text-5xl">
          Términos de Servicio
        </h1>
        <p className="text-sm text-muted-foreground">
          Última actualización: diciembre de 2026
        </p>
      </header>

      <div className="space-y-10 text-muted-foreground leading-relaxed">
        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-foreground">1. Aceptación y descripción del servicio</h2>
          <p>
            Al crear una cuenta o utilizar <strong className="text-foreground">Altus Finance</strong>, aceptas estos
            Términos de Servicio. Altus Finance es una plataforma SaaS de organización financiera personal y colaborativa
            que permite registrar cuentas, movimientos multimoneda (USD, VES y USDT), presupuestos, metas compartidas,
            reportes y consultas asistidas por IA.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-foreground">2. Cuentas y seguridad</h2>
          <p>
            Eres responsable de mantener la confidencialidad de tu correo electrónico y de cualquier método de acceso
            vinculado a tu cuenta, así como de la veracidad de los registros que introduces. Si compartes una meta en el
            Shared Planner, los demás miembros invitados podrán ver aportes, gastos, notas y archivos asociados a esa meta.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-foreground">3. Planes Free, Pro, Pro Beta y facturación</h2>
          <ul className="list-disc space-y-2 pl-6">
            <li>
              <strong className="text-foreground">Plan Free:</strong> acceso gratuito con límites razonables de cuentas,
              metas compartidas y consultas de Altus AI.
            </li>
            <li>
              <strong className="text-foreground">Plan Pro:</strong> desbloquea capacidades ampliadas mediante suscripción
              mensual o anual. Los pagos internacionales se gestionan a través de Stripe y puedes cancelar o administrar
              tu suscripción desde el portal de facturación en cualquier momento.
            </li>
            <li>
              <strong className="text-foreground">Pagos regionales (Venezuela):</strong> las solicitudes enviadas por
              Binance Pay o Pago Móvil están sujetas a verificación manual de la referencia antes de activar o renovar el plan.
            </li>
            <li>
              <strong className="text-foreground">Plan Pro Beta:</strong> los usuarios early-adopter con acceso Pro Beta
              conservan los beneficios promocionales mientras el programa beta esté vigente.
            </li>
            <li>
              <strong className="text-foreground">Reembolsos y cancelaciones:</strong> al cancelar una suscripción, mantendrás
              el acceso hasta finalizar el periodo ya facturado.
            </li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-foreground">4. Uso aceptable</h2>
          <p>
            Te comprometes a no utilizar Altus Finance para actividades ilícitas, intentar vulnerar la seguridad del
            servicio, eludir límites de uso, automatizar solicitudes abusivas ni subir contenido malicioso o que infrinja
            derechos de terceros en los espacios colaborativos.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-foreground">5. Descargo de responsabilidad financiera</h2>
          <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-foreground">
            Altus Finance y Altus AI son exclusivamente herramientas informativas de organización y seguimiento personal.
            <strong> No constituyen asesoría financiera, de inversión, contable, fiscal ni legal certificada.</strong>{' '}
            Las tasas de referencia (BCV y Binance P2P) se muestran con fines orientativos y pueden presentar retrasos o
            variaciones respecto al mercado. Todas las decisiones financieras son responsabilidad exclusiva del usuario.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-foreground">6. Propiedad intelectual</h2>
          <p>
            El diseño, código, marca y materiales originales de Altus Finance pertenecen a sus titulares. Conservas todos
            los derechos sobre los datos y archivos personales que registras dentro de tu cuenta.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-foreground">7. Disponibilidad y cambios</h2>
          <p>
            Trabajamos para mantener el servicio disponible de forma continua, pero no garantizamos operación ininterrumpida
            ni libre de errores. Podemos modificar estos términos o los precios de los planes con aviso previo razonable
            publicado en la plataforma.
          </p>
          <p>
            Para conocer cómo tratamos tu información personal, consulta nuestra{' '}
            <Link href="/privacy" className="font-medium text-primary underline underline-offset-4 hover:opacity-80">
              Política de Privacidad
            </Link>
            .
          </p>
        </section>
      </div>
    </article>
  );
}
