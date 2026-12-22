/**
 * [data-tabs] holds [role=tab] buttons that show the panel named in aria-controls.
 * The sliding block behind them is data-marker, in pointer.ts.
 */
export function initTabs(root: ParentNode = document) {
  const listeners = new AbortController();
  for (const group of root.querySelectorAll<HTMLElement>('[data-tabs]')) {
    const tabs = [...group.querySelectorAll<HTMLElement>('[role=tab]')];
    const panelOf = (tab: HTMLElement) => tab.getAttribute('aria-controls')!;
    const select = (tab: HTMLElement) => {
      for (const t of tabs) {
        const on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        document.getElementById(panelOf(t))!.hidden = !on;
      }
      group.dispatchEvent(new CustomEvent('tabchange', { bubbles: true, detail: { panel: panelOf(tab) } }));
    };
    for (const tab of tabs)
      tab.addEventListener(
        'click',
        () => {
          select(tab);
          history.replaceState(null, '', '#' + panelOf(tab));
        },
        listeners,
      );
    group.addEventListener(
      'keydown',
      (e) => {
        const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (!step) return;
        e.preventDefault();
        const next = tabs[(tabs.indexOf(document.activeElement as HTMLElement) + step + tabs.length) % tabs.length];
        next.focus();
        next.click();
      },
      listeners,
    );
    const open = () => {
      const asked = tabs.find((t) => '#' + panelOf(t) === location.hash);
      if (asked) select(asked);
    };
    open();
    addEventListener('hashchange', open, listeners);
  }
  return () => listeners.abort();
}
