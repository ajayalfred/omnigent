import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { HOME_IDEA_SECTIONS, type HomeIdea } from "./homeIdeas";
import { HomeAvatarMarquee } from "./HomeAvatarMarquee";

export default function FactoryHomeIdeas({
  onChooseIdea,
}: {
  onChooseIdea: (prompt: string, idea: HomeIdea) => void;
}) {
  const [activeSection, setActiveSection] = useState(HOME_IDEA_SECTIONS[0].id);

  return (
    <section className="home-factory" aria-labelledby="home-factory-heading">
      <div className="home-factory-intro">
        <div className="home-factory-copy">
          <Badge variant="secondary" className="home-new-badge text-sm font-normal">
            New
          </Badge>
          <h2 id="home-factory-heading" className="text-2xl font-normal">
            Build your Agent Factory
          </h2>
          <p className="text-ui">
            Bring specialized agents together to tackle projects and automate everyday work. Pick a
            project idea from the choices below.
          </p>
        </div>
        <HomeAvatarMarquee />
      </div>
      <Tabs value={activeSection} onValueChange={setActiveSection} className="home-ideas">
        <TabsList variant="pill" aria-label="Project idea categories" className="home-ideas-tabs">
          {HOME_IDEA_SECTIONS.map((section) => (
            <TabsTrigger key={section.id} value={section.id}>
              {section.title}
            </TabsTrigger>
          ))}
        </TabsList>
        <div className="home-idea-panels">
          {HOME_IDEA_SECTIONS.map((section) => (
            <TabsContent
              key={section.id}
              value={section.id}
              forceMount
              aria-hidden={section.id !== activeSection}
              className="home-idea-panel @container"
            >
              <div
                ref={(node) => {
                  node?.toggleAttribute("inert", section.id !== activeSection);
                }}
                className={cn(
                  "grid grid-cols-1 gap-4 @min-[400px]:grid-cols-2",
                  section.columns,
                  section.rows,
                )}
              >
                {[...section.cards]
                  .sort((left, right) => Number(!!right.emphasized) - Number(!!left.emphasized))
                  .map((idea) => {
                    const Icon = idea.icon;
                    return (
                      <button
                        key={idea.title}
                        type="button"
                        className={cn(
                          "home-idea-card",
                          idea.emphasized && "home-idea-card-featured",
                          idea.placement,
                        )}
                        onClick={() =>
                          onChooseIdea(
                            idea.title +
                              ". " +
                              idea.description +
                              " Help me scope the work and make a plan before making changes.",
                            idea,
                          )
                        }
                      >
                        <Icon size={22} strokeWidth={1.6} aria-hidden="true" />
                        <span className="home-idea-card-copy">
                          <span className="home-idea-card-title text-ui font-medium">
                            {idea.title}
                          </span>
                          <span className="home-idea-card-description text-sm">
                            {idea.description}
                          </span>
                        </span>
                      </button>
                    );
                  })}
              </div>
            </TabsContent>
          ))}
        </div>
      </Tabs>
    </section>
  );
}
