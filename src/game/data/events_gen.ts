import type { GEvent } from "../types";
import { URAN_EVENTS } from "./events_uran";

/**
 * The Uran catalogue is deterministic and campaign/indicator-triggered, never
 * randomly scheduled. Its 137 alternative-history events only unlock after a
 * player resolves a conflict and chooses a follow-up policy.
 */
export const GEN_EVENTS: GEvent[] = URAN_EVENTS;
