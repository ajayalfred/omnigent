import { lazy, Suspense } from "react";
import { BrandLogo } from "@/components/BrandLogo";
import type { HomeIdea } from "./homeIdeas";
import "./newSessionHome.css";

const FactoryHomeIdeas = lazy(() => import("./FactoryHomeIdeas"));

export function NewSessionGreeting({
  heading,
  showGreeting,
}: {
  heading: string;
  showGreeting: boolean;
}) {
  if (!heading) return null;
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  return (
    <header className="new-session-home-heading">
      <BrandLogo variant="eyes" className="h-[52px] w-auto shrink-0" />
      <h1 className="text-3xl font-normal">{showGreeting ? greeting + ". " + heading : heading}</h1>
    </header>
  );
}

export function NewSessionFactory({
  onChooseIdea,
}: {
  onChooseIdea: (prompt: string, idea: HomeIdea) => void;
}) {
  return (
    <Suspense fallback={<div className="home-factory-loading" aria-hidden="true" />}>
      <FactoryHomeIdeas onChooseIdea={onChooseIdea} />
    </Suspense>
  );
}
