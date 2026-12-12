import type { PixelAvatarDefinition } from "@omnitar/pixel";

// Keep each avatar in its own lazy import; the aggregate artwork and generator stay out.
const AVATAR_POOL = [
  {
    seed: "flat:starfish",
    load: () => import("@omnitar/pixel/avatars/otto").then((module) => module.otto),
  },
  {
    seed: "flat:circle",
    load: () => import("@omnitar/pixel/avatars/pip").then((module) => module.pip),
  },
  {
    seed: "flat:blob",
    load: () => import("@omnitar/pixel/avatars/blob").then((module) => module.blob),
  },
  {
    seed: "flat:squircle",
    load: () => import("@omnitar/pixel/avatars/squircle").then((module) => module.squircle),
  },
  {
    seed: "flat:mochi",
    load: () => import("@omnitar/pixel/avatars/mochi").then((module) => module.mochi),
  },
  {
    seed: "flat:rounded-diamond",
    load: () => import("@omnitar/pixel/avatars/gemma").then((module) => module.gemma),
  },
  {
    seed: "flat:teardrop",
    load: () => import("@omnitar/pixel/avatars/dewey").then((module) => module.dewey),
  },
  {
    seed: "flat:bean",
    load: () => import("@omnitar/pixel/avatars/bean").then((module) => module.bean),
  },
  {
    seed: "flat:cloud",
    load: () => import("@omnitar/pixel/avatars/nimbus").then((module) => module.nimbus),
  },
  {
    seed: "flat:four-petal-flower",
    load: () => import("@omnitar/pixel/avatars/clover").then((module) => module.clover),
  },
  {
    seed: "flat:soft-hexagon",
    load: () => import("@omnitar/pixel/avatars/hugo").then((module) => module.hugo),
  },
  {
    seed: "flat:ring",
    load: () => import("@omnitar/pixel/avatars/orbit").then((module) => module.orbit),
  },
  {
    seed: "flat:rounded-triangle",
    load: () => import("@omnitar/pixel/avatars/tilda").then((module) => module.tilda),
  },
  {
    seed: "flat:beveled-rectangle",
    load: () => import("@omnitar/pixel/avatars/brio").then((module) => module.brio),
  },
  {
    seed: "flat:tall-hexagon",
    load: () => import("@omnitar/pixel/avatars/felix").then((module) => module.felix),
  },
  {
    seed: "flat:rounded-polygon",
    load: () => import("@omnitar/pixel/avatars/koda").then((module) => module.koda),
  },
  {
    seed: "flat:capsule",
    load: () => import("@omnitar/pixel/avatars/milo").then((module) => module.milo),
  },
  {
    seed: "flat:soft-ticket",
    load: () => import("@omnitar/pixel/avatars/margo").then((module) => module.margo),
  },
  {
    seed: "flat:stamp",
    load: () => import("@omnitar/pixel/avatars/penny").then((module) => module.penny),
  },
  {
    seed: "flat:asymmetric-triangle",
    load: () => import("@omnitar/pixel/avatars/ziggy").then((module) => module.ziggy),
  },
  {
    seed: "flat:sun",
    load: () => import("@omnitar/pixel/avatars/sol").then((module) => module.sol),
  },
  {
    seed: "flat:butterfly",
    load: () => import("@omnitar/pixel/avatars/bibi").then((module) => module.bibi),
  },
  {
    seed: "flat:three-arm-octopus",
    load: () => import("@omnitar/pixel/avatars/echo").then((module) => module.echo),
  },
  {
    seed: "flat:fan",
    load: () => import("@omnitar/pixel/avatars/faye").then((module) => module.faye),
  },
  {
    seed: "flat:wavy-cushion",
    load: () => import("@omnitar/pixel/avatars/puff").then((module) => module.puff),
  },
  {
    seed: "agent-3",
    load: () => import("@omnitar/pixel/avatars/quill").then((module) => module.quill),
  },
  {
    seed: "agent-2",
    load: () => import("@omnitar/pixel/avatars/sundae").then((module) => module.sundae),
  },
  {
    seed: "agent-4",
    load: () => import("@omnitar/pixel/avatars/juno").then((module) => module.juno),
  },
  {
    seed: "agent-6",
    load: () => import("@omnitar/pixel/avatars/fizz").then((module) => module.fizz),
  },
  {
    seed: "agent-10",
    load: () => import("@omnitar/pixel/avatars/amie").then((module) => module.amie),
  },
  {
    seed: "agent-14",
    load: () => import("@omnitar/pixel/avatars/pogo").then((module) => module.pogo),
  },
  {
    seed: "agent-23",
    load: () => import("@omnitar/pixel/avatars/peep").then((module) => module.peep),
  },
  {
    seed: "agent-26",
    load: () => import("@omnitar/pixel/avatars/inky").then((module) => module.inky),
  },
  {
    seed: "agent-27",
    load: () => import("@omnitar/pixel/avatars/nibbles").then((module) => module.nibbles),
  },
  {
    seed: "agent-29",
    load: () => import("@omnitar/pixel/avatars/hattie").then((module) => module.hattie),
  },
  {
    seed: "agent-31",
    load: () => import("@omnitar/pixel/avatars/cora").then((module) => module.cora),
  },
  {
    seed: "agent-33",
    load: () => import("@omnitar/pixel/avatars/bubbles").then((module) => module.bubbles),
  },
  {
    seed: "agent-36",
    load: () => import("@omnitar/pixel/avatars/rivet").then((module) => module.rivet),
  },
  {
    seed: "agent-37",
    load: () => import("@omnitar/pixel/avatars/ducky").then((module) => module.ducky),
  },
  {
    seed: "agent-38",
    load: () => import("@omnitar/pixel/avatars/rory").then((module) => module.rory),
  },
  {
    seed: "agent-39",
    load: () => import("@omnitar/pixel/avatars/tango").then((module) => module.tango),
  },
  {
    seed: "agent-40",
    load: () => import("@omnitar/pixel/avatars/pomme").then((module) => module.pomme),
  },
  {
    seed: "agent-44",
    load: () => import("@omnitar/pixel/avatars/boo").then((module) => module.boo),
  },
  {
    seed: "agent-48",
    load: () => import("@omnitar/pixel/avatars/misty").then((module) => module.misty),
  },
  {
    seed: "agent-52",
    load: () => import("@omnitar/pixel/avatars/stella").then((module) => module.stella),
  },
  {
    seed: "agent-54",
    load: () => import("@omnitar/pixel/avatars/wisp").then((module) => module.wisp),
  },
  {
    seed: "agent-64",
    load: () => import("@omnitar/pixel/avatars/roary").then((module) => module.roary),
  },
  {
    seed: "agent-58",
    load: () => import("@omnitar/pixel/avatars/gooey").then((module) => module.gooey),
  },
  {
    seed: "agent-57",
    load: () => import("@omnitar/pixel/avatars/ollie").then((module) => module.ollie),
  },
  {
    seed: "agent-72",
    load: () => import("@omnitar/pixel/avatars/axel").then((module) => module.axel),
  },
  {
    seed: "agent-62",
    load: () => import("@omnitar/pixel/avatars/vixie").then((module) => module.vixie),
  },
  {
    seed: "agent-100",
    load: () => import("@omnitar/pixel/avatars/ruby").then((module) => module.ruby),
  },
];

export function loadRandomHomeAvatar(
  excludedSeeds: ReadonlySet<string>,
): Promise<PixelAvatarDefinition> {
  const candidates = AVATAR_POOL.filter((avatar) => !excludedSeeds.has(avatar.seed));
  const selected = candidates[Math.floor(Math.random() * candidates.length)];
  return selected.load();
}
