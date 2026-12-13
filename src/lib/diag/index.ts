// The diagnostics in the professor's exam format. (The Unit 2 diagnostic is paper 7 in paper.ts, which
// already builds Exam 3's exact layout.)
import type { DPaper } from "./kit.ts";
import { DIAG_U1 } from "./u1.ts";
import { DIAG_U3 } from "./u3.ts";
import { DIAG_FINAL } from "./final.ts";
import { DIAG_FINAL2 } from "./final2.ts";
import { DIAG_FINAL60 } from "./final60.ts";
import { GEN_1618 } from "./gen1618.ts";
import { GEN_U1 } from "./genu1.ts";
import { GEN_U2 } from "./genu2.ts";
import { GEN_U3 } from "./genu3.ts";
import { GEN_1115 } from "./gen1115.ts";
import { GEN_0610 } from "./gen0610.ts";
import { GEN_0110 } from "./gen0110.ts";
import { GEN_1123 } from "./gen1123.ts";
import { GEN_0105 } from "./gen0105.ts";
import { GEN_1623 } from "./gen1623.ts";
import { GEN_0406 } from "./gen0406.ts";
import { GEN_1012 } from "./gen1012.ts";
import { GEN_0103 } from "./gen0103.ts";
import { GEN_2023 } from "./gen2023.ts";
import { GEN_0709 } from "./gen0709.ts";
import { GEN_1315 } from "./gen1315.ts";

const ALL: DPaper[] = [
  DIAG_U1,
  DIAG_U3,
  DIAG_FINAL,
  DIAG_FINAL2,
  DIAG_FINAL60,
  GEN_1618,
  GEN_U1,
  GEN_U2,
  GEN_U3,
  GEN_1115,
  GEN_0610,
  GEN_0110,
  GEN_1123,
  GEN_0105,
  GEN_1623,
  GEN_0406,
  GEN_1012,
  GEN_0103,
  GEN_2023,
  GEN_0709,
  GEN_1315,
];
export const DIAG_IDS = { u1: "dx:u1", u3: "dx:u3", final: "dx:final", final2: "dx:final2", final60: "dx:final60", gen1618: "dx:gen1618", genu1: "dx:genu1", genu2: "dx:genu2", genu3: "dx:genu3", gen1115: "dx:gen1115", gen0610: "dx:gen0610", gen0110: "dx:gen0110", gen1123: "dx:gen1123", gen0105: "dx:gen0105", gen1623: "dx:gen1623", gen0406: "dx:gen0406", gen1012: "dx:gen1012", gen0103: "dx:gen0103", gen2023: "dx:gen2023", gen0709: "dx:gen0709", gen1315: "dx:gen1315" } as const;
/** Papers made on the fly (Practice Generation's "Make your own", saved in this browser) are found through these. */
const resolvers: ((id: string) => DPaper | null)[] = [];
export const registerResolver = (f: (id: string) => DPaper | null) => { if (!resolvers.includes(f)) resolvers.push(f); };
export const diagById = (id: string): DPaper | null => ALL.find((p) => p.id === id) ?? resolvers.reduce<DPaper | null>((hit, f) => hit ?? f(id), null);
export const allDiags = () => ALL;
