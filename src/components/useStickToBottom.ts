// Keeps a chat scrolled to its newest line while a reply streams in, but only while the student is at the
// bottom: as soon as they scroll up (wheel, touch, keys or the scrollbar) the chat stays where they put it,
// and it follows again once they scroll back down to the end.
import { useCallback, useEffect, useRef, type DependencyList, type RefObject } from "react";

const NEAR = 48; // px from the bottom that still counts as "at the bottom"

export function useStickToBottom(box: RefObject<HTMLElement | null>, deps: DependencyList) {
  const stuck = useRef(true);
  const lastTop = useRef(0);

  /**
   * Reads which way the view moved since we last looked. Text arriving below never moves scrollTop, so only the
   * student moves it: up lets go; down to near the end follows again (with room for a paragraph that arrived
   * meanwhile). Called from the scroll event and before each auto-scroll, since a streamed line can land
   * before the browser has reported the student's scroll.
   */
  const observe = useCallback(() => {
    const el = box.current;
    if (!el) return;
    const top = el.scrollTop;
    const gap = el.scrollHeight - top - el.clientHeight;
    if (top < lastTop.current - 1) stuck.current = false;
    else if (gap <= NEAR || (top > lastTop.current + 1 && gap <= NEAR * 4)) stuck.current = true;
    lastTop.current = top;
  }, [box]);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    lastTop.current = el.scrollTop;
    // A wheel or swipe upwards lets go at once, before the next streamed line can pull the chat back down.
    const onWheel = (e: WheelEvent) => { if (e.deltaY < 0) stuck.current = false; };
    let touchY = 0;
    const onTouchStart = (e: TouchEvent) => { touchY = e.touches[0]?.clientY ?? 0; };
    const onTouchMove = (e: TouchEvent) => { if ((e.touches[0]?.clientY ?? 0) > touchY) stuck.current = false; };
    el.addEventListener("scroll", observe, { passive: true });
    el.addEventListener("wheel", onWheel, { passive: true });
    el.addEventListener("touchstart", onTouchStart, { passive: true });
    el.addEventListener("touchmove", onTouchMove, { passive: true });
    return () => {
      el.removeEventListener("scroll", observe);
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("touchstart", onTouchStart);
      el.removeEventListener("touchmove", onTouchMove);
    };
  }, [box, observe]);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    observe();
    if (stuck.current) el.scrollTop = el.scrollHeight;
    lastTop.current = el.scrollTop;
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps

  /** Jump to the end and follow again (when the student sends a message). Reading scrollTop here also takes in
   *  any jump from the chat getting shorter (New chat), so that late scroll event isn't read as scrolling up. */
  return useCallback(() => {
    stuck.current = true;
    const el = box.current;
    if (el) { el.scrollTop = el.scrollHeight; lastTop.current = el.scrollTop; }
  }, [box]);
}
