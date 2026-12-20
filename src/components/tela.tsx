import { Suspense, ViewTransition, type ReactNode } from "react";
import { CarregandoSol } from "./carregando-sol";

/**
 * Moldura de toda tela com dados. Enquanto os dados chegam:
 * se demorar, o sol do Seu Dia sobe no centro. Quando chega, a tela
 * antiga e a nova se cruzam (animações em src/app/movimento.css).
 */
export function Tela({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<CarregandoSol />}>
      <ViewTransition enter="tela-entra" exit="tela-sai" default="none">
        {children}
      </ViewTransition>
    </Suspense>
  );
}
