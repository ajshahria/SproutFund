"use client";

import { MotionConfig, motion } from "framer-motion";
import type { ReactNode } from "react";

/** Fades and lifts a section in on scroll. Reduced motion skips the lift. */
export function Reveal({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        initial={{ opacity: 0, y: 28 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
      >
        {children}
      </motion.div>
    </MotionConfig>
  );
}
