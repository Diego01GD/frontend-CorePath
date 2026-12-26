"use client";

import { motion, useReducedMotion, type HTMLMotionProps } from "framer-motion";

type EntranceAnimationProps = HTMLMotionProps<"div"> & {
  delay?: number;
};

export default function EntranceAnimation({
  children,
  className,
  delay = 0,
  ...props
}: EntranceAnimationProps) {
  const reducedMotion = useReducedMotion();

  return (
    <motion.div
      {...props}
      className={className}
      // Sin opacity: el HTML ya trae el contenido y ocultarlo retrasaría el LCP hasta que cargue el JavaScript
      initial={reducedMotion ? false : { y: 20 }}
      animate={{ y: 0 }}
      transition={{
        duration: reducedMotion ? 0 : 0.55,
        delay: reducedMotion ? 0 : delay,
        ease: "easeOut",
      }}
    >
      {children}
    </motion.div>
  );
}
