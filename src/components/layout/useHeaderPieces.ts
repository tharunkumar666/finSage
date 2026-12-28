import { useLayoutEffect, type RefObject } from 'react';

// Every page draws its own header, so what the next one must carry on from is kept here.
let docked = false;
let landed = false;
let lastWindow: { clip: string; rowWidth: number } | null = null;

const DOCK_PAST = 96;
const PART_BELOW = 40;
const GAP = 4;

/** Docks the three pieces on scroll, matches their tint to a dark section, and slides the fill to the current page. */
export function useHeaderPieces(ref: RefObject<HTMLElement>, reduceMotion: boolean | null, deps: string) {
  useLayoutEffect(() => {
    const header = ref.current;
    const find = (name: string) => header?.querySelector<HTMLElement>(name) ?? null;
    const row = find('.hd__row');
    const brand = find('.hd__piece--brand');
    const pages = find('.hd__piece--pages');
    const account = find('.hd__piece--account');
    const fill = find('.hd__bins--fill');
    if (!header || !row || !brand || !pages || !account || !fill) return;

    const isWide = () => window.innerWidth >= 768;
    const withoutTransitions = (change: () => void) => {
      header.dataset.still = '';
      change();
      void header.offsetWidth;
      delete header.dataset.still;
    };

    const measure = () => {
      if (!isWide()) return;
      const word = brand.querySelector<HTMLElement>('.hd__word')?.offsetWidth ?? 0;
      const fold = word ? word + 22 : 0; // The name, the gap before it and most of the padding after.
      const brandWidth = brand.offsetWidth - fold;
      const total = brandWidth + pages.offsetWidth + account.offsetWidth + 2 * GAP;
      const start = (row.clientWidth - total) / 2;
      header.style.setProperty('--fold', `${fold}px`);
      header.style.setProperty('--dl', `${start - brand.offsetLeft}px`);
      header.style.setProperty('--dc', `${start + brandWidth + GAP - pages.offsetLeft}px`);
      header.style.setProperty('--dr', `${start + total - account.offsetWidth - account.offsetLeft}px`);
    };

    const slide = () => {
      const current = [...header.querySelectorAll<HTMLElement>('.hd__bins--links [aria-current]')].find((item) => item.offsetWidth > 0);
      const rowWidth = fill.offsetWidth;
      const item = current?.closest('li');
      if (!current || !item || !rowWidth) {
        fill.style.clipPath = '';
        lastWindow = null;
        return;
      }
      const clip = `inset(0px ${rowWidth - item.offsetLeft - current.offsetWidth}px 0px ${item.offsetLeft}px round 10px)`;
      fill.style.clipPath = clip;
      const from = lastWindow;
      lastWindow = { clip, rowWidth };
      if (reduceMotion || !from || from.rowWidth !== rowWidth || from.clip === clip || typeof fill.animate !== 'function') return;
      fill.animate([{ clipPath: from.clip }, { clipPath: clip }], { duration: 420, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
    };

    const update = () => {
      const { scrollY } = window;
      docked = isWide() && (docked ? scrollY > PART_BELOW : scrollY > DOCK_PAST);
      header.toggleAttribute('data-off', scrollY > 8);
      header.toggleAttribute('data-join', docked);
      const overInk = [...document.querySelectorAll('.lp-band')].some((band) => {
        const box = band.getBoundingClientRect();
        return box.top <= 34 && box.bottom > 34;
      });
      header.toggleAttribute('data-ink', overInk);
      [brand, pages, account].forEach((piece) => piece.classList.toggle('dark', overInk));
      const mainAction = document.querySelector('[data-main-action]');
      header.toggleAttribute('data-start', !mainAction || mainAction.getBoundingClientRect().bottom < 64);
    };

    let frame = 0;
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(() => { frame = 0; update(); });
    };
    const refit = () => withoutTransitions(() => { measure(); lastWindow = null; slide(); update(); });

    withoutTransitions(() => { measure(); header.toggleAttribute('data-join', docked && isWide()); });
    slide();
    update();
    if (!landed && !reduceMotion && window.scrollY < 10) header.dataset.land = '';
    landed = true;

    let mounted = true;
    if (document.fonts && document.fonts.status !== 'loaded') void document.fonts.ready.then(() => { if (mounted) refit(); });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', refit);
    return () => {
      mounted = false;
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', refit);
    };
  }, [ref, reduceMotion, deps]);
}
