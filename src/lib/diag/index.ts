// The diagnostics in the professor's exam format. (The Unit 2 diagnostic is paper 7 in paper.ts, which
// already builds Exam 3's exact layout.)
import type { DPaper } from "./kit.ts";
import { DIAG_U1 } from "./u1.ts";
import { DIAG_U3 } from "./u3.ts";
import { DIAG_FINAL } from "./final.ts";
import { DIAG_FINAL2 } from "./final2.ts";
import { DIAG_FINAL60 } from "./final60.ts";
import { GEN_1618 } from "./gen1618.ts";

const ALL: DPaper[] = [
  DIAG_U1,
  DIAG_U3,
  DIAG_FINAL,
  DIAG_FINAL2,
  DIAG_FINAL60,
  GEN_1618,
];
export const DIAG_IDS = { u1: "dx:u1", u3: "dx:u3", final: "dx:final", final2: "dx:final2", final60: "dx:final60", gen1618: "dx:gen1618" } as const;
export const diagById = (id: string) => ALL.find((p) => p.id === id) ?? null;
export const allDiags = () => ALL;
