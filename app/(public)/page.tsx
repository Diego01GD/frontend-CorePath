"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import AvatarAna from "../components/avatar-ana";

const steps = [
  {
    number: "01",
    title: "Conoce tus intereses",
    description: "Responde un cuestionario breve sobre tus habilidades, preferencias y forma de resolver problemas.",
  },
  {
    number: "02",
    title: "Conversa con A.N.A",
    description: "Aclara tus dudas con nuestra orientadora virtual y descubre qué áreas despiertan más tu curiosidad.",
  },
  {
    number: "03",
    title: "Recibe tu orientación",
    description: "Obtén un informe con las especialidades que mejor coinciden con tu perfil y explora tus siguientes pasos.",
  },
];

const entrance = {
  // Sin opacity: el HTML ya trae el contenido y ocultarlo retrasaría el LCP hasta que cargue el JavaScript
  hidden: { y: 24 },
  visible: { y: 0, transition: { duration: 0.6, ease: "easeOut" as const } },
};

export default function Home() {
  return (
    <div>
      <main className="mx-auto mt-6 max-w-7xl p-7 lg:p-0">
        <section className="flex flex-col-reverse items-center lg:flex-row">
          <motion.div
            className="flex w-full flex-col justify-between py-8 lg:h-[calc(100dvh-136px)] lg:w-1/2"
            initial="hidden"
            animate="visible"
            variants={{ visible: { transition: { staggerChildren: 0.14 } } }}
          >
            <motion.h1 variants={entrance} className="font-titulos text-4xl font-bold lg:text-6xl">
              Tu futuro no debe de ser al azar
            </motion.h1>
            <motion.h3 variants={entrance} className="mt-4">
              Descubre qué especialidad de Ingeniería en Sistemas va contigo y
              resuelve tus dudas con A.N.A, tu orientadora virtual.
            </motion.h3>
            <motion.div variants={entrance} className="mt-5 flex flex-col items-center gap-6 lg:mt-0 lg:flex-row lg:gap-12">
              <Link href="/login" className="inline-block rounded-xl bg-primary w-full lg:w-auto text-center px-5 py-3.5 font-bold hover:bg-primary-h text-surfaces">
                Comenzar el test
              </Link>
              <Link href="/login" className="inline-block rounded-xl w-full lg:w-auto text-center px-5 py-3.5 font-semibold hover:text-lg border border-bordes-s lg:border-none">
                Chatea con A.N.A
              </Link>
            </motion.div>

            <motion.div variants={entrance} className="flex flex-wrap items-center justify-center gap-7 lg:mt-0 mt-7 lg:justify-items-start">
              <div className="flex items-center gap-3"><div className="h-3 w-3 rounded-4xl bg-success" /><p>En solo 10 min.</p></div>
              <div className="flex items-center gap-3"><div className="h-3 w-3 rounded-4xl bg-success" /><p>Puedes pausar</p></div>
              <div className="flex items-center gap-3"><div className="h-3 w-3 rounded-4xl bg-success" /><p>Basado en RIASEC</p></div>
            </motion.div>
          </motion.div>

          <motion.div
            className="flex w-1/2 flex-col items-center justify-center"
            initial={{ x: 24 }}
            animate={{ x: 0 }}
            transition={{ duration: 0.7, ease: "easeOut" }}
          >
            <figure className="flex lg:w-full w-5/6 items-center justify-center">
              <AvatarAna saludo="periodico" alt="Agente pedagógico A.N.A" className="h-90 w-60 lg:h-120 lg:w-80" />
            </figure>
            <p className="rounded-2xl bg-cards lg:px-20 lg:py-5 px-10 py-3 lg:text-3xl text-2xl font-bold">A.N.A</p>
          </motion.div>
        </section>

        <section className="lg:py-24 py-10">
          <motion.div
            className="mx-auto max-w-2xl text-center"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.25 }}
            variants={entrance}
          >
            <h2 className="font-titulos text-3xl font-bold md:text-5xl">Tu camino empieza aquí</h2>
            <p className="mt-4 leading-7 text-ctext/70">
              Completa estos tres pasos para conocer mejor tus opciones y tomar
              una decisión con mayor confianza.
            </p>
          </motion.div>
          <motion.div
            className="mx-auto mt-12 grid max-w-5xl gap-5 md:grid-cols-3"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            variants={{ visible: { transition: { staggerChildren: 0.15 } } }}
          >
            {steps.map((step) => (
              <motion.article
                key={step.number}
                variants={entrance}
                className="rounded-2xl border border-bordes-s/35 bg-cards p-7 text-center"
              >
                <span className="font-titulos text-4xl font-bold text-primary">{step.number}</span>
                <h3 className="mt-4 text-lg font-bold">{step.title}</h3>
                <p className="mt-3 leading-7 text-ctext/70">{step.description}</p>
              </motion.article>
            ))}
          </motion.div>
        </section>
      </main>

      <footer className="mt-10 flex flex-wrap justify-center gap-x-10 gap-y-4 text-sm text-ctext/90 font-semibold lg:m-auto lg:my-7">
        <a href="https://www.merida.tecnm.mx" target="_blank" rel="noreferrer" className="hover:text-primary">Sitio Institucional</a>
        <Link href="/politica-privacidad" className="hover:text-primary">Aviso de Privacidad</Link>
        <Link href="/politica-uso" className="hover:text-primary">Términos y Condiciones de Uso</Link>
      </footer>
    </div>
  );
}
