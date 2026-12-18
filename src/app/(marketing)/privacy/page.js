import Link from 'next/link';
import { Shield } from 'lucide-react';

export const metadata = {
  title: 'Política de Privacidad',
  description:
    'Conoce cómo Altus Finance recopila, protege y utiliza tu información personal y financiera.',
};

export default function PrivacyPage() {
  return (
    <article className="container mx-auto max-w-4xl px-4 py-16 sm:px-6 md:py-24">
      <header className="mb-12 space-y-4 border-b border-border pb-8">
        <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-xs font-medium text-primary">
          <Shield className="h-3.5 w-3.5" />
          Privacidad y Protección de Datos
        </div>
        <h1 className="text-4xl font-extrabold tracking-tight md:text-5xl">
          Política de Privacidad
        </h1>
        <p className="text-sm text-muted-foreground">
          Última actualización: diciembre de 2026
        </p>
      </header>

      <div className="space-y-10 text-muted-foreground leading-relaxed">
        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-foreground">1. Responsable y alcance</h2>
          <p>
            Esta Política de Privacidad describe cómo <strong className="text-foreground">Altus Finance</strong> recopila,
            almacena, utiliza y protege la información cuando accedes a nuestra aplicación web, panel financiero,
            Shared Planner y herramientas asociadas.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-foreground">2. Datos que recopilamos</h2>
          <ul className="list-disc space-y-2 pl-6">
            <li>
              <strong className="text-foreground">Cuenta y autenticación:</strong> correo electrónico, nombre para mostrar,
              avatar opcional e identificadores de sesión gestionados mediante Supabase Auth (correo/enlace mágico o proveedores OAuth).
            </li>
            <li>
              <strong className="text-foreground">Registros financieros ingresados manualmente:</strong> cuentas, saldos,
              ingresos, gastos, categorías, presupuestos, metas compartidas, listas de deseos, gastos de viaje y notas.
              Altus Finance <strong className="text-foreground">no solicita ni almacena credenciales bancarias</strong>.
            </li>
            <li>
              <strong className="text-foreground">Archivos multimedia del Shared Planner:</strong> imágenes y comprobantes
              que decides subir a tus metas compartidas, comprimidos en el cliente y guardados en almacenamiento privado.
            </li>
            <li>
              <strong className="text-foreground">Facturación y uso:</strong> estado de suscripción, plan activo,
              solicitudes de pago regional (referencia y método) y conteo de consultas al asistente para aplicar límites del plan.
            </li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-foreground">3. Uso de los datos y Altus AI</h2>
          <p>
            Utilizamos tu información exclusivamente para operar las funciones de Altus Finance, calcular tus balances en
            múltiples monedas (USD, VES y USDT), enviarte alertas de presupuesto y mejorar la estabilidad del servicio.
          </p>
          <p>
            Cuando interactúas con <strong className="text-foreground">Altus AI</strong>, el servidor construye un resumen
            agregado de tus datos financieros (totales, categorías, presupuestos y movimientos recientes) estrictamente
            necesario para responder tu consulta. No vendemos tus datos ni compartimos credenciales bancarias con terceros.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-foreground">4. Proveedores y almacenamiento</h2>
          <ul className="list-disc space-y-2 pl-6">
            <li>
              <strong className="text-foreground">Supabase (PostgreSQL, Auth y Storage):</strong> aloja la base de datos
              con políticas de seguridad a nivel de fila (Row-Level Security, RLS) para aislar la información de cada usuario,
              y almacena los archivos del Shared Planner en buckets privados accesibles solo mediante URLs firmadas temporales.
            </li>
            <li>
              <strong className="text-foreground">Stripe:</strong> procesa pagos y suscripciones internacionales cuando
              eliges el plan Pro. Altus Finance nunca almacena los números completos de tu tarjeta.
            </li>
            <li>
              <strong className="text-foreground">Proveedores de IA configurados:</strong> procesan únicamente el contexto
              de tu consulta en Altus AI cuando esta función está habilitada en el servidor.
            </li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-foreground">5. Retención y derechos del usuario</h2>
          <p>
            Conservamos tus datos mientras mantengas una cuenta activa. En cualquier momento puedes:
          </p>
          <ul className="list-disc space-y-2 pl-6">
            <li>Acceder y actualizar tu perfil, categorías y registros desde el panel de configuración.</li>
            <li>Exportar tus reportes financieros en formato CSV.</li>
            <li>Solicitar la eliminación de tu cuenta y de los registros asociados mediante el canal de soporte o feedback dentro de la aplicación.</li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-foreground">6. Seguridad</h2>
          <p>
            Aplicamos medidas técnicas razonables para proteger tu información, incluyendo transmisión mediante HTTPS/TLS,
            cabeceras de seguridad HTTP, validación estricta en el servidor, autenticación obligatoria en rutas protegidas
            y políticas RLS en base de datos y almacenamiento.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-foreground">7. Contacto y cambios</h2>
          <p>
            Podemos actualizar esta política para reflejar mejoras en el producto o requisitos legales. Si tienes preguntas
            sobre privacidad o deseas ejercer tus derechos de datos, escríbenos desde el módulo de{' '}
            <Link href="/feedback" className="font-medium text-primary underline underline-offset-4 hover:opacity-80">
              feedback
            </Link>{' '}
            o consulta nuestros{' '}
            <Link href="/terms" className="font-medium text-primary underline underline-offset-4 hover:opacity-80">
              Términos de Servicio
            </Link>
            .
          </p>
        </section>
      </div>
    </article>
  );
}
