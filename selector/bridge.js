    // Included inside the pinned selector factory. Only one slot and command exist.
    function announceSelector() {
      if (typeof window === 'undefined') return () => {};
      const announce = () => {
        if (typeof window.Event === 'function') window.dispatchEvent?.(new window.Event('pixel-v1-selector'));
      };
      window.__pixelV1Selector = true;
      announce();
      return () => {
        delete window.__pixelV1Selector;
        announce();
      };
    }
    let failedStore;
    function pixelGrouping() {
      try {
        const ui = window.__pixelV1UI;
        const state = ui?.getSnapshot();
        return ui !== failedStore && typeof ui?.subscribe === 'function' && state?.grouping === true && state.legacy === false;
      } catch {
        return false;
      }
    }
    function watchPixelGrouping(notify) {
      if (typeof window === 'undefined') return () => {};
      let unsubscribe;
      function detach() {
        try { unsubscribe?.(); } catch { /* A disposed UI store must not block reattachment. */ }
        unsubscribe = undefined;
      }
      function bind() {
        detach();
        const ui = window.__pixelV1UI;
        try {
          unsubscribe = ui?.subscribe(notify);
          failedStore = typeof unsubscribe === 'function' ? undefined : ui;
        } catch { failedStore = ui; }
        notify();
      }
      window.addEventListener?.('pixel-v1-ready', bind);
      bind();
      return () => {
        window.removeEventListener?.('pixel-v1-ready', bind);
        detach();
      };
    }
    function projectOptions(rows, t) {
      const providers = new Map();
      for (const row of rows) {
        const id = row.group?.name;
        if (!['pixel-api', 'pixel-codex', 'pixel-codex-subscription'].includes(id)) continue;
        if (!row.id.startsWith(id + '/')) return rows;
        if (!providers.has(id)) providers.set(id, { id, name: row.group.label, models: [] });
        providers.get(id).models.push({ id: row.id.slice(id.length + 1), name: row.label, row });
      }
      if (!providers.size) return rows;
      const [display] = groupChoices([...providers.values()], g => g.name, s => t('pixel.source.' + s));
      const result = [];
      let inserted = false;
      for (const row of rows) {
        if (!providers.has(row.group?.name)) result.push(row);
        else if (!inserted) {
          inserted = true;
          for (const { model, name } of display.rows) result.push({
            ...model.row, label: name, group: { ...model.row.group, name: display.key, label: display.label },
          });
        }
      }
      return result;
    }
    const inject = ['slots', 'commandUi', 'locale'];
    const slot = 'conversation.input.model';
    const ns = 'dsh-pixel-v1-selector';
    const words = {
      en: { 'pixel.source.api': 'API', 'pixel.source.native': 'Native', 'pixel.source.subscription': 'Subscription' },
      zh: { 'pixel.source.api': 'API', 'pixel.source.native': '原生', 'pixel.source.subscription': '插件' },
    };
    function apply(ctx) {
      ctx.effect(() => {
        const slots = ctx.slots;
        const source = ctx.locale.bind(ns);
        let current, stopped = false;
        function sync() {
          if (stopped) return;
          try {
            const entries = slots.entriesOfSlot(slot);
            const commandUi = ctx.commandUi ?? ctx.get('commandUi');
            const ui = (commandUi?.contributions ?? commandUi?.live?.contributions)?.get('model')?.ui;
            if (current && entries.includes(current.entry) && current.ui === ui &&
                current.entry.component === current.menu && ui.options === current.options) return;
            current?.dispose();
            current = undefined;
            if (ui?.kind !== 'popupSelect' || typeof ui.onSelect !== 'function' || typeof ui.options !== 'function') return;
            const modern = ui.searchMode === undefined && typeof ui.searchLabels === 'function';
            if (!modern && ui.searchMode !== 'fuzzy-label') return;
            const team = modern && entries.some(e => e.locale === 'model' &&
              e.children?.[slot + '.teamIcon']?.kind === 'single' && typeof e.component === 'function' &&
              fingerprint(e.component) === teamSignatures[0]);
            const [componentId, optionsId] = team ? teamSignatures : modern ? modernSignatures : signatures;
            if (fingerprint(ui.options) !== optionsId) return;
            const entry = entries.find(e => e.locale === 'model' && typeof e.inject === 'function' &&
              e.children?.[slot + '.label']?.kind === 'single' && e.children?.[slot + '.options']?.kind === 'list' &&
              (!modern || e.children?.[slot + '.pane']?.kind === 'keyed') &&
              typeof e.component === 'function' && fingerprint(e.component) === componentId);
            if (!entry) return;
            const { GroupedModelSelect, css } = team ? teamRenderer() : modern ? modernRenderer() : legacyRenderer();
            const original = entry.component, getOptions = ui.options;
            let active = true, unannounce, unregister, stopWatching, style;
            const dismiss = () => {
              try { commandUi.dismiss?.('model'); } catch { /* The command service may already be disposed. */ }
            };
            const listeners = new Set();
            const subscribe = fn => { listeners.add(fn); return () => listeners.delete(fn); };
            let enabled = pixelGrouping();
            function refresh() {
              const next = pixelGrouping();
              if (next === enabled) return;
              enabled = next;
              dismiss();
              for (const fn of listeners) fn();
            }
            class Boundary extends react.Component {
              state = { failed: false };
              static getDerivedStateFromError() { return { failed: true }; }
              render() {
                const input = this.props.input;
                if (this.state.failed) return react_jsx_runtime.jsx(original, input);
                const t = (key, ...args) => key.startsWith('pixel.source.') ? source(key) : input.t(key, ...args);
                return react_jsx_runtime.jsx(GroupedModelSelect, { ...input, t });
              }
            }
            function menu(props) {
              const enabled = react.useSyncExternalStore(subscribe, pixelGrouping, () => false);
              return active && enabled ? react_jsx_runtime.jsx(Boundary, { input: props }) : react_jsx_runtime.jsx(original, props);
            }
            async function options(...args) {
              const rows = await getOptions.apply(this, args);
              if (active && pixelGrouping()) {
                try { return projectOptions(rows, source); } catch { /* Keep the original result. */ }
              }
              return rows;
            }
            function dispose() {
              active = false;
              if (entry.component === menu) entry.component = original;
              if (ui.options === options) ui.options = getOptions;
              style?.remove();
              stopWatching?.();
              if (unannounce) dismiss();
              unannounce?.();
              unregister?.();
            }
            current = { entry, ui, menu, options, dispose };
            entry.component = menu;
            ui.options = options;
            if (entry.component !== menu || ui.options !== options) throw Error('Read-only selector');
            if (typeof document !== 'undefined') {
              style = document.createElement('style');
              style.dataset.plugin = ns;
              style.dataset.pluginCss = ns + '/ModelSelect.module.css';
              style.textContent = css;
              document.head.appendChild(style);
            }
            stopWatching = watchPixelGrouping(refresh);
            unregister = ctx.locale.register(ns, words);
            unannounce = announceSelector();
          } catch {
            current?.dispose();
            current = undefined;
          }
        }
        const unsubscribe = slots.subscribe(slot, sync);
        sync();
        return () => { stopped = true; unsubscribe(); current?.dispose(); };
      }, 'Pixel selector: reversible presentation');
    }
