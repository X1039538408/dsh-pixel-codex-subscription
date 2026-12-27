/* Derived from @deepseek-ai/dsh-client-ui-model-selection@0.2.2-rc.5, @deepseek-ai/dsh-client-ui-model-selection@0.3.0-rc.1 and @deepseek-ai/dsh-client-ui-model-selection@0.4.0-rc.1; see LICENSE. */
window.__ModuleLoader__.load({
  id: `dsh-pixel-v1-selector`,
  factory: (require) => {
    const react = require('react');
    const react_jsx_runtime = require('react/jsx-runtime');
    function groupChoices(groups, providerName, sourceLabel) {
  const pixelSources = new Map([
    ['pixel-codex', 'native'],
    ['pixel-codex-subscription', 'subscription'],
    ['pixel-api', 'api'],
  ]);
  const ids = new Map();
  const names = new Map();
  const nameKey = model => model.name.trim().toLowerCase();
  const record = (index, key, provider) => {
    if (!index.has(key)) index.set(key, new Set());
    index.get(key).add(provider);
  };
  for (const group of groups) {
    if (!pixelSources.has(group.id)) continue;
    for (const model of group.models) {
      record(ids, model.id, group.id);
      record(names, nameKey(model), group.id);
    }
  }
  const result = [];
  const pixel = { key: 'family/pixel', label: 'Pixel', rows: [] };
  for (const group of groups) {
    if (group.models.length === 0) continue;
    const provider = { id: group.id, name: providerName(group) };
    const source = pixelSources.get(group.id);
    const display = source === undefined
      ? { key: `provider/${group.id}`, label: provider.name, rows: [] }
      : pixel;
    if (display.rows.length === 0) result.push(display);
    for (const model of group.models) {
      const duplicate = source !== undefined &&
        (ids.get(model.id).size > 1 || names.get(nameKey(model)).size > 1);
      const prefix = duplicate ? `${sourceLabel(source)}: ` : '';
      display.rows.push({ provider, model, name: prefix + model.name, prefix });
    }
  }
  return result;
}
    function legacyRenderer() {
    let _deepseek_ai_dsh_client_ui_primitives = require("@deepseek-ai/dsh-client-ui-primitives");
    let react_jsx_runtime = require("react/jsx-runtime");
    let react = require("react");
    let react_dom = require("react-dom");
    function r(e) {
      var t,
        f,
        n = ``;
      if (`string` == typeof e || `number` == typeof e) n += e;
      else if (`object` == typeof e)
        if (Array.isArray(e)) {
          var o = e.length;
          for (t = 0; t < o; t++)
            e[t] && (f = r(e[t])) && (n && (n += ` `), (n += f));
        } else for (f in e) e[f] && (n && (n += ` `), (n += f));
      return n;
    }
    function clsx() {
      for (var e, t, f = 0, n = ``, o = arguments.length; f < o; f++)
        (e = arguments[f]) && (t = r(e)) && (n && (n += ` `), (n += t));
      return n;
    }
    const css = `._pixelV1Selector_root{min-width:0;position:relative}._pixelV1Selector_trigger{anchor-name:var(--dsh-model-anchor);border-radius:var(--dsw-radius-sm);min-width:0;max-width:360px;height:28px;color:var(--dsw-alias-label-secondary);cursor:pointer;background:0 0;border:none;outline:none;align-items:center;gap:4px;padding:0 4px 0 8px;font-size:13px;font-weight:400;line-height:20px;display:flex}@media (hover:hover){._pixelV1Selector_trigger:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}}._pixelV1Selector_trigger:focus-visible:not([data-selection-focus]){box-shadow:0 0 0 2px var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary))}._pixelV1Selector_trigger:disabled{color:var(--dsw-alias-label-dimmed);cursor:default}._pixelV1Selector_triggerLabel{text-overflow:ellipsis;white-space:nowrap;min-width:0;overflow:hidden}._pixelV1Selector_triggerEffort{text-overflow:ellipsis;white-space:nowrap;min-width:0;color:var(--dsw-alias-label-caption);flex-shrink:1000;overflow:hidden}._pixelV1Selector_triggerIcon{display:var(--dsh-composer-model-icon-display,none);flex:none}._pixelV1Selector_triggerLabel,._pixelV1Selector_triggerEffort{display:var(--dsh-composer-model-text-display,block)}._pixelV1Selector_chevron{color:var(--dsw-alias-label-caption);flex:none;transition:transform .12s}._pixelV1Selector_chevronOpen{transform:rotate(180deg)}._pixelV1Selector_menu{box-sizing:border-box;position-anchor:var(--dsh-model-anchor);top:max(12px, var(--dsh-frame-overlay-top,12px));left:12px;right:anchor(right);bottom:calc(anchor(top) + 8px);z-index:1100;--dsw-elevation-stroke-color:var(--dsw-alias-border-l1);width:fit-content;min-width:min(240px,100vw - 24px);max-width:min(420px,100vw - 24px);height:fit-content;max-height:min(360px,100dvh - 96px);box-shadow:var(--dsw-elevation-prominent);color:var(--dsw-alias-label-primary);--dsh-scrollbar-thumb:var(--dsw-alias-scrollbar-bg-l2);--dsh-scrollbar-thumb-hover:var(--dsw-alias-scrollbar-hover-l2);border:0;flex-direction:column;place-self:safe end;margin:0;padding:4px;display:flex;position:fixed;overflow:hidden}._pixelV1Selector_status,._pixelV1Selector_empty{color:var(--dsw-alias-label-tertiary);padding:8px;font-size:12px;line-height:18px}._pixelV1Selector_error,._pixelV1Selector_warning{border-radius:var(--dsw-radius-md);background:var(--dsw-alias-interactive-bg-hover-danger);color:var(--dsw-alias-state-error-primary);justify-content:space-between;align-items:flex-start;gap:6px;margin-bottom:3px;padding:6px 7px;font-size:11px;line-height:16px;display:flex}._pixelV1Selector_warning{background:var(--dsw-alias-bg-module-platform);color:var(--dsw-alias-state-warn-label)}._pixelV1Selector_retry{color:inherit;font:inherit;cursor:pointer;background:0 0;border:none;flex:none;padding:0;font-weight:600}._pixelV1Selector_searchRow{flex-shrink:0;margin:2px 0 3px;position:relative}._pixelV1Selector_searchRow ._pixelV1Selector_search{border-radius:var(--dsw-radius-md);background:0 0;border:0 solid #0000;height:auto;padding:5px 7px;display:flex}._pixelV1Selector_searchRow ._pixelV1Selector_searchWithQuery{padding-right:34px}._pixelV1Selector_searchClear{corner-shape:round;width:24px;height:24px;color:var(--dsw-alias-label-secondary);cursor:pointer;background:0 0;border:none;border-radius:50%;justify-content:center;align-items:center;padding:0;display:inline-flex;position:absolute;top:50%;right:4px;transform:translateY(-50%)}._pixelV1Selector_searchClear:focus-visible{background:var(--dsw-alias-interactive-bg-hover);outline:none}@media (hover:hover){._pixelV1Selector_searchClear:hover{background:var(--dsw-alias-interactive-bg-hover);outline:none}}._pixelV1Selector_searchRow ._pixelV1Selector_search:focus-within{border-color:#0000}._pixelV1Selector_searchRow ._pixelV1Selector_search input{padding:0;font-size:12px;line-height:normal}@media (pointer:coarse){._pixelV1Selector_searchRow ._pixelV1Selector_search input{font-size:16px}}._pixelV1Selector_searchRow ._pixelV1Selector_search input::placeholder{color:var(--dsw-alias-label-caption)}._pixelV1Selector_groups:not([hidden]){min-height:0;overflow:hidden auto}._pixelV1Selector_option{box-sizing:border-box;border-radius:var(--dsw-radius-md);width:auto;min-width:100%;min-height:34px;color:inherit;text-align:left;cursor:pointer;background:0 0;border:none;outline:none;align-items:center;gap:6px;padding:5px 7px;display:flex}._pixelV1Selector_option:focus-visible,._pixelV1Selector_optionActive:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}._pixelV1Selector_modelOption{max-width:100%}@media (hover:hover){._pixelV1Selector_option:not(._pixelV1Selector_modelOption):hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}}._pixelV1Selector_selected{background:0 0}._pixelV1Selector_option:disabled{color:var(--dsw-alias-label-dimmed);cursor:default}._pixelV1Selector_optionCopy{flex-direction:column;flex:1;min-width:0;display:flex}._pixelV1Selector_modelName{color:inherit;text-overflow:ellipsis;white-space:nowrap;font-size:13px;font-weight:400;line-height:18px;overflow:hidden}._pixelV1Selector_badgedName{vertical-align:baseline;white-space:nowrap;align-items:center;gap:4px;max-width:100%;display:inline-flex}._pixelV1Selector_badgedNameText{text-overflow:ellipsis;min-width:0;overflow:hidden}._pixelV1Selector_badge{flex:none}._pixelV1Selector_check{color:var(--dsw-alias-label-primary);flex:0 0 14px;place-items:center;display:grid}._pixelV1Selector_check svg{width:14px;height:14px}._pixelV1Selector_cell{box-sizing:border-box;border-radius:var(--dsw-radius-md);width:auto;min-width:100%;height:34px;color:var(--dsw-alias-label-primary);cursor:pointer;text-align:left;background:0 0;border:none;outline:none;align-items:center;gap:6px;padding:0 8px;font-size:13px;line-height:20px;display:flex}._pixelV1Selector_cell:focus-visible{background:var(--dsw-alias-interactive-bg-hover)}@media (hover:hover){._pixelV1Selector_cell:hover{background:var(--dsw-alias-interactive-bg-hover)}}._pixelV1Selector_cellLabel{white-space:nowrap;flex:none}._pixelV1Selector_cellValue{text-overflow:ellipsis;white-space:nowrap;text-align:right;min-width:0;color:var(--dsw-alias-label-tertiary);flex:auto;overflow:hidden}._pixelV1Selector_cellChevron{width:12px;height:12px;color:var(--dsw-alias-menu-icon);flex:none}`;
    var ModelSelect_module_css_default = {
      badge: `_pixelV1Selector_badge`,
      badgedName: `_pixelV1Selector_badgedName`,
      badgedNameText: `_pixelV1Selector_badgedNameText`,
      cell: `_pixelV1Selector_cell`,
      cellChevron: `_pixelV1Selector_cellChevron`,
      cellLabel: `_pixelV1Selector_cellLabel`,
      cellValue: `_pixelV1Selector_cellValue`,
      check: `_pixelV1Selector_check`,
      chevron: `_pixelV1Selector_chevron`,
      chevronOpen: `_pixelV1Selector_chevronOpen`,
      empty: `_pixelV1Selector_empty`,
      error: `_pixelV1Selector_error`,
      groups: `_pixelV1Selector_groups`,
      menu: `_pixelV1Selector_menu`,
      modelName: `_pixelV1Selector_modelName`,
      modelOption: `_pixelV1Selector_modelOption`,
      option: `_pixelV1Selector_option`,
      optionActive: `_pixelV1Selector_optionActive`,
      optionCopy: `_pixelV1Selector_optionCopy`,
      retry: `_pixelV1Selector_retry`,
      root: `_pixelV1Selector_root`,
      search: `_pixelV1Selector_search`,
      searchClear: `_pixelV1Selector_searchClear`,
      searchRow: `_pixelV1Selector_searchRow`,
      searchWithQuery: `_pixelV1Selector_searchWithQuery`,
      selected: `_pixelV1Selector_selected`,
      status: `_pixelV1Selector_status`,
      trigger: `_pixelV1Selector_trigger`,
      triggerEffort: `_pixelV1Selector_triggerEffort`,
      triggerIcon: `_pixelV1Selector_triggerIcon`,
      triggerLabel: `_pixelV1Selector_triggerLabel`,
      warning: `_pixelV1Selector_warning`,
    };
    function orderModelProviders(groups) {
      return groups.toSorted(
        (left, right) =>
          (left.id === `deepseek-account`
            ? 0
            : left.id === `deepseek-official`
              ? 1
              : 2) -
          (right.id === `deepseek-account`
            ? 0
            : right.id === `deepseek-official`
              ? 1
              : 2),
      );
    }
    function GroupedModelSelect({
      locked,
      available,
      directory,
      load,
      select,
      resolveText,
      t,
      renderSlot,
    }) {
      const state = (0, react.useSyncExternalStore)(
        (fn) => directory.subscribe(fn),
        () => directory.getSnapshot(),
      );
      const [open, setOpen] = (0, react.useState)(false);
      const [pane, setPane] = (0, react.useState)(`root`);
      const [query, setQuery] = (0, react.useState)(``);
      const [highlightedIndex, setHighlightedIndex] = (0, react.useState)(null);
      const [selectionFocus, setSelectionFocus] = (0, react.useState)(false);
      const lastActionRef = (0, react.useRef)(`load`);
      const [toast, setToast] = (0, react.useState)(null);
      const toastSeq = (0, react.useRef)(0);
      const rootRef = (0, react.useRef)(null);
      const triggerRef = (0, react.useRef)(null);
      const searchRef = (0, react.useRef)(null);
      const menuRef = (0, react.useRef)(null);
      const groupsRef = (0, react.useRef)(null);
      const itemRefs = (0, react.useRef)([]);
      const id = (0, react.useId)();
      const anchorStyle = {
        "--dsh-model-anchor": `--dsh-model-${id.replaceAll(`:`, ``)}`,
      };
      const accountProviderName = t(`provider.account`);
      const groups = (0, react.useMemo)(
        () =>
          orderModelProviders(state.groups).map((group) => ({
            ...group,
            provider: {
              id: group.id,
              name:
                group.id === `deepseek-account`
                  ? accountProviderName
                  : group.name,
            },
          })),
        [state.groups, accountProviderName],
      );
      const choices = (0, react.useMemo)(
        () =>
          groups.flatMap((group) =>
            group.models.map((model) => ({
              group,
              model,
              selection: {
                provider: group.id,
                model: model.id,
                ...(model.reasoning?.defaultEffort === void 0
                  ? {}
                  : { reasoningEffort: model.reasoning.defaultEffort }),
              },
            })),
          ),
        [groups],
      );
      const showSearch = choices.length > 4;
      const displayGroups = (0, react.useMemo)(() => groupChoices(
        groups, group => group.provider.name, source => t('pixel.source.' + source),
      ), [groups, t]);
      const filteredGroups = (0, react.useMemo)(() => displayGroups.map(group => ({
        ...group, rows: (0, _deepseek_ai_dsh_client_ui_primitives.rankByName)(group.rows, showSearch ? query.trim() : ''),
      })).filter(group => group.rows.length > 0), [displayGroups, showSearch, query]);
      const visibleModels = (0, react.useMemo)(() => filteredGroups.flatMap(group =>
        group.rows.map(({ provider, model }) => ({ provider: provider.id, model: model.id })),
      ), [filteredGroups]);
      const currentVisibleIndex = visibleModels.findIndex(
        (model) =>
          model.provider === state.current?.provider &&
          model.model === state.current.model,
      );
      const activeModelIndex = Math.min(
        highlightedIndex ?? Math.max(0, currentVisibleIndex),
        visibleModels.length - 1,
      );
      const currentChoice =
        choices[
          state.current === null
            ? -1
            : choices.findIndex(
                (c) =>
                  c.selection.provider === state.current?.provider &&
                  c.selection.model === state.current.model,
              )
        ];
      const reasoning = currentChoice?.model.reasoning;
      const effectiveEffort =
        state.current?.reasoningEffort ?? reasoning?.defaultEffort;
      const effortLabel =
        currentChoice === void 0
          ? void 0
          : reasoning === void 0
            ? state.retainedEffort
            : effectiveEffort === void 0
              ? t(`effort.providerDefault`)
              : (reasoning.efforts.find((level) => level.id === effectiveEffort)
                  ?.name ?? effectiveEffort);
      const effortChoices = (0, react.useMemo)(
        () =>
          reasoning === void 0
            ? []
            : [
                ...(reasoning.defaultEffort === void 0
                  ? [
                      {
                        key: `provider-default`,
                        effort: void 0,
                        label: t(`effort.providerDefault`),
                      },
                    ]
                  : []),
                ...reasoning.efforts.map((effort) => ({
                  key: `effort:${effort.id}`,
                  effort: effort.id,
                  label: effort.name,
                })),
              ],
        [reasoning, t],
      );
      const { pending } = state;
      const busy = pending !== null;
      const reload = () => {
        lastActionRef.current = `load`;
        load();
      };
      (0, react.useEffect)(() => {
        if (!open) return;
        const closeOutside = (event) => {
          if (rootRef.current?.contains(event.target) === true) return;
          if (menuRef.current?.contains(event.target) === true) return;
          setOpen(false);
        };
        document.addEventListener(`mousedown`, closeOutside);
        return () => {
          document.removeEventListener(`mousedown`, closeOutside);
        };
      }, [open]);
      (0, react.useLayoutEffect)(() => {
        if (!showSearch) {
          setQuery(``);
          setHighlightedIndex(null);
        }
      }, [showSearch]);
      const paneFocus = (0, react.useRef)(null);
      const previousShowSearch = (0, react.useRef)(showSearch);
      (0, react.useEffect)(() => {
        const changedSearchMode = previousShowSearch.current !== showSearch;
        previousShowSearch.current = showSearch;
        const intent =
          paneFocus.current ??
          (changedSearchMode && pane === `model` ? `drill` : null);
        paneFocus.current = null;
        if (!open || intent === null) return;
        if (intent === `drill`) {
          if (
            pane === `model` &&
            showSearch &&
            !(0, _deepseek_ai_dsh_client_ui_primitives.isMobileDevice)()
          ) {
            searchRef.current?.focus();
            return;
          }
          (
            menuRef.current?.querySelector(
              `[role="menuitemradio"][aria-checked="true"]:not([disabled])`,
            ) ??
            itemRefs.current.find((item) => item !== null && !item.disabled) ??
            triggerRef.current
          )?.focus();
          return;
        }
        const cell = itemRefs.current[intent === `effort` ? 1 : 0];
        (cell !== null && cell !== void 0 && !cell.disabled
          ? cell
          : triggerRef.current
        )?.focus();
      }, [open, pane, showSearch]);
      (0, react.useEffect)(() => {
        const viewport = groupsRef.current;
        if (viewport === null) return;
        return (0,
        _deepseek_ai_dsh_client_ui_primitives.observeStickyMenuGroups)(
          viewport,
        );
      }, [available, open, pane, filteredGroups]);
      (0, react.useLayoutEffect)(() => {
        if (open && pane === `model` && activeModelIndex >= 0)
          itemRefs.current[activeModelIndex]?.scrollIntoView({
            block: `nearest`,
          });
      }, [open, pane, activeModelIndex, visibleModels]);
      if (!available) return null;
      const show = () => {
        setSelectionFocus(false);
        triggerRef.current?.focus();
        setQuery(``);
        setHighlightedIndex(null);
        if (currentChoice === void 0) paneFocus.current = `drill`;
        setPane(currentChoice === void 0 ? `model` : `root`);
        setOpen(true);
        reload();
      };
      const changeQuery = (next) => {
        setQuery(next);
        setHighlightedIndex(0);
      };
      const close = (restoreFocus = false) => {
        setOpen(false);
        setPane(`root`);
        if (restoreFocus)
          queueMicrotask(() => {
            triggerRef.current?.focus();
          });
      };
      const closeAfterSelection = () => {
        setSelectionFocus(true);
        close(true);
      };
      const drill = (next) => {
        setQuery(``);
        setHighlightedIndex(null);
        paneFocus.current = `drill`;
        setPane(next);
      };
      const back = (from) => {
        paneFocus.current = from;
        setPane(`root`);
      };
      const moveFocus = (offset) => {
        const items = Array.from(
          menuRef.current?.querySelectorAll(
            `button[role="menuitem"]:not([disabled]), button[role="menuitemradio"]:not([disabled]), button[role="switch"]:not([disabled])`,
          ) ?? [],
        );
        if (items.length === 0) return;
        const active = items.findIndex(
          (item) => item === document.activeElement,
        );
        items[
          active === -1
            ? offset > 0
              ? 0
              : items.length - 1
            : (active + offset + items.length) % items.length
        ]?.focus();
      };
      const onRootKeyDown = (event) => {
        if (event.nativeEvent.isComposing) return;
        if (event.key === `Escape` && open) {
          event.preventDefault();
          if (pane !== `root` && currentChoice !== void 0) back(pane);
          else close(true);
          return;
        }
        if (!open) return;
        if (
          pane === `model` &&
          showSearch &&
          (event.key === `ArrowDown` || event.key === `ArrowUp`)
        ) {
          event.preventDefault();
          if (!busy && visibleModels.length > 0) {
            setHighlightedIndex(
              (activeModelIndex +
                (event.key === `ArrowDown` ? 1 : -1) +
                visibleModels.length) %
                visibleModels.length,
            );
            searchRef.current?.focus();
          }
          return;
        }
        if (
          pane === `model` &&
          showSearch &&
          event.target instanceof HTMLInputElement &&
          (event.key === `Enter` || (event.key === `Tab` && !event.shiftKey))
        ) {
          if (event.key === `Tab` && visibleModels.length === 0) return;
          event.preventDefault();
          const highlighted = visibleModels[activeModelIndex];
          if (!busy && highlighted !== void 0) choose(highlighted);
          return;
        }
        if (event.key === `Tab`) {
          if (event.shiftKey) {
            event.preventDefault();
            if (pane !== `root` && currentChoice !== void 0) back(pane);
            else close(true);
            return;
          }
          const focused = document.activeElement;
          const rows = Array.from(
            menuRef.current?.querySelectorAll(
              `button[role="menuitem"]:not([disabled]), button[role="menuitemradio"]:not([disabled]), button[role="switch"]:not([disabled])`,
            ) ?? [],
          );
          if (focused instanceof HTMLButtonElement && rows.includes(focused)) {
            event.preventDefault();
            focused.click();
            return;
          }
          if (focused !== triggerRef.current) return;
          event.preventDefault();
          if (pane === `model` && showSearch) {
            setHighlightedIndex(null);
            searchRef.current?.focus();
            return;
          }
          (
            menuRef.current?.querySelector(
              `[role="menuitemradio"][aria-checked="true"]:not([disabled])`,
            ) ?? rows.find((item) => !item.disabled)
          )?.focus();
          return;
        }
        if (event.key === `ArrowDown` || event.key === `ArrowUp`) {
          event.preventDefault();
          moveFocus(event.key === `ArrowDown` ? 1 : -1);
        }
      };
      const onBlur = (event) => {
        if (
          event.relatedTarget instanceof Node &&
          (rootRef.current?.contains(event.relatedTarget) === true ||
            menuRef.current?.contains(event.relatedTarget) === true)
        )
          return;
        close();
      };
      const settleSelection = (result) => {
        if (result === void 0) return;
        if (result.ok) {
          if (rootRef.current !== null) closeAfterSelection();
          return;
        }
        const { error } = result;
        toastSeq.current += 1;
        setToast({
          seq: toastSeq.current,
          text:
            error.code === `session/writer-held`
              ? t(`error.sessionInUse`)
              : t(`error.action`, {
                  message: `${error.code}: ${error.message}`,
                }),
        });
      };
      const submit = (selection) => {
        lastActionRef.current = `select`;
        setSelectionFocus(true);
        triggerRef.current?.focus();
        select(selection).then(settleSelection);
      };
      const choose = (selection) => {
        if (
          state.current?.provider === selection.provider &&
          state.current.model === selection.model
        ) {
          closeAfterSelection();
          return;
        }
        submit(selection);
      };
      const chooseEffort = (effort) => {
        if (state.current === null) return;
        if (effectiveEffort === effort) {
          closeAfterSelection();
          return;
        }
        submit({
          provider: state.current.provider,
          model: state.current.model,
          ...(effort === void 0 ? {} : { reasoningEffort: effort }),
        });
      };
      const currentDisplay = displayGroups.flatMap(group => group.rows).find(({ provider, model }) =>
        provider.id === state.current?.provider && model.id === state.current.model,
      );
      const waiting = currentChoice === void 0 && state.status === `loading`;
      const modelLabel = waiting
        ? t(`trigger.loading`)
        : (currentDisplay?.name ?? t(`trigger.fallback`));
      const triggerLabel =
        effortLabel === void 0 ? modelLabel : `${modelLabel} · ${effortLabel}`;
      const triggerAria = waiting
        ? t(`trigger.loading`)
        : currentChoice === void 0
          ? t(`trigger.selectAria`)
          : effortLabel === void 0
            ? t(`trigger.aria`, { model: modelLabel })
            : t(`trigger.ariaEffort`, {
                model: modelLabel,
                effort: effortLabel,
              });
      const renderModelLabel = (provider, model, placement, selected) =>
        (0, react_jsx_runtime.jsxs)(`span`, {
          "data-provider-id": provider.id,
          "data-model-id": model.id,
          children: [placement === `option` ? null : currentDisplay?.prefix, renderSlot(
            `conversation.input.model.label`,
            { provider, model, placement, selected },
            {
              fallback:
                model.badge === void 0
                  ? model.name
                  : (0, react_jsx_runtime.jsxs)(`span`, {
                      className: ModelSelect_module_css_default.badgedName,
                      children: [
                        placement === `trigger`
                          ? (0, react_jsx_runtime.jsxs)(
                              react_jsx_runtime.Fragment,
                              {
                                children: [
                                  (0, react_jsx_runtime.jsx)(
                                    _deepseek_ai_dsh_client_ui_primitives.Tag,
                                    {
                                      className:
                                        ModelSelect_module_css_default.badge,
                                      tone: model.badge.tone,
                                      children: resolveText(model.badge.text),
                                    },
                                  ),
                                  ` `,
                                ],
                              },
                            )
                          : null,
                        (0, react_jsx_runtime.jsx)(`span`, {
                          className:
                            ModelSelect_module_css_default.badgedNameText,
                          children: model.name,
                        }),
                        placement === `trigger`
                          ? null
                          : (0, react_jsx_runtime.jsxs)(
                              react_jsx_runtime.Fragment,
                              {
                                children: [
                                  ` `,
                                  (0, react_jsx_runtime.jsx)(
                                    _deepseek_ai_dsh_client_ui_primitives.Tag,
                                    {
                                      className:
                                        ModelSelect_module_css_default.badge,
                                      tone: model.badge.tone,
                                      children: resolveText(model.badge.text),
                                    },
                                  ),
                                ],
                              },
                            ),
                      ],
                    }),
            },
          )],
        });
      let itemIndex = 0;
      let modelIndex = 0;
      const itemRef = () => {
        const at = itemIndex++;
        return (node) => {
          itemRefs.current[at] = node;
        };
      };
      return (0, react_jsx_runtime.jsxs)(`div`, {
        ref: rootRef,
        className: ModelSelect_module_css_default.root,
        onKeyDown: onRootKeyDown,
        onBlur,
        onMouseDown: (event) => {
          if (
            event.target instanceof Element &&
            event.target.closest(`button`) !== null
          )
            event.preventDefault();
        },
        children: [
          (0, react_jsx_runtime.jsxs)(`button`, {
            ref: triggerRef,
            type: `button`,
            className: ModelSelect_module_css_default.trigger,
            style: anchorStyle,
            "aria-label": triggerAria,
            "aria-haspopup": `menu`,
            "aria-expanded": open,
            "aria-controls": open ? `${id}-menu` : void 0,
            title: triggerLabel,
            "aria-busy": busy,
            "data-selection-focus": selectionFocus ? `` : void 0,
            onBlur: () => {
              setSelectionFocus(false);
            },
            disabled: locked,
            onClick: () => {
              if (open) close(true);
              else show();
            },
            children: [
              (0, react_jsx_runtime.jsx)(
                _deepseek_ai_dsh_client_ui_primitives.IconDataOutlineRegular,
                {
                  className: ModelSelect_module_css_default.triggerIcon,
                  size: 16,
                },
              ),
              (0, react_jsx_runtime.jsx)(`span`, {
                className: ModelSelect_module_css_default.triggerLabel,
                children:
                  currentChoice === void 0
                    ? modelLabel
                    : renderModelLabel(
                        currentChoice.group.provider,
                        currentChoice.model,
                        `trigger`,
                        true,
                      ),
              }),
              effortLabel !== void 0 &&
                (0, react_jsx_runtime.jsx)(`span`, {
                  className: ModelSelect_module_css_default.triggerEffort,
                  children: effortLabel,
                }),
              busy
                ? (0, react_jsx_runtime.jsx)(
                    _deepseek_ai_dsh_client_ui_primitives.StateDot,
                    { state: `ongoing` },
                  )
                : (0, react_jsx_runtime.jsx)(
                    _deepseek_ai_dsh_client_ui_primitives.IconChevronDownOutlineRegular,
                    {
                      className: clsx(
                        ModelSelect_module_css_default.chevron,
                        open && ModelSelect_module_css_default.chevronOpen,
                      ),
                    },
                  ),
            ],
          }),
          open &&
            (0, react_dom.createPortal)(
              (0, react_jsx_runtime.jsxs)(
                _deepseek_ai_dsh_client_ui_primitives.MenuSurface,
                {
                  ref: menuRef,
                  id: `${id}-menu`,
                  className: ModelSelect_module_css_default.menu,
                  style: anchorStyle,
                  role: pane === `model` ? `group` : `menu`,
                  "aria-label": t(`menu.aria`),
                  "aria-busy": state.status === `loading` || busy,
                  children: [
                    pane === `root` &&
                      (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, {
                        children: [
                          (0, react_jsx_runtime.jsxs)(`button`, {
                            ref: itemRef(),
                            type: `button`,
                            role: `menuitem`,
                            className: ModelSelect_module_css_default.cell,
                            onClick: () => {
                              drill(`model`);
                            },
                            children: [
                              (0, react_jsx_runtime.jsx)(`span`, {
                                className:
                                  ModelSelect_module_css_default.cellLabel,
                                children: t(`menu.model`),
                              }),
                              (0, react_jsx_runtime.jsx)(`span`, {
                                className:
                                  ModelSelect_module_css_default.cellValue,
                                children:
                                  currentChoice === void 0
                                    ? modelLabel
                                    : renderModelLabel(
                                        currentChoice.group.provider,
                                        currentChoice.model,
                                        `menu`,
                                        true,
                                      ),
                              }),
                              (0, react_jsx_runtime.jsx)(
                                _deepseek_ai_dsh_client_ui_primitives.IconChevronRightOutlineRegular,
                                {
                                  className:
                                    ModelSelect_module_css_default.cellChevron,
                                },
                              ),
                            ],
                          }),
                          reasoning !== void 0 &&
                            (0, react_jsx_runtime.jsxs)(`button`, {
                              ref: itemRef(),
                              type: `button`,
                              role: `menuitem`,
                              className: ModelSelect_module_css_default.cell,
                              onClick: () => {
                                drill(`effort`);
                              },
                              children: [
                                (0, react_jsx_runtime.jsx)(`span`, {
                                  className:
                                    ModelSelect_module_css_default.cellLabel,
                                  children: t(`menu.effort`),
                                }),
                                (0, react_jsx_runtime.jsx)(`span`, {
                                  className:
                                    ModelSelect_module_css_default.cellValue,
                                  children: effortLabel,
                                }),
                                (0, react_jsx_runtime.jsx)(
                                  _deepseek_ai_dsh_client_ui_primitives.IconChevronRightOutlineRegular,
                                  {
                                    className:
                                      ModelSelect_module_css_default.cellChevron,
                                  },
                                ),
                              ],
                            }),
                          renderSlot(`conversation.input.model.options`, {
                            locked: locked || busy,
                            dismiss: () => {
                              close();
                              triggerRef.current?.focus();
                            },
                            reportFailure: (message) => {
                              setToast({
                                seq: ++toastSeq.current,
                                text: message,
                              });
                            },
                          }),
                        ],
                      }),
                    pane === `model` &&
                      (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, {
                        children: [
                          showSearch &&
                            (0, react_jsx_runtime.jsxs)(`div`, {
                              className:
                                ModelSelect_module_css_default.searchRow,
                              children: [
                                (0, react_jsx_runtime.jsx)(
                                  _deepseek_ai_dsh_client_ui_primitives.Input,
                                  {
                                    ref: searchRef,
                                    className: clsx(
                                      ModelSelect_module_css_default.search,
                                      query !== `` &&
                                        ModelSelect_module_css_default.searchWithQuery,
                                    ),
                                    type: `text`,
                                    role: `searchbox`,
                                    "aria-label": t(`search.placeholder`),
                                    "aria-controls": `${id}-models`,
                                    "aria-activedescendant":
                                      activeModelIndex < 0
                                        ? void 0
                                        : `${id}-model-${activeModelIndex}`,
                                    placeholder: t(`search.placeholder`),
                                    value: query,
                                    readOnly: busy,
                                    onChange: (event) => {
                                      changeQuery(event.target.value);
                                    },
                                  },
                                ),
                                query !== `` &&
                                  (0, react_jsx_runtime.jsx)(`button`, {
                                    type: `button`,
                                    className:
                                      ModelSelect_module_css_default.searchClear,
                                    "aria-label": t(`search.clear`),
                                    disabled: busy,
                                    onClick: () => {
                                      changeQuery(``);
                                      searchRef.current?.focus();
                                    },
                                    children: (0, react_jsx_runtime.jsx)(
                                      _deepseek_ai_dsh_client_ui_primitives.IconCloseFillRegular,
                                      {},
                                    ),
                                  }),
                              ],
                            }),
                          state.status === `loading` &&
                            (0, react_jsx_runtime.jsx)(`div`, {
                              className: ModelSelect_module_css_default.status,
                              children: t(`status.loading`),
                            }),
                          state.error !== null &&
                            lastActionRef.current === `load` &&
                            (0, react_jsx_runtime.jsxs)(`div`, {
                              className: ModelSelect_module_css_default.error,
                              children: [
                                (0, react_jsx_runtime.jsx)(`span`, {
                                  children: t(`error.action`, {
                                    message: state.error,
                                  }),
                                }),
                                (0, react_jsx_runtime.jsx)(`button`, {
                                  type: `button`,
                                  className:
                                    ModelSelect_module_css_default.retry,
                                  onClick: reload,
                                  children: t(`retry`),
                                }),
                              ],
                            }),
                          state.failures.map((failure) =>
                            (0, react_jsx_runtime.jsxs)(
                              `div`,
                              {
                                className:
                                  ModelSelect_module_css_default.warning,
                                children: [
                                  (0, react_jsx_runtime.jsx)(`span`, {
                                    children: t(`warning.groupLoad`, {
                                      name:
                                        failure.id === `deepseek-account`
                                          ? t(`provider.account`)
                                          : failure.name,
                                      message: failure.message,
                                    }),
                                  }),
                                  (0, react_jsx_runtime.jsx)(`button`, {
                                    type: `button`,
                                    className:
                                      ModelSelect_module_css_default.retry,
                                    onClick: reload,
                                    children: t(`retry`),
                                  }),
                                ],
                              },
                              failure.id,
                            ),
                          ),
                          (0, react_jsx_runtime.jsx)(`div`, {
                            ref: groupsRef,
                            id: `${id}-models`,
                            className: clsx(
                              ModelSelect_module_css_default.groups,
                              `scrollable`,
                            ),
                            role: `menu`,
                            "aria-label": t(`menu.model`),
                            hidden: filteredGroups.length === 0,
                            children: filteredGroups.map((group) => {
                              return (0, react_jsx_runtime.jsx)(
                                _deepseek_ai_dsh_client_ui_primitives.MenuGroup,
                                {
                                  label: group.label,
                                  children: group.rows.map(({ provider, model, name, prefix }) => {
                                    const index = modelIndex++;
                                    const selected =
                                      state.current?.provider === provider.id &&
                                      state.current.model === model.id;
                                    return (0, react_jsx_runtime.jsxs)(
                                      `button`,
                                      {
                                        ref: itemRef(),
                                        type: `button`,
                                        role: `menuitemradio`,
                                        "aria-checked": selected,
                                        id: `${id}-model-${index}`,
                                        tabIndex: showSearch ? -1 : 0,
                                        onFocus: () => {
                                          setHighlightedIndex(index);
                                        },
                                        "data-highlighted":
                                          index === activeModelIndex
                                            ? ``
                                            : void 0,
                                        className: clsx(
                                          ModelSelect_module_css_default.option,
                                          ModelSelect_module_css_default.modelOption,
                                          selected &&
                                            ModelSelect_module_css_default.selected,
                                          index === activeModelIndex &&
                                            ModelSelect_module_css_default.optionActive,
                                        ),
                                        onMouseMove:
                                          busy || index === activeModelIndex
                                            ? void 0
                                            : () => {
                                                if (showSearch)
                                                  setHighlightedIndex(index);
                                                else
                                                  itemRefs.current[
                                                    index
                                                  ]?.focus();
                                              },
                                        title: name,
                                        disabled: busy,
                                        onClick: () => {
                                          choose({
                                            provider: provider.id,
                                            model: model.id,
                                          });
                                        },
                                        children: [
                                          (0, react_jsx_runtime.jsx)(`span`, {
                                            className:
                                              ModelSelect_module_css_default.optionCopy,
                                            children: (0, react_jsx_runtime.jsxs)(`span`, {
                                              className:
                                                ModelSelect_module_css_default.modelName,
                                              children: [prefix, renderModelLabel(provider, model, `option`, selected)],
                                            }),
                                          }),
                                          (0, react_jsx_runtime.jsx)(`span`, {
                                            className:
                                              ModelSelect_module_css_default.check,
                                            children:
                                              pending?.provider === provider.id &&
                                              pending.model === model.id
                                                ? (0, react_jsx_runtime.jsx)(
                                                    _deepseek_ai_dsh_client_ui_primitives.StateDot,
                                                    { state: `ongoing` },
                                                  )
                                                : selected
                                                  ? (0, react_jsx_runtime.jsx)(
                                                      _deepseek_ai_dsh_client_ui_primitives.IconCheckOutlineRegular,
                                                      {},
                                                    )
                                                  : null,
                                          }),
                                        ],
                                      },
                                      rowId(provider.id, model.id),
                                    );
                                  }),
                                },
                                group.key,
                              );
                            }),
                          }),
                          state.status === `ready` &&
                            filteredGroups.length === 0 &&
                            (0, react_jsx_runtime.jsx)(`div`, {
                              className: ModelSelect_module_css_default.empty,
                              role: `status`,
                              children: t(
                                choices.length === 0
                                  ? `empty.models`
                                  : `search.empty`,
                              ),
                            }),
                        ],
                      }),
                    pane === `effort` &&
                      (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, {
                        children: [
                          state.error !== null &&
                            lastActionRef.current === `load` &&
                            (0, react_jsx_runtime.jsxs)(`div`, {
                              className: ModelSelect_module_css_default.error,
                              children: [
                                (0, react_jsx_runtime.jsx)(`span`, {
                                  children: t(`error.action`, {
                                    message: state.error,
                                  }),
                                }),
                                (0, react_jsx_runtime.jsx)(`button`, {
                                  type: `button`,
                                  className:
                                    ModelSelect_module_css_default.retry,
                                  onClick: reload,
                                  children: t(`action.reload`),
                                }),
                              ],
                            }),
                          (0, react_jsx_runtime.jsx)(`div`, {
                            className: clsx(
                              ModelSelect_module_css_default.groups,
                              `scrollable`,
                            ),
                            children:
                              effortChoices.length === 0
                                ? (0, react_jsx_runtime.jsx)(`div`, {
                                    className:
                                      ModelSelect_module_css_default.empty,
                                    children: t(`empty.efforts`),
                                  })
                                : effortChoices.map((level) =>
                                    (0, react_jsx_runtime.jsxs)(
                                      `button`,
                                      {
                                        ref: itemRef(),
                                        type: `button`,
                                        role: `menuitemradio`,
                                        "aria-checked":
                                          effectiveEffort === level.effort,
                                        className: clsx(
                                          ModelSelect_module_css_default.option,
                                          effectiveEffort === level.effort &&
                                            ModelSelect_module_css_default.selected,
                                        ),
                                        disabled: busy,
                                        onClick: () => {
                                          chooseEffort(level.effort);
                                        },
                                        children: [
                                          (0, react_jsx_runtime.jsx)(`span`, {
                                            className:
                                              ModelSelect_module_css_default.optionCopy,
                                            children: (0,
                                            react_jsx_runtime.jsx)(`span`, {
                                              className:
                                                ModelSelect_module_css_default.modelName,
                                              children: level.label,
                                            }),
                                          }),
                                          (0, react_jsx_runtime.jsx)(`span`, {
                                            className:
                                              ModelSelect_module_css_default.check,
                                            children:
                                              pending !== null &&
                                              pending.provider ===
                                                state.current?.provider &&
                                              pending.model ===
                                                state.current.model &&
                                              pending.reasoningEffort ===
                                                level.effort
                                                ? (0, react_jsx_runtime.jsx)(
                                                    _deepseek_ai_dsh_client_ui_primitives.StateDot,
                                                    { state: `ongoing` },
                                                  )
                                                : effectiveEffort ===
                                                    level.effort
                                                  ? (0, react_jsx_runtime.jsx)(
                                                      _deepseek_ai_dsh_client_ui_primitives.IconCheckOutlineRegular,
                                                      {},
                                                    )
                                                  : null,
                                          }),
                                        ],
                                      },
                                      level.key,
                                    ),
                                  ),
                          }),
                        ],
                      }),
                  ],
                },
              ),
              document.body,
            ),
          toast !== null &&
            (0, react_jsx_runtime.jsx)(
              _deepseek_ai_dsh_client_ui_primitives.Toast,
              {
                text: toast.text,
                icon: (0, react_jsx_runtime.jsx)(
                  _deepseek_ai_dsh_client_ui_primitives.IconWarningOutlineRegular,
                  {},
                ),
                anchor:
                  rootRef.current?.closest(`[data-composer-card]`) ?? null,
                onDone: () => {
                  setToast(null);
                },
              },
              toast.seq,
            ),
        ],
      });
    }
    function rowId(providerId, modelId) {
      return `${providerId}/${modelId}`;
    }
      return { GroupedModelSelect, css };
    }
    function modernRenderer() {
    let _deepseek_ai_dsh_client_ui_primitives_client = require("@deepseek-ai/dsh-client-ui-primitives/client");
    const css = "._pixelV1Selector_root{min-width:0;position:relative}._pixelV1Selector_trigger{anchor-name:var(--dsh-model-anchor);border-radius:var(--dsw-radius-sm);min-width:0;max-width:360px;height:28px;color:var(--dsw-alias-label-secondary);cursor:pointer;background:0 0;border:none;outline:none;align-items:center;gap:4px;padding:0 4px 0 8px;font-size:13px;font-weight:400;line-height:20px;display:flex}@media (hover:hover){._pixelV1Selector_trigger:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}}._pixelV1Selector_trigger:focus-visible:not([data-selection-focus]){box-shadow:0 0 0 2px var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary))}._pixelV1Selector_trigger:disabled{color:var(--dsw-alias-label-dimmed);cursor:default}._pixelV1Selector_triggerLabel{text-overflow:ellipsis;white-space:nowrap;min-width:0;overflow:hidden}._pixelV1Selector_triggerEffort{text-overflow:ellipsis;white-space:nowrap;min-width:0;color:var(--dsw-alias-label-caption);flex-shrink:1000;overflow:hidden}._pixelV1Selector_triggerIcon{display:var(--dsh-composer-model-icon-display,none);flex:none}._pixelV1Selector_triggerLabel,._pixelV1Selector_triggerEffort{display:var(--dsh-composer-model-text-display,block)}._pixelV1Selector_chevron{color:var(--dsw-alias-label-caption);flex:none;transition:transform .12s}._pixelV1Selector_chevronOpen{transform:rotate(180deg)}._pixelV1Selector_menu{box-sizing:border-box;position-anchor:var(--dsh-model-anchor);top:max(12px, var(--dsh-frame-overlay-top,12px));left:12px;right:anchor(right);bottom:calc(anchor(top) + 8px);z-index:1100;--dsw-elevation-stroke-color:var(--dsw-alias-border-l1);width:fit-content;min-width:min(240px,100vw - 24px);max-width:min(420px,100vw - 24px);height:fit-content;max-height:min(360px,100dvh - 96px);box-shadow:var(--dsw-elevation-prominent);color:var(--dsw-alias-label-primary);--dsh-scrollbar-thumb:var(--dsw-alias-scrollbar-bg-l2);--dsh-scrollbar-thumb-hover:var(--dsw-alias-scrollbar-hover-l2);border:0;flex-direction:column;place-self:safe end;margin:0;padding:4px;display:flex;position:fixed;overflow:hidden}._pixelV1Selector_settingsMenu{width:min(240px,100vw - 24px)}._pixelV1Selector_status,._pixelV1Selector_empty{color:var(--dsw-alias-label-tertiary);padding:8px;font-size:12px;line-height:18px}._pixelV1Selector_error,._pixelV1Selector_warning{border-radius:var(--dsw-radius-md);background:var(--dsw-alias-interactive-bg-hover-danger);color:var(--dsw-alias-state-error-primary);justify-content:space-between;align-items:flex-start;gap:6px;margin-bottom:3px;padding:6px 7px;font-size:11px;line-height:16px;display:flex}._pixelV1Selector_warning{background:var(--dsw-alias-bg-module-platform);color:var(--dsw-alias-state-warn-label)}._pixelV1Selector_retry{color:inherit;font:inherit;cursor:pointer;background:0 0;border:none;flex:none;padding:0;font-weight:600}._pixelV1Selector_searchRow{flex-shrink:0;margin:2px 0 3px;position:relative}._pixelV1Selector_searchRow ._pixelV1Selector_search{border-radius:var(--dsw-radius-md);background:0 0;border:0 solid #0000;height:auto;padding:5px 7px;display:flex}._pixelV1Selector_searchRow ._pixelV1Selector_searchWithQuery{padding-right:34px}._pixelV1Selector_searchClear{corner-shape:round;width:24px;height:24px;color:var(--dsw-alias-label-secondary);cursor:pointer;background:0 0;border:none;border-radius:50%;justify-content:center;align-items:center;padding:0;display:inline-flex;position:absolute;top:50%;right:4px;transform:translateY(-50%)}._pixelV1Selector_searchClear:focus-visible{background:var(--dsw-alias-interactive-bg-hover);outline:none}@media (hover:hover){._pixelV1Selector_searchClear:hover{background:var(--dsw-alias-interactive-bg-hover);outline:none}}._pixelV1Selector_searchRow ._pixelV1Selector_search:focus-within{border-color:#0000}._pixelV1Selector_searchRow ._pixelV1Selector_search input{padding:0;font-size:12px;line-height:normal}@media (pointer:coarse){._pixelV1Selector_searchRow ._pixelV1Selector_search input{font-size:16px}}._pixelV1Selector_searchRow ._pixelV1Selector_search input::placeholder{color:var(--dsw-alias-label-caption)}._pixelV1Selector_groups:not([hidden]){min-height:0;overflow:hidden auto}._pixelV1Selector_option{box-sizing:border-box;border-radius:var(--dsw-radius-md);width:auto;min-width:100%;min-height:34px;color:inherit;text-align:left;cursor:pointer;background:0 0;border:none;outline:none;align-items:center;gap:6px;padding:5px 7px;display:flex}._pixelV1Selector_option:focus-visible,._pixelV1Selector_optionActive:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}._pixelV1Selector_modelOption{max-width:100%}@media (hover:hover){._pixelV1Selector_option:not(._pixelV1Selector_modelOption):hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}}._pixelV1Selector_selected{background:0 0}._pixelV1Selector_option:disabled{color:var(--dsw-alias-label-dimmed);cursor:default}._pixelV1Selector_optionCopy{flex-direction:column;flex:1;min-width:0;display:flex}._pixelV1Selector_modelName{color:inherit;text-overflow:ellipsis;white-space:nowrap;font-size:13px;font-weight:400;line-height:18px;overflow:hidden}._pixelV1Selector_badgedName{vertical-align:baseline;white-space:nowrap;align-items:center;gap:4px;max-width:100%;display:inline-flex}._pixelV1Selector_badgedNameText{text-overflow:ellipsis;min-width:0;overflow:hidden}._pixelV1Selector_badge{flex:none}._pixelV1Selector_check{color:var(--dsw-alias-label-primary);flex:0 0 14px;place-items:center;display:grid}._pixelV1Selector_check svg{width:14px;height:14px}._pixelV1Selector_cell{box-sizing:border-box;border-radius:var(--dsw-radius-md);width:auto;min-width:100%;height:34px;color:var(--dsw-alias-label-primary);cursor:pointer;text-align:left;background:0 0;border:none;outline:none;align-items:center;gap:6px;padding:0 8px;font-size:13px;line-height:20px;display:flex}._pixelV1Selector_cell:focus-visible{background:var(--dsw-alias-interactive-bg-hover)}@media (hover:hover){._pixelV1Selector_cell:hover{background:var(--dsw-alias-interactive-bg-hover)}}._pixelV1Selector_cellLabel{white-space:nowrap;flex:none}._pixelV1Selector_cellValue{text-overflow:ellipsis;white-space:nowrap;text-align:right;min-width:0;color:var(--dsw-alias-label-tertiary);flex:auto;overflow:hidden}._pixelV1Selector_cellChevron{width:12px;height:12px;color:var(--dsw-alias-label-tertiary);flex:none}";
    function r(e) {
      var t,
        f,
        n = ``;
      if (`string` == typeof e || `number` == typeof e) n += e;
      else if (`object` == typeof e)
        if (Array.isArray(e)) {
          var o = e.length;
          for (t = 0; t < o; t++)
            e[t] && (f = r(e[t])) && (n && (n += ` `), (n += f));
        } else for (f in e) e[f] && (n && (n += ` `), (n += f));
      return n;
    }
    function clsx() {
      for (var e, t, f = 0, n = ``, o = arguments.length; f < o; f++)
        (e = arguments[f]) && (t = r(e)) && (n && (n += ` `), (n += t));
      return n;
    }
    var ModelSelect_module_css_default = {
      badge: `_pixelV1Selector_badge`,
      badgedName: `_pixelV1Selector_badgedName`,
      badgedNameText: `_pixelV1Selector_badgedNameText`,
      cell: `_pixelV1Selector_cell`,
      cellChevron: `_pixelV1Selector_cellChevron`,
      cellLabel: `_pixelV1Selector_cellLabel`,
      cellValue: `_pixelV1Selector_cellValue`,
      check: `_pixelV1Selector_check`,
      chevron: `_pixelV1Selector_chevron`,
      chevronOpen: `_pixelV1Selector_chevronOpen`,
      empty: `_pixelV1Selector_empty`,
      error: `_pixelV1Selector_error`,
      groups: `_pixelV1Selector_groups`,
      menu: `_pixelV1Selector_menu`,
      modelName: `_pixelV1Selector_modelName`,
      modelOption: `_pixelV1Selector_modelOption`,
      option: `_pixelV1Selector_option`,
      optionActive: `_pixelV1Selector_optionActive`,
      optionCopy: `_pixelV1Selector_optionCopy`,
      retry: `_pixelV1Selector_retry`,
      root: `_pixelV1Selector_root`,
      search: `_pixelV1Selector_search`,
      searchClear: `_pixelV1Selector_searchClear`,
      searchRow: `_pixelV1Selector_searchRow`,
      searchWithQuery: `_pixelV1Selector_searchWithQuery`,
      selected: `_pixelV1Selector_selected`,
      settingsMenu: `_pixelV1Selector_settingsMenu`,
      status: `_pixelV1Selector_status`,
      trigger: `_pixelV1Selector_trigger`,
      triggerEffort: `_pixelV1Selector_triggerEffort`,
      triggerIcon: `_pixelV1Selector_triggerIcon`,
      triggerLabel: `_pixelV1Selector_triggerLabel`,
      warning: `_pixelV1Selector_warning`,
    };
    function single(search, target) {
      if (!search || !target) return null;
      let query = getQuery(search);
      if (!isPrepared(target)) target = getPrepared(target);
      if ((query.bitflags & target._bitflags) !== query.bitflags) return null;
      let result =
        !query.hasSpace && query.lowerCodes.length === 2
          ? algorithm2(query, target)
          : algorithm(query, target);
      return result && materialize(result);
    }
    function go(search, targets, options) {
      if (targets instanceof SnapshotTargets)
        return goSnapshot(search, targets, options);
      let key = options?.key;
      let keys = !key && options?.keys;
      let firstTarget = targets[0];
      if (
        !key &&
        !keys &&
        typeof firstTarget === `object` &&
        firstTarget !== null &&
        !isPrepared(firstTarget)
      )
        throw new Error(
          `fuzzysort: key or keys is required when searching object targets`,
        );
      if (!search) return all(targets, options);
      let query = getQuery(search);
      if (keys) return goKeys(query, targets, options);
      let searchBitflags = query.bitflags;
      let twoChar = !query.hasSpace && query.lowerCodes.length === 2;
      let threshold = denormalizeScore(options?.threshold ?? 0.5);
      let limit = getLimit(options);
      let scoreFn = options?.scoreFn;
      let resultCount = 0;
      let limited = 0;
      let getter = key && makeGetter(key);
      for (let i = 0; i < targets.length; i++) {
        let obj = targets[i];
        let target = key ? (getter === null ? obj[key] : getter(obj)) : obj;
        if (!target) continue;
        if (!isPrepared(target)) target = getPrepared(target);
        if ((searchBitflags & target._bitflags) !== searchBitflags) continue;
        let result = twoChar
          ? algorithm2(query, target)
          : algorithm(query, target);
        if (result === null) continue;
        let resultScore = result._score;
        if (scoreFn) {
          result = materialize(result, key ? obj : void 0);
          resultScore = scoreFn(result);
          if (!resultScore) continue;
          result._score = resultScore = denormalizeScore(resultScore);
        }
        if (resultScore < threshold) continue;
        let room = resultCount < limit;
        if (room) resultCount++;
        else {
          limited++;
          if (resultScore <= heap.peek()._score) continue;
        }
        if (!scoreFn) result = materialize(result, key ? obj : void 0);
        room ? heap.add(result) : heap.replaceTop(result);
      }
      return finishResults(resultCount, limited);
    }
    function highlight(result, open = `<b>`, close = `</b>`, threshold = 0.5) {
      let callback = typeof open === `function` ? open : null;
      let target = result.target;
      if (
        result._bestKeyScore !== void 0 &&
        normalizeScore(result._score) <
          normalizeScore(result._bestKeyScore) * threshold
      )
        return callback ? [target] : target;
      let raw = result._indexes;
      let indexes =
        raw === void 0
          ? result.indexes
          : raw.slice(0, raw.len ?? raw.length).sort((a, b) => a - b);
      if (!indexes.length) return callback ? [target] : target;
      let output = callback ? [] : ``;
      let lastIndex = 0;
      let matchI = 0;
      for (let i = 0; i < indexes.length; ) {
        let start = indexes[i++];
        let end = start + 1;
        while (indexes[i] === end) {
          i++;
          end++;
        }
        let before = target.slice(lastIndex, start);
        let match = target.slice(start, end);
        if (callback) output.push(before, callback(match, matchI++));
        else output += before + open + match + close;
        lastIndex = end;
      }
      if (callback) output.push(target.slice(lastIndex));
      else output += target.slice(lastIndex);
      return output;
    }
    function score(result) {
      let value = result.score;
      return value === void 0 ? normalizeScore(result._score) : value;
    }
    function remap(mappings) {
      for (let char in mappings) {
        remappings[char] = mappings[char];
        if (char.charCodeAt(0) < 128) customAsciiRemappings = true;
      }
      cleanup();
    }
    function prepare(target) {
      return prepTarget(target);
    }
    function snapshot(targets, options) {
      return new SnapshotTargets(targets, options);
    }
    function cleanup() {
      targetCache.clear();
      searchCache.clear();
      heap.clear();
      simpleMatch = [];
      strictMatch = [];
      seen = [];
      seenAt = [];
      changes = [];
      partials = [];
      spaceScores = [];
      partIndexes = [];
      winnerIndexes = [];
      winnerScores = [];
      winnerKeys = [];
      keyTargets = [];
      keyResults = [];
      candidateBitOffsets = [];
      seenGeneration = 0;
    }
    function goSnapshotValues(search, snapshot, options, singleChar) {
      let targets = snapshot._targets;
      let objects = snapshot._objects;
      let threshold = denormalizeScore(options?.threshold ?? 0.5);
      let limit = getLimit(options);
      let scoreFn = options?.scoreFn;
      let searchLen = search.lowerCodes.length;
      let shortSearch = !search.hasSpace && searchLen <= 3;
      let twoChar = !search.hasSpace && searchLen === 2;
      let rows = snapshot._candidateRows;
      let rowsLength = snapshot._candidateLength;
      let matchedRows = snapshot._rows;
      let matchedCount = 0;
      let resultCount = 0;
      let limited = 0;
      for (let n = 0; n < rowsLength; n++) {
        let i = rows === null ? n : rows[n];
        let target = targets[i];
        if (
          target === noTarget ||
          (search.bitflags & target._bitflags) !== search.bitflags
        )
          continue;
        let targetShort = shortSearch && target.target.length < 65535;
        let cutoff =
          !scoreFn && threshold === -INF && resultCount >= limit
            ? heap.peek()._score
            : -INF;
        let result;
        if (singleChar && targetShort)
          result = algorithm1(search, target, snapshot._first, i);
        else if (twoChar && targetShort) {
          let start = snapshot._offsets[i];
          let end = snapshot._offsets[i + 1];
          result = algorithm2(
            search,
            target,
            snapshot._beginnings,
            start,
            end,
            cutoff,
          );
        } else if (twoChar)
          result = algorithm2(search, target, null, 0, 0, cutoff);
        else if (targetShort) {
          let start = snapshot._offsets[i];
          let end = snapshot._offsets[i + 1];
          result = algorithm(
            search,
            target,
            false,
            false,
            false,
            true,
            snapshot._beginnings,
            start,
            end,
            cutoff,
          );
        } else
          result = algorithm(
            search,
            target,
            false,
            false,
            false,
            true,
            null,
            0,
            0,
            cutoff,
          );
        if (result === null) continue;
        matchedRows[matchedCount++] = i;
        if (result === prunedMatch) {
          limited++;
          continue;
        }
        let resultScore = result._score;
        if (scoreFn) {
          result = materialize(result, objects?.[i]);
          resultScore = scoreFn(result);
          if (!resultScore) continue;
          result._score = resultScore = denormalizeScore(resultScore);
        }
        if (resultScore < threshold) continue;
        let room = resultCount < limit;
        if (room) resultCount++;
        else {
          limited++;
          if (resultScore <= heap.peek()._score) continue;
        }
        if (objects && !scoreFn) result = materialize(result, objects[i]);
        room ? heap.add(result) : heap.replaceTop(result);
      }
      snapshot._matchedRowsLen = matchedCount;
      return finishResults(
        resultCount,
        limited,
        !objects && !scoreFn && materialize,
      );
    }
    function goSnapshot(search, snapshot, options) {
      if (options?.key || options?.keys)
        throw new Error(
          `fuzzysort: key/keys must be provided to snapshot(), not go()`,
        );
      snapshot._finish();
      if (!search) return allSnapshot(snapshot, options);
      let query = getQuery(search);
      let backtrack = snapshot._backtrack(query, options);
      if (backtrack) return backtrack;
      snapshot._beginSearch(query);
      try {
        let results;
        if (snapshot._mode < 2) {
          let searchLen = query.lowerCodes.length;
          let code = query.lowerCodes[0];
          results = goSnapshotValues(
            query,
            snapshot,
            options,
            searchLen === 1 && code >= 97 && code <= 122,
          );
        } else results = goKeys(query, snapshot._objects, options, snapshot);
        snapshot._endSearch(query);
        snapshot._remember(query, results, options);
        return results;
      } catch (error) {
        snapshot._resetSearch();
        throw error;
      }
    }
    function goKeys(query, objects, options, snapshot) {
      let indexed = snapshot !== void 0;
      let keys = indexed ? null : options.keys;
      let getters = indexed ? null : keys.map(makeGetter);
      let targets = indexed ? snapshot._targets : null;
      let keysLength = indexed ? snapshot._keysLength : keys.length;
      let searchBitflags = query.bitflags;
      let hasSpace = query.hasSpace;
      let spaceCount = query.parts.length;
      let threshold = denormalizeScore(options?.threshold ?? 0.5);
      let limit = getLimit(options);
      let searchLen = query.lowerCodes.length;
      let short = indexed && !hasSpace && searchLen <= 3;
      let twoChar = !hasSpace && searchLen === 2;
      let code = query.lowerCodes[0];
      let singleChar = short && searchLen === 1 && code >= 97 && code <= 122;
      let scoreFn = options?.scoreFn;
      let deferMaterialization =
        indexed && !scoreFn && (limit !== INF || threshold > -INF);
      let rows = indexed ? snapshot._candidateRows : null;
      let rowsLength = indexed ? snapshot._candidateLength : objects.length;
      let matchedRows = indexed ? snapshot._rows : null;
      let matchedCount = 0;
      let resultCount = 0;
      let limited = 0;
      outer: for (let n = 0; n < rowsLength; n++) {
        let i = rows === null ? n : rows[n];
        let row = i * keysLength;
        if (indexed) {
          if ((searchBitflags & snapshot._bitflags[i]) !== searchBitflags)
            continue;
        } else {
          let obj = objects[i];
          let keysBitflags = 0;
          for (let k = 0; k < keysLength; k++) {
            let target = getters[k] === null ? obj[keys[k]] : getters[k](obj);
            if (!target) target = noTarget;
            else if (!isPrepared(target)) target = getPrepared(target);
            keyTargets[k] = target;
            keysBitflags |= target._bitflags;
          }
          if ((searchBitflags & keysBitflags) !== searchBitflags) continue;
        }
        if (hasSpace)
          for (let s = 0; s < spaceCount; s++) {
            spaceScores[s] = winnerScores[s] = -INF;
            winnerKeys[s] = -1;
          }
        for (let k = 0; k < keysLength; k++) {
          let target = indexed ? targets[row + k] : keyTargets[k];
          if (target === noTarget) {
            keyResults[k] = noTarget;
            continue;
          }
          if (hasSpace && indexed) {
            let possible = false;
            for (let s = 0; s < spaceCount; s++) {
              let partBitflags = query.parts[s].bitflags;
              if ((partBitflags & target._bitflags) === partBitflags) {
                possible = true;
                break;
              }
            }
            if (!possible) {
              keyResults[k] = noTarget;
              continue;
            }
          } else if (
            !hasSpace &&
            (searchBitflags & target._bitflags) !== searchBitflags
          ) {
            keyResults[k] = noTarget;
            continue;
          }
          let match;
          if (indexed) {
            let valueRow = row + k;
            let targetShort = short && target.target.length < 65535;
            if (singleChar && targetShort)
              match = algorithm1(query, target, snapshot._first, valueRow);
            else if (twoChar && targetShort) {
              let start = snapshot._offsets[valueRow];
              let end = snapshot._offsets[valueRow + 1];
              match = algorithm2(
                query,
                target,
                snapshot._beginnings,
                start,
                end,
              );
            } else if (twoChar) match = algorithm2(query, target);
            else if (targetShort) {
              let start = snapshot._offsets[valueRow];
              let end = snapshot._offsets[valueRow + 1];
              match = algorithm(
                query,
                target,
                false,
                false,
                false,
                true,
                snapshot._beginnings,
                start,
                end,
              );
            } else match = algorithm(query, target, false, hasSpace);
          } else
            match = twoChar
              ? algorithm2(query, target)
              : algorithm(query, target, false, hasSpace);
          if (match === null) {
            keyResults[k] = noTarget;
            continue;
          }
          keyResults[k] = deferMaterialization ? match : materialize(match);
          if (hasSpace) {
            mergePartScores(spaceCount);
            for (let s = 0; s < spaceCount; s++) {
              let partScore = partials[s];
              if (partScore <= winnerScores[s]) continue;
              winnerScores[s] = partScore;
              winnerKeys[s] = k;
              let source = partIndexes[s];
              let winner = (winnerIndexes[s] ||= []);
              winner.length = source.length;
              for (let j = 0; j < source.length; j++) winner[j] = source[j];
            }
          }
        }
        if (hasSpace) {
          for (let s = 0; s < spaceCount; s++)
            if (winnerKeys[s] !== -1)
              appendIndexes(
                keyResults[winnerKeys[s]]._indexes,
                winnerIndexes[s],
              );
        }
        let resultScore;
        if (hasSpace) {
          resultScore = 0;
          for (let s = 0; s < spaceCount; s++) {
            let partScore = spaceScores[s];
            if (partScore === -INF) continue outer;
            resultScore += partScore;
          }
        } else {
          resultScore = mergeScores(keyResults, keysLength);
          if (resultScore === -INF) continue;
        }
        if (indexed) matchedRows[matchedCount++] = i;
        let result = deferMaterialization
          ? null
          : captureKeysResult(
              keyResults,
              keysLength,
              objects[i],
              resultScore,
              hasSpace,
            );
        if (scoreFn) {
          resultScore = scoreFn(result);
          if (!resultScore) continue;
          result._score = resultScore = denormalizeScore(resultScore);
        }
        if (resultScore < threshold) continue;
        let room = resultCount < limit;
        if (room) resultCount++;
        else {
          limited++;
          if (resultScore <= heap.peek()._score) continue;
        }
        if (result === null)
          result = captureKeysResult(
            keyResults,
            keysLength,
            objects[i],
            resultScore,
            hasSpace,
          );
        room ? heap.add(result) : heap.replaceTop(result);
      }
      if (indexed) snapshot._matchedRowsLen = matchedCount;
      return finishResults(
        resultCount,
        limited,
        deferMaterialization && materializeKeys,
      );
    }
    function allSnapshot(snapshot, options) {
      let results = [];
      let targets = snapshot._targets;
      let objects = snapshot._objects;
      let keysLength = snapshot._keysLength;
      let total = keysLength === void 0 ? targets.length : objects.length;
      results.total = total;
      let limit = getLimit(options);
      for (let i = 0, length = Math.min(total, limit); i < length; i++) {
        if (keysLength === void 0) {
          results.push(newResult(targets[i].target, -INF, objects?.[i]));
          continue;
        }
        let row = i * keysLength;
        for (let k = 0; k < keysLength; k++) {
          let target = targets[row + k];
          keyResults[k] =
            target === noTarget ? noTarget : newResult(target.target, -INF);
        }
        results.push(
          captureKeysResult(keyResults, keysLength, objects[i], -INF),
        );
      }
      return results;
    }
    function all(targets, options) {
      let results = [];
      results.total = targets.length;
      let limit = getLimit(options);
      let key = options?.key;
      let keys = !key && options?.keys;
      if (keys) {
        let getters = keys.map(makeGetter);
        for (let obj of targets) {
          for (let k = keys.length - 1; k >= 0; k--) {
            let target = getters[k] === null ? obj[keys[k]] : getters[k](obj);
            if (!target) keyResults[k] = noTarget;
            else {
              if (!isPrepared(target)) target = getPrepared(target);
              target._score = -INF;
              target._indexes.len = 0;
              keyResults[k] = target;
            }
          }
          results.push(captureKeysResult(keyResults, keys.length, obj, -INF));
          if (results.length >= limit) break;
        }
        return results;
      }
      let getter = key && makeGetter(key);
      for (let obj of targets) {
        let target = key ? (getter === null ? obj[key] : getter(obj)) : obj;
        if (target == null) continue;
        if (!isPrepared(target)) target = getPrepared(target);
        if (key) target = newResult(target.target, -INF, obj);
        else {
          target._score = -INF;
          target._indexes.len = 0;
        }
        results.push(target);
        if (results.length >= limit) break;
      }
      return results;
    }
    function finishResults(length, limited, transform) {
      if (!length) return noResults;
      let results = new Array(length);
      for (let i = length - 1; i >= 0; i--) {
        let result = heap.poll();
        if (transform) result = transform(result);
        if (result instanceof KeysResult && !result._partWinners)
          markBestKeyScore(result);
        results[i] = result;
      }
      results.total = length + limited;
      return results;
    }
    function materializeKeys(result) {
      for (let k = 0; k < result.length; k++)
        if (result[k] !== noTarget) result[k] = materialize(result[k]);
      return result;
    }
    function algorithm1(search, target, firstTable, row) {
      let matchI = target._targetLower.indexOf(search._lower);
      if (matchI === -1) return null;
      let beginning = firstTable[row * 26 + search.lowerCodes[0] - 97];
      let strict = beginning !== 0;
      if (strict) matchI = beginning - 1;
      let score = matchI === 0 ? 0 : -matchI * matchI * 0.2;
      if (!strict) score *= 1e3;
      else if (target._beginningsLen > 24)
        score *= (target._beginningsLen - 24) * 10;
      target._score = score - target._targetLowerCodes.length + 1;
      target._indexes[0] = matchI;
      target._indexes.len = 1;
      return target;
    }
    function algorithm2(
      search,
      target,
      beginnings = null,
      start = 0,
      end = 0,
      cutoff = -INF,
    ) {
      let targetCodes = target._targetLowerCodes;
      let targetLen = targetCodes.length;
      let firstCode = search.lowerCodes[0];
      let secondCode = search.lowerCodes[1];
      let first = 0;
      while (targetCodes[first] !== firstCode)
        if (++first >= targetLen) return null;
      let second = first + 1;
      while (targetCodes[second] !== secondCode)
        if (++second >= targetLen) return null;
      if (cutoff !== -INF && scoreCeiling(2, targetLen) <= cutoff)
        return prunedMatch;
      if (beginnings === null) {
        beginnings = target._beginnings;
        if (beginnings === null)
          target._beginnings = beginnings = makeBeginnings(target);
        end = beginnings.length;
      }
      let substringI = target._targetLower.indexOf(search._lower, first);
      let substring = substringI !== -1;
      let low = lowerBound(beginnings, start, end, substringI);
      let substringStart =
        substring && low < end && beginnings[low] === substringI;
      let strict = substringStart && substringI === first;
      if (!strict) {
        let firstBeginning = start;
        while (firstBeginning < end && beginnings[firstBeginning] < first)
          firstBeginning++;
        for (let backtracks = 0; firstBeginning < end; ) {
          let strictFirst = beginnings[firstBeginning];
          if (targetCodes[strictFirst] !== firstCode) {
            firstBeginning++;
            continue;
          }
          let consecutive = strictFirst + 1;
          if (targetCodes[consecutive] === secondCode) {
            first = strictFirst;
            second = consecutive;
            strict = true;
            break;
          }
          let secondBeginning = firstBeginning + 1;
          while (
            secondBeginning < end &&
            beginnings[secondBeginning] <= consecutive
          )
            secondBeginning++;
          while (
            secondBeginning < end &&
            targetCodes[beginnings[secondBeginning]] !== secondCode
          )
            secondBeginning++;
          if (secondBeginning < end) {
            first = strictFirst;
            second = beginnings[secondBeginning];
            strict = true;
            break;
          }
          if (++backtracks > 200) break;
          firstBeginning++;
        }
      }
      if (substring && !substringStart) {
        while (low < end && beginnings[low] <= substringI) low++;
        for (; low < end; low++) {
          let index = beginnings[low];
          if (
            targetCodes[index] === firstCode &&
            targetCodes[index + 1] === secondCode
          ) {
            substringI = index;
            substringStart = true;
            break;
          }
        }
      }
      if (substring && (!strict || substringStart)) {
        first = substringI;
        second = substringI + 1;
      }
      let resultScore = second - first === 1 ? 0 : first - second * 2 - 11;
      if (first) resultScore -= first * first * 0.2;
      if (!strict) resultScore *= 1e3;
      else if (end - start > 24) resultScore *= (end - start - 24) * 10;
      let lengthPenalty = (targetLen - 2) / 2;
      resultScore -= lengthPenalty;
      if (substring) resultScore /= 5;
      if (substringStart) resultScore /= 5;
      resultScore -= lengthPenalty;
      target._score =
        substring &&
        second === first + 1 &&
        (second + 1 === targetLen ||
          isBeginning(beginnings, start, end, second + 1))
          ? resultScore + Math.min(4, -resultScore / 2)
          : resultScore;
      target._indexes[0] = first;
      target._indexes[1] = second;
      target._indexes.len = 2;
      return target;
    }
    function algorithm(
      search,
      target,
      spaces = false,
      partial = false,
      changed = false,
      singleMatch = true,
      beginnings = null,
      start = 0,
      end = 0,
      cutoff = -INF,
    ) {
      if (!spaces && search.hasSpace)
        return algorithmSpaces(search, target, partial);
      let searchCodes = search.lowerCodes;
      let targetCodes = target._targetLowerCodes;
      let searchLen = searchCodes.length;
      let targetLen = targetCodes.length;
      let searchCode = searchCodes[0];
      let searchI = 0;
      let targetI = 0;
      for (;;) {
        if (searchCode === targetCodes[targetI]) {
          simpleMatch[searchI] = targetI;
          if (++searchI === searchLen) break;
          searchCode = searchCodes[searchI];
        }
        if (++targetI >= targetLen) return null;
      }
      if (
        cutoff !== -INF &&
        searchLen > 1 &&
        scoreCeiling(searchLen, targetLen) <= cutoff
      )
        return prunedMatch;
      if (searchLen === 1 && !changed && singleMatch) {
        let matchI;
        let strict;
        if (target._singleMatchCode === searchCode) {
          matchI = target._singleMatchIndex;
          strict = target._singleMatchStrict;
        } else if (target._nextBeginningIndexes !== null) {
          let next = target._nextBeginningIndexes;
          targetI = simpleMatch[0] === 0 ? 0 : next[simpleMatch[0] - 1];
          while (targetI < targetLen && searchCode !== targetCodes[targetI])
            targetI = next[targetI];
          strict = targetI < targetLen;
          matchI = strict ? targetI : simpleMatch[0];
        } else {
          prepareSingleMatch(target, searchCode, simpleMatch[0]);
          matchI = target._singleMatchIndex;
          strict = target._singleMatchStrict;
        }
        let resultScore = matchI === 0 ? 0 : -matchI * matchI * 0.2;
        if (!strict) resultScore *= 1e3;
        else if (target._beginningsLen > 24)
          resultScore *= (target._beginningsLen - 24) * 10;
        target._score = resultScore - (targetLen - 1);
        target._indexes[0] = matchI;
        target._indexes.len = 1;
        return target;
      }
      searchI = 0;
      let strict = false;
      let strictLen = 0;
      let next = target._nextBeginningIndexes;
      if (beginnings === null && next === null)
        next = target._nextBeginningIndexes = makeNextBeginnings(target);
      let beginningLen =
        beginnings === null
          ? changed
            ? 0
            : target._beginningsLen
          : end - start;
      if (!beginningLen) {
        beginningLen = 1;
        for (let i = next[0]; i < targetLen; i = next[i]) beginningLen++;
        if (!changed) target._beginningsLen = beginningLen;
      }
      let substringI =
        searchLen <= 1
          ? -1
          : target._targetLower.indexOf(search._lower, simpleMatch[0]);
      let isSubstring = substringI !== -1;
      let substringStart =
        isSubstring &&
        (substringI === 0 ||
          (beginnings
            ? isBeginning(beginnings, start, end, substringI)
            : next[substringI - 1] === substringI));
      if (substringStart && substringI === simpleMatch[0]) strict = true;
      else {
        targetI =
          simpleMatch[0] === 0
            ? 0
            : beginnings
              ? nextBeginning(
                  beginnings,
                  start,
                  end,
                  simpleMatch[0] - 1,
                  targetLen,
                )
              : next[simpleMatch[0] - 1];
        let backtracks = 0;
        if (targetI !== targetLen)
          for (;;)
            if (targetI >= targetLen) {
              if (searchI <= 0 || ++backtracks > 200) break;
              searchI--;
              let previous = strictMatch[--strictLen];
              targetI = beginnings
                ? nextBeginning(beginnings, start, end, previous, targetLen)
                : next[previous];
            } else if (searchCodes[searchI] === targetCodes[targetI]) {
              strictMatch[strictLen++] = targetI;
              if (++searchI === searchLen) {
                strict = true;
                break;
              }
              targetI++;
            } else
              targetI = beginnings
                ? nextBeginning(beginnings, start, end, targetI, targetLen)
                : next[targetI];
      }
      if (isSubstring && !substringStart)
        if (beginnings)
          for (let b = start; b < end; b++) {
            let i = beginnings[b];
            if (i <= substringI) continue;
            let s = 0;
            for (; s < searchLen && searchCodes[s] === targetCodes[i + s]; s++);
            if (s === searchLen) {
              substringI = i;
              substringStart = true;
              break;
            }
          }
        else
          for (let i = 0; i < next.length; i = next[i]) {
            if (i <= substringI) continue;
            let s = 0;
            for (; s < searchLen && searchCodes[s] === targetCodes[i + s]; s++);
            if (s === searchLen) {
              substringI = i;
              substringStart = true;
              break;
            }
          }
      let matches;
      if (!strict) {
        if (isSubstring)
          for (let i = 0; i < searchLen; i++) simpleMatch[i] = substringI + i;
        matches = simpleMatch;
      } else if (substringStart) {
        for (let i = 0; i < searchLen; i++) simpleMatch[i] = substringI + i;
        matches = simpleMatch;
      } else matches = strictMatch;
      let matchEnd = matches[searchLen - 1] + 1;
      let substringEnd =
        isSubstring &&
        matchEnd - matches[0] === searchLen &&
        (matchEnd === targetLen ||
          (beginnings
            ? isBeginning(beginnings, start, end, matchEnd)
            : next[matchEnd - 1] === matchEnd));
      target._score = calculateScore(
        matches,
        searchLen,
        targetLen,
        strict,
        beginningLen,
        isSubstring,
        substringStart,
        substringEnd,
      );
      for (let i = 0; i < searchLen; i++) target._indexes[i] = matches[i];
      target._indexes.len = searchLen;
      return target;
    }
    function mergePartScores(length) {
      for (let i = 0; i < length; i++) {
        let partial = partials[i];
        let best = spaceScores[i];
        if (partial > -1e3 && best > -INF)
          best = Math.max(best, (best + partial) / 4);
        spaceScores[i] = Math.max(best, partial);
      }
    }
    function appendIndexes(indexes, additions) {
      let length = indexes.len;
      outer: for (let i = 0; i < additions.length; i++) {
        let index = additions[i];
        for (let j = 0; j < length; j++)
          if (indexes[j] === index) continue outer;
        indexes[length++] = index;
      }
      indexes.len = length;
    }
    function mergeScores(results, length) {
      let total = -INF;
      for (let i = 0; i < length; i++) {
        let score = results[i]._score;
        if (score > -1e3 && total > -INF)
          total = Math.max(total, (total + score) / 4);
        if (score > total) total = score;
      }
      return total;
    }
    function calculateScore(
      matches,
      searchLen,
      targetLen,
      strict,
      beginningLen,
      substring,
      substringStart,
      substringEnd,
    ) {
      let score = 0;
      let groups = 0;
      for (let i = 1; i < searchLen; i++)
        if (matches[i] - matches[i - 1] !== 1) {
          score -= matches[i];
          groups++;
        }
      let unmatchedDistance =
        matches[searchLen - 1] - matches[0] - (searchLen - 1);
      score -= (12 + unmatchedDistance) * groups;
      if (matches[0] !== 0) score -= matches[0] * matches[0] * 0.2;
      if (!strict) score *= 1e3;
      else if (beginningLen > 24) score *= (beginningLen - 24) * 10;
      let lengthPenalty = (targetLen - searchLen) / 2;
      score -= lengthPenalty;
      let substringBonus = 1 + searchLen * searchLen;
      if (substring) score /= substringBonus;
      if (substringStart) score /= substringBonus;
      score -= lengthPenalty;
      return substringEnd ? score + Math.min(4, -score / 2) : score;
    }
    function algorithmSpaces(search, target, partial) {
      let seenLen = 0;
      let generation = ++seenGeneration;
      let score = 0;
      let result = null;
      let previousFirst = 0;
      let searches = search.parts;
      let changesLen = 0;
      let matched = false;
      for (let i = 0; i < searches.length; i++) {
        partials[i] = -INF;
        if (partial) (partIndexes[i] ||= []).length = 0;
        result = algorithm(
          searches[i],
          target,
          false,
          false,
          changesLen !== 0,
          false,
        );
        if (result === null) {
          if (partial) continue;
          resetBeginnings(target, changesLen);
          return null;
        }
        matched = true;
        if (i < searches.length - 1) {
          let indexes = result._indexes;
          let consecutive = true;
          for (let j = 0; j < indexes.len - 1; j++)
            if (indexes[j + 1] - indexes[j] !== 1) {
              consecutive = false;
              break;
            }
          if (consecutive) {
            let beginning = indexes[indexes.len - 1] + 1;
            let previous = target._nextBeginningIndexes[beginning - 1];
            for (
              let j = beginning - 1;
              j >= 0 && target._nextBeginningIndexes[j] === previous;
              j--
            ) {
              target._nextBeginningIndexes[j] = beginning;
              changes[changesLen * 2] = j;
              changes[changesLen * 2 + 1] = previous;
              changesLen++;
            }
          }
        }
        if (partial) {
          let indexes = partIndexes[i];
          indexes.length = result._indexes.len;
          for (let j = 0; j < indexes.length; j++)
            indexes[j] = result._indexes[j];
        }
        let partScore = result._score / searches.length;
        score += partScore;
        partials[i] = partScore;
        if (result._indexes[0] < previousFirst)
          score -= (previousFirst - result._indexes[0]) * 2;
        previousFirst = result._indexes[0];
        if (!partial)
          for (let j = 0; j < result._indexes.len; j++) {
            let index = result._indexes[j];
            if (seenAt[index] === generation) continue;
            seenAt[index] = generation;
            seen[seenLen++] = index;
          }
      }
      if (partial && !matched) return null;
      resetBeginnings(target, changesLen);
      if (target._bitflags & SPACE_BIT) {
        let spacedResult = algorithm(search, target, true);
        if (spacedResult !== null && spacedResult._score > score) {
          if (partial) {
            let searchFrom = 0;
            for (let i = 0; i < searches.length; i++) {
              partials[i] = spacedResult._score / searches.length;
              let part = searches[i]._lower;
              let searchI = search._lower.indexOf(part, searchFrom);
              let indexes = partIndexes[i];
              indexes.length = part.length;
              for (let j = 0; j < part.length; j++)
                indexes[j] = spacedResult._indexes[searchI + j];
              searchFrom = searchI + part.length;
            }
            if (spacedResult._score < GOOD_PART_SCORE)
              spacedResult._indexes.len = 0;
          }
          return spacedResult;
        }
      }
      if (partial) {
        result = target;
        let targetLower = target._targetLower;
        for (let i = 1; i < searches.length; i++) {
          let previous = partIndexes[i - 1];
          if (!previous.length || !partIndexes[i].length) continue;
          let previousEnd = previous[previous.length - 1] + 1;
          let at = previousEnd;
          let code;
          while (
            (code = targetLower.charCodeAt(at)) === 32 ||
            (code >= 9 && code <= 13)
          )
            at++;
          let part = searches[i]._lower;
          if (!targetLower.startsWith(part, at)) continue;
          for (let j = previousEnd; j < at; j++) previous.push(j);
          let indexes = partIndexes[i];
          indexes.length = part.length;
          for (let j = 0; j < part.length; j++) indexes[j] = at + j;
        }
        result._indexes.len = 0;
        for (let i = 0; i < searches.length; i++)
          if (partials[i] * searches.length >= GOOD_PART_SCORE)
            appendIndexes(result._indexes, partIndexes[i]);
      } else {
        for (let i = 0; i < seenLen; i++) result._indexes[i] = seen[i];
        result._indexes.len = seenLen;
      }
      result._score = score;
      return result;
    }
    function resetBeginnings(target, changesLen) {
      for (let i = changesLen - 1; i >= 0; i--)
        target._nextBeginningIndexes[changes[i * 2]] = changes[i * 2 + 1];
    }
    var SnapshotTargets = class {
      constructor(targets, options) {
        this._mode = options?.keys ? 2 : options?.key ? 1 : 0;
        this._keys = this._mode === 2 ? options.keys.slice() : [options?.key];
        this._input = targets.slice();
        this._index = 0;
        this._done = false;
        this._error = null;
        this._scheduled = null;
        if (targets.length === 0) this._finish();
        else this._schedule();
      }
      _schedule() {
        if (this._scheduled !== null) return;
        this._scheduled = scheduleTask((deadline) => {
          this._scheduled = null;
          this._run(deadline);
        });
      }
      _cancel() {
        if (this._scheduled !== null) this._scheduled();
        this._scheduled = null;
      }
      _initialize() {
        if (this._targets) return;
        let keysLength = this._mode === 2 ? this._keys.length : 1;
        let valueCount = this._input.length * keysLength;
        let rowCount = this._input.length;
        this._targets = new Array(valueCount);
        this._first = new Uint16Array(valueCount * 26);
        this._offsets = new Uint32Array(valueCount + 1);
        this._buildingBeginnings = [];
        this._rowCount = rowCount;
        this._rowWords = (rowCount + 31) >> 5;
        this._rowBits = new Uint32Array(this._rowWords * 32);
        this._rows = new Uint32Array(rowCount);
        this._lastRowsLen = 0;
        this._matchedRowsLen = 0;
        this._lastQuery = null;
        this._candidateRows = null;
        this._candidateLength = rowCount;
        this._history = [];
        if (this._mode) {
          this._objects = this._input;
          this._getters = this._keys.map(makeGetter);
        }
        if (this._mode === 2) {
          this._keysLength = keysLength;
          this._bitflags = new Int32Array(rowCount);
        }
      }
      _run(deadline) {
        if (this._done || this._error) return;
        let end = Date.now() + 4;
        let hasTime = () =>
          deadline && !deadline.didTimeout
            ? deadline.timeRemaining() > 1
            : Date.now() < end;
        try {
          this._initialize();
          do this._prepareOne();
          while (this._index < this._input.length && hasTime());
          if (this._index === this._input.length) this._complete();
          else this._schedule();
        } catch (error) {
          this._error = error;
          this._done = true;
        }
      }
      _indexRow(row, bitflags) {
        let flags = bitflags >>> 0;
        let word = row >> 5;
        let mask = 1 << (row & 31);
        let words = this._rowWords;
        let bits = this._rowBits;
        while (flags) {
          let lowest = flags & -flags;
          let bit = 31 - Math.clz32(lowest);
          bits[bit * words + word] |= mask;
          flags = (flags & (flags - 1)) >>> 0;
        }
      }
      _prepareOne() {
        let i = this._index++;
        let mode = this._mode;
        let obj = this._input[i];
        let keysLength = mode === 2 ? this._keysLength : 1;
        let bitflags = 0;
        for (let k = 0; k < keysLength; k++) {
          let value =
            mode === 0
              ? obj
              : this._getters[k] === null
                ? obj[this._keys[k]]
                : this._getters[k](obj);
          let row = mode === 2 ? i * keysLength + k : i;
          let prepared = (this._targets[row] = value
            ? prepTarget(value)
            : noTarget);
          if (prepared !== noTarget)
            indexBeginnings(
              prepared,
              this._first,
              row,
              this._buildingBeginnings,
            );
          this._offsets[row + 1] = this._buildingBeginnings.length;
          bitflags |= prepared._bitflags;
        }
        if (mode === 2) this._bitflags[i] = bitflags;
        this._indexRow(i, bitflags);
      }
      _complete() {
        this._beginnings = Uint16Array.from(this._buildingBeginnings);
        this._buildingBeginnings =
          this._input =
          this._getters =
          this._keys =
            null;
        this._done = true;
      }
      _bitOffsets(bitflags) {
        let offsetsLen = 0;
        let words = this._rowWords;
        for (let bit = 0; bit < 32; bit++)
          if (bitflags & (1 << bit))
            candidateBitOffsets[offsetsLen++] = bit * words;
        return offsetsLen;
      }
      _matchRows(bitflags, fill = false, stop = INF) {
        let offsetsLen = this._bitOffsets(bitflags);
        if (!offsetsLen) {
          if (fill) {
            this._candidateRows = null;
            this._candidateLength = this._rowCount;
          }
          return this._rowCount;
        }
        let bits = this._rowBits;
        let words = this._rowWords;
        let rowsLen = 0;
        for (let word = 0; word < words; word++) {
          let matches = bits[candidateBitOffsets[0] + word];
          for (let i = 1; i < offsetsLen && matches; i++)
            matches &= bits[candidateBitOffsets[i] + word];
          if (!fill) {
            rowsLen += bitCount(matches);
            if (rowsLen >= stop) return rowsLen;
            continue;
          }
          while (matches) {
            let lowest = matches & -matches;
            this._rows[rowsLen++] = (word << 5) + 31 - Math.clz32(lowest);
            matches = (matches & (matches - 1)) >>> 0;
          }
        }
        if (fill) {
          this._candidateRows = this._rows;
          this._candidateLength = rowsLen;
        }
        return rowsLen;
      }
      _beginSearch(query) {
        this._matchedRowsLen = 0;
        let previousQuery = this._lastQuery;
        let previousLength = this._lastRowsLen;
        this._lastQuery = null;
        let bitflags = query.bitflags >>> 0;
        if (previousQuery !== null && query._lower.startsWith(previousQuery)) {
          if (
            previousLength <= this._matchRows(bitflags, false, previousLength)
          ) {
            this._candidateRows = this._rows;
            this._candidateLength = previousLength;
            return;
          }
        }
        this._matchRows(bitflags, true);
      }
      _endSearch(query) {
        this._lastRowsLen = this._matchedRowsLen;
        this._matchedRowsLen = 0;
        this._lastQuery = query._lower || null;
        this._candidateRows = null;
        this._candidateLength = 0;
      }
      _backtrack(query, options) {
        let history = this._history;
        if (
          history.length < 2 ||
          options?.scoreFn ||
          options?.threshold !== void 0
        )
          return null;
        let limit = getLimit(options);
        if (limit === INF) return null;
        let current = history[history.length - 1];
        let value = query._lower;
        if (
          current.query === value &&
          current.limit === limit &&
          current.results
        )
          return copyResults(current.results);
        if (
          value.length >= current.query.length ||
          !current.query.startsWith(value)
        )
          return null;
        let i = history.length - 2;
        while (i >= 0 && history[i].query.length > value.length) i--;
        let entry = history[i];
        if (!entry || entry.query !== value || entry.limit !== limit)
          return null;
        history.length = i + 1;
        if (!entry.results) return null;
        this._resetSearch();
        return copyResults(entry.results);
      }
      _remember(query, results, options) {
        let history = this._history;
        let limit = getLimit(options);
        if (
          options?.scoreFn ||
          options?.threshold !== void 0 ||
          limit === INF ||
          results.length > 256
        ) {
          history.length = 0;
          return;
        }
        let value = query._lower;
        let last = history[history.length - 1];
        if (last && !value.startsWith(last.query)) history.length = 0;
        else if (last?.query === value && last.limit === limit) history.pop();
        history.push({
          query: value,
          limit,
          results: value.length <= 32 ? copyResults(results) : null,
        });
      }
      _resetSearch() {
        this._lastQuery = null;
        this._lastRowsLen = this._matchedRowsLen = this._candidateLength = 0;
        this._candidateRows = null;
      }
      _finish() {
        if (this._error) throw this._error;
        if (this._done) return;
        this._cancel();
        try {
          this._initialize();
          while (this._index < this._input.length) this._prepareOne();
          this._complete();
        } catch (error) {
          this._error = error;
          this._done = true;
          throw error;
        }
      }
    };
    function copyResult(result) {
      if (result === noTarget) return noTarget;
      if (result instanceof KeysResult) {
        let copy = result.map(copyResult);
        copy.obj = result.obj;
        copy._score = result._score;
        if (result._partWinners) copy._partWinners = true;
        return copy;
      }
      let copy = materialize(result, result.obj);
      if (result._bestKeyScore !== void 0)
        copy._bestKeyScore = result._bestKeyScore;
      let indexes = result._indexes;
      copy._indexes = indexes.slice(0, indexes.len ?? indexes.length);
      copy._indexes.len = copy._indexes.length;
      return copy;
    }
    function copyResults(results) {
      let copies = results.map(copyResult);
      copies.total = results.total;
      return copies;
    }
    function prepTarget(target) {
      if (isPrepared(target)) target = target.target;
      else if (typeof target === `number`) target = `` + target;
      else if (typeof target !== `string`) target = ``;
      let info = lowerInfo(target);
      return newResult(
        target,
        -INF,
        null,
        info._lower,
        info.lowerCodes,
        info.bitflags,
      );
    }
    function prepQuery(search) {
      if (typeof search === `number`) search = `` + search;
      else if (typeof search !== `string`) search = ``;
      search = remapChars(search).trim();
      let info = lowerInfoRemapped(search);
      info.bitflags &= ~SPACE_BIT;
      info.parts = info.hasSpace
        ? [...new Set(info._lower.split(/\s+/))].map(prepQuery)
        : [];
      return info;
    }
    function getPrepared(target) {
      if (target.length > 999) return prepTarget(target);
      let prepared = targetCache.get(target);
      if (prepared === void 0)
        targetCache.set(target, (prepared = prepTarget(target)));
      return prepared;
    }
    function getQuery(search) {
      if (search.length > 999) return prepQuery(search);
      let prepared = searchCache.get(search);
      if (prepared === void 0) {
        if (searchCache.size >= 512) searchCache.clear();
        searchCache.set(search, (prepared = prepQuery(search)));
      }
      return prepared;
    }
    function scanBeginnings(prepared, visit) {
      let target = remapChars(prepared.target);
      let wasUpper = false;
      let wasAlnum = false;
      let count = 0;
      for (let i = 0; i < target.length; i++) {
        let code = target.charCodeAt(i);
        let upper = code >= 65 && code <= 90;
        let alnum =
          upper || (code >= 97 && code <= 122) || (code >= 48 && code <= 57);
        let beginning = (upper && !wasUpper) || !wasAlnum || !alnum;
        wasUpper = upper;
        wasAlnum = alnum;
        if (beginning) {
          count++;
          visit(i);
        }
      }
      prepared._beginningsLen = count;
    }
    function indexBeginnings(prepared, firstTable, row, packed) {
      if (prepared.target.length >= 65535) return;
      let target = remapChars(prepared.target);
      let lowerCodes = prepared._targetLowerCodes;
      let offset = row * 26;
      let wasUpper = false;
      let wasAlnum = false;
      let count = 0;
      for (let i = 0; i < target.length; i++) {
        let code = target.charCodeAt(i);
        let upper = code >= 65 && code <= 90;
        let alnum =
          upper || (code >= 97 && code <= 122) || (code >= 48 && code <= 57);
        let beginning = (upper && !wasUpper) || !wasAlnum || !alnum;
        wasUpper = upper;
        wasAlnum = alnum;
        if (!beginning) continue;
        count++;
        packed.push(i);
        code = lowerCodes[i];
        if (code >= 97 && code <= 122) {
          let slot = offset + code - 97;
          if (firstTable[slot] === 0) firstTable[slot] = i + 1;
        }
      }
      prepared._beginningsLen = count;
    }
    function prepareSingleMatch(prepared, searchCode, fallbackIndex) {
      let matchI = fallbackIndex;
      let strict = false;
      scanBeginnings(prepared, (i) => {
        if (!strict && searchCode === prepared._targetLowerCodes[i]) {
          matchI = i;
          strict = true;
        }
      });
      prepared._singleMatchCode = searchCode;
      prepared._singleMatchIndex = matchI;
      prepared._singleMatchStrict = strict;
    }
    function makeBeginnings(prepared) {
      let beginnings = [];
      scanBeginnings(prepared, (i) => beginnings.push(i));
      return beginnings;
    }
    function makeNextBeginnings(prepared) {
      let next = [];
      let fill = 0;
      scanBeginnings(prepared, (i) => {
        for (; fill < i; fill++) next[fill] = i;
      });
      for (; fill < prepared.target.length; fill++)
        next[fill] = prepared.target.length;
      return next;
    }
    function remapCharacter(char) {
      let remapped = remappings[char];
      if (remapped !== void 0) return remapped;
      if (char.charCodeAt(0) < 128) return char;
      remapped = char.normalize(`NFKD`).replace(/[\u0300-\u036f]/g, ``);
      return remapped.length === 1 ? remapped : char;
    }
    function remapChars(value) {
      if (customAsciiRemappings)
        return value.replace(/[\s\S]/g, remapCharacter);
      return /[^\x00-\x7F]|[\\"`]/.test(value)
        ? value.replace(/[^\x00-\x7F]|[\\"`]/g, remapCharacter)
        : value;
    }
    function lowerInfo(value) {
      return lowerInfoRemapped(remapChars(value));
    }
    function lowerInfoRemapped(value) {
      let lower = value.toLowerCase();
      let lowerCodes = [];
      let bitflags = 0;
      let hasSpace = false;
      for (let i = 0; i < lower.length; i++) {
        let code = (lowerCodes[i] = lower.charCodeAt(i));
        if (code === 32) {
          hasSpace = true;
          bitflags |= SPACE_BIT;
          continue;
        }
        let bit =
          code >= 97 && code <= 122
            ? code - 97
            : code >= 48 && code <= 57
              ? 26
              : code <= 127
                ? 30
                : 31;
        bitflags |= 1 << bit;
      }
      return { lowerCodes, bitflags, hasSpace, _lower: lower };
    }
    var Result = class {
      get ["indexes"]() {
        return this._indexes.slice(0, this._indexes.len).sort((a, b) => a - b);
      }
      set ["indexes"](value) {
        this._indexes = value;
      }
      ["highlight"](open, close, threshold) {
        return highlight(this, open, close, threshold);
      }
      get ["score"]() {
        return normalizeScore(this._score);
      }
    };
    var KeysResult = class extends Array {
      get ["score"]() {
        return normalizeScore(this._score);
      }
    };
    function newResult(
      target,
      score = -INF,
      obj = null,
      lower = ``,
      lowerCodes = null,
      bitflags = 0,
    ) {
      let result = new Result();
      result.target = target;
      result.obj = obj;
      result._score = score;
      result._indexes = [];
      result._targetLower = lower;
      result._targetLowerCodes = lowerCodes;
      result._nextBeginningIndexes = null;
      result._beginnings = null;
      result._beginningsLen = 0;
      result._singleMatchCode = result._singleMatchIndex = -1;
      result._singleMatchStrict = false;
      result._bitflags = bitflags;
      return result;
    }
    function materialize(prepared, obj = null) {
      let result = new Result();
      result.target = prepared.target;
      result.obj = obj;
      result._score = prepared._score;
      result._indexes = prepared._indexes;
      return result;
    }
    function markBestKeyScore(result) {
      let best = -INF;
      for (let i = 0; i < result.length; i++)
        if (result[i] !== noTarget && result[i]._score > best)
          best = result[i]._score;
      for (let i = 0; i < result.length; i++)
        if (result[i] !== noTarget) result[i]._bestKeyScore = best;
      return result;
    }
    function captureKeysResult(
      matches,
      keysLength,
      obj,
      score,
      partWinners = false,
    ) {
      let result = new KeysResult(keysLength);
      for (let k = 0; k < keysLength; k++) result[k] = matches[k];
      result.obj = obj;
      result._score = score;
      if (partWinners) result._partWinners = true;
      return result;
    }
    let normalizeScore = (value) =>
      value === -INF
        ? 0
        : value > 1
          ? value
          : Math.E ** (((-value + 1) ** 0.04307 - 1) * -2);
    let denormalizeScore = (value) =>
      value === 0
        ? -INF
        : value > 1
          ? value
          : 1 - Math.pow(Math.log(value) / -2 + 1, 1 / 0.04307);
    let GOOD_PART_SCORE = denormalizeScore(0.5);
    let isPrepared = (value) =>
      typeof value === `object` && typeof value?._bitflags === `number`;
    function makeGetter(key) {
      if (typeof key === `function`) return key;
      let path = Array.isArray(key)
        ? key
        : typeof key === `string` && key.includes(`.`)
          ? key.split(`.`)
          : null;
      if (path === null) return null;
      return (obj) => {
        if (path !== key) {
          let direct = obj[key];
          if (direct !== void 0) return direct;
        }
        for (let i = 0; obj && i < path.length; i++) obj = obj[path[i]];
        return obj;
      };
    }
    function scoreCeiling(searchLen, targetLen) {
      let lengthPenalty = (targetLen - searchLen) / 2;
      let bonus = 1 + searchLen * searchLen;
      let score = -lengthPenalty - lengthPenalty / (bonus * bonus);
      return score + Math.min(4, -score / 2);
    }
    function bitCount(value) {
      value -= (value >>> 1) & 1431655765;
      value = (value & 858993459) + ((value >>> 2) & 858993459);
      return (((value + (value >>> 4)) & 252645135) * 16843009) >>> 24;
    }
    function lowerBound(values, start, end, value) {
      while (start < end) {
        let middle = (start + end) >> 1;
        if (values[middle] < value) start = middle + 1;
        else end = middle;
      }
      return start;
    }
    function nextBeginning(indexes, start, end, index, targetLen) {
      let next = lowerBound(indexes, start, end, index + 1);
      return next < end ? indexes[next] : targetLen;
    }
    function isBeginning(indexes, start, end, index) {
      let found = lowerBound(indexes, start, end, index);
      return found < end && indexes[found] === index;
    }
    function getLimit(options) {
      return (options?.limit ?? 10) || INF;
    }
    function scheduleTask(run) {
      let id;
      if (typeof requestIdleCallback === `function`) {
        id = requestIdleCallback(run, { timeout: 100 });
        return () =>
          typeof cancelIdleCallback === `function` && cancelIdleCallback(id);
      }
      if (typeof setImmediate === `function`) {
        id = setImmediate(run);
        return () => typeof clearImmediate === `function` && clearImmediate(id);
      }
      id = setTimeout(run);
      return () => clearTimeout(id);
    }
    function createHeap() {
      let items = [];
      let length = 0;
      function down() {
        let index = 0;
        let item = items[0];
        for (let child = 1; child < length; child = 1 + index * 2) {
          let right = child + 1;
          index =
            right < length && items[right]._score < items[child]._score
              ? right
              : child;
          items[(index - 1) >> 1] = items[index];
        }
        for (
          let parent = (index - 1) >> 1;
          index > 0 && item._score < items[parent]._score;
          parent = ((index = parent) - 1) >> 1
        )
          items[index] = items[parent];
        items[index] = item;
      }
      return {
        add(item) {
          let index = length++;
          for (
            let parent = (index - 1) >> 1;
            index > 0 && item._score < items[parent]._score;
            parent = ((index = parent) - 1) >> 1
          )
            items[index] = items[parent];
          items[index] = item;
        },
        poll() {
          if (!length) return;
          let root = items[0];
          let last = items[--length];
          items[length] = void 0;
          if (length) {
            items[0] = last;
            down();
          }
          return root;
        },
        peek() {
          return length ? items[0] : void 0;
        },
        replaceTop(item) {
          items[0] = item;
          down();
        },
        clear() {
          items.length = length = 0;
        },
      };
    }
    let INF = Infinity;
    let SPACE_BIT = 1 << 27;
    let noResults = [];
    noResults.total = 0;
    let targetCache = new Map(),
      searchCache = new Map();
    let simpleMatch = [],
      strictMatch = [];
    let seen = [],
      seenAt = [];
    let changes = [],
      partials = [],
      spaceScores = [];
    let partIndexes = [],
      winnerIndexes = [],
      winnerScores = [],
      winnerKeys = [];
    let keyTargets = [],
      keyResults = [];
    let candidateBitOffsets = [];
    let seenGeneration = 0;
    let remappings = {};
    let remapFrom = '\\"`‘’‚‛“”„‟«»‹›‐–—−⁄∕…øØłŁđĐðÐıħĦŧŦ';
    let remapTo = `/''''''''''''''----//.oOlLdDdDihHtT`;
    for (let i = 0; i < 35; i++) remappings[remapFrom[i]] = remapTo[i];
    let customAsciiRemappings = false;
    let heap = createHeap();
    let noTarget = prepTarget(``);
    let prunedMatch = {};
    var fuzzysort_default = {
      single,
      go,
      highlight,
      score,
      remap,
      prepare,
      snapshot,
      cleanup,
    };
    const FUZZY_PREFIX = 4;
    const FUZZY_SUBSTRING = 3;
    const FUZZY_SUBSEQUENCE = 2;
    const SUBSTRING = 1;
    const WORD_CHAR = /[\p{L}\p{N}]/u;
    const UPPER = /\p{Lu}/u;
    const LOWER = /\p{Ll}/u;
    const UNSPACED = /[\p{scx=Han}\p{scx=Hira}\p{scx=Kana}\p{scx=Hang}]/u;
    function codePointAt(text, index) {
      return String.fromCodePoint(text.codePointAt(index));
    }
    function codePointBefore(text, index) {
      const low = text.charCodeAt(index - 1);
      return codePointAt(
        text,
        low >= 56320 && low <= 57343 && index >= 2 ? index - 2 : index - 1,
      );
    }
    function wordStart(text, index) {
      if (index === 0) return true;
      const char = codePointAt(text, index);
      const previous = codePointBefore(text, index);
      return (
        !WORD_CHAR.test(previous) ||
        UNSPACED.test(char) ||
        (UPPER.test(char) && LOWER.test(previous))
      );
    }
    const PRINTABLE_ASCII = /^[\x20-\x7e]*$/;
    const DIACRITIC = /[\u0300-\u036f]/gu;
    const STROKED = {
      ø: `o`,
      Ø: `O`,
      ł: `l`,
      Ł: `L`,
      đ: `d`,
      Đ: `D`,
      ð: `d`,
      Ð: `D`,
      ı: `i`,
      ħ: `h`,
      Ħ: `H`,
      ŧ: `t`,
      Ŧ: `T`,
    };
    const STROKED_CHAR = /[øØłŁđĐðÐıħĦŧŦ]/gu;
    function strip(value) {
      if (PRINTABLE_ASCII.test(value)) return value;
      return value
        .normalize(`NFKD`)
        .replace(DIACRITIC, ``)
        .normalize(`NFKC`)
        .replace(STROKED_CHAR, (char) => STROKED[char]);
    }
    function fold(value) {
      return strip(value).toLowerCase();
    }
    function prepareKeys(keys, reuse, into) {
      return {
        fuzzy: (keys.fuzzy ?? []).flatMap((value) => {
          if (value === void 0 || value === ``) return [];
          let name = into.fuzzy.get(value) ?? reuse?.fuzzy.get(value);
          if (name === void 0) {
            const stripped = strip(value);
            name = {
              stripped,
              folded: stripped.toLowerCase(),
              starts: void 0,
              tails: new Map(),
            };
          }
          into.fuzzy.set(value, name);
          return [name];
        }),
        substring: (keys.substring ?? []).flatMap((value) => {
          if (value === void 0 || value === ``) return [];
          const folded =
            into.substring.get(value) ??
            reuse?.substring.get(value) ??
            fold(value);
          into.substring.set(value, folded);
          return [folded];
        }),
      };
    }
    function build(items, keys, reuse) {
      const preparations = { fuzzy: new Map(), substring: new Map() };
      return {
        keys: items.map((item) => prepareKeys(keys(item), reuse, preparations)),
        preparations,
      };
    }
    function inOrder(term, text) {
      let at = 0;
      for (const char of term) {
        at = text.indexOf(char, at);
        if (at === -1) return false;
        at += char.length;
      }
      return true;
    }
    function fuzzyNameScore(term, name) {
      if (!inOrder(term.folded, name.folded)) return void 0;
      if (name.starts === void 0) {
        const starts = [];
        let index = 0;
        for (const char of name.stripped) {
          if (wordStart(name.stripped, index)) starts.push(index);
          index += char.length;
        }
        name.starts = starts;
      }
      const first = codePointAt(term.stripped, 0).toLowerCase();
      let best;
      for (const start of name.starts) {
        if (codePointAt(name.stripped, start).toLowerCase() !== first) continue;
        let tail = name.tails.get(start);
        if (tail === void 0) {
          tail = fuzzysort_default.prepare(name.stripped.slice(start));
          name.tails.set(start, tail);
        }
        const result = fuzzysort_default.single(term.stripped, tail);
        if (
          result !== null &&
          wordStart(name.stripped, start + result.indexes[0])
        )
          best = best === void 0 ? result.score : Math.max(best, result.score);
      }
      return best;
    }
    function termScore(term, keys) {
      let best;
      const take = (score) => {
        best = best === void 0 ? score : Math.max(best, score);
      };
      for (const name of keys.fuzzy) {
        const at = name.folded.indexOf(term.folded);
        if (at === 0) take(FUZZY_PREFIX);
        else if (at > 0) take(FUZZY_SUBSTRING);
        else {
          const score = fuzzyNameScore(term, name);
          if (score !== void 0) take(FUZZY_SUBSEQUENCE + Math.min(score, 0.99));
        }
      }
      for (const text of keys.substring)
        if (text.includes(term.folded)) take(SUBSTRING);
      return best;
    }
    var TextSearchIndex = class TextSearchIndex {
      #items;
      #keys;
      #preparations;
      constructor(items, keys) {
        const built = build(items, keys, void 0);
        this.#items = items;
        this.#keys = built.keys;
        this.#preparations = built.preparations;
      }
      update(items, keys) {
        const next = new TextSearchIndex([], keys);
        const built = build(items, keys, this.#preparations);
        next.#items = items;
        next.#keys = built.keys;
        next.#preparations = built.preparations;
        return next;
      }
      search(query) {
        const terms = query
          .trim()
          .split(/\s+/u)
          .map((term) => ({ stripped: strip(term), folded: fold(term) }))
          .filter((term) => term.folded !== ``);
        if (terms.length === 0) return this.#items;
        const ranked = [];
        this.#keys.forEach((itemKeys, index) => {
          let score = 0;
          for (const term of terms) {
            const hit = termScore(term, itemKeys);
            if (hit === void 0) return;
            score += hit;
          }
          ranked.push({ index, score });
        });
        ranked.sort(
          (left, right) => right.score - left.score || left.index - right.index,
        );
        return ranked.map((entry) => this.#items[entry.index]);
      }
    };
    function orderModelProviders(groups) {
      return groups.toSorted(
        (left, right) =>
          (left.id === `deepseek-account`
            ? 0
            : left.id === `deepseek-official`
              ? 1
              : 2) -
          (right.id === `deepseek-account`
            ? 0
            : right.id === `deepseek-official`
              ? 1
              : 2),
      );
    }
    const ROOT_PANE = { kind: `root` };
    const MODEL_PANE = { kind: `model` };
    const EFFORT_PANE = { kind: `effort` };
    const OFF_HIDDEN_PROVIDERS = new Set([
      `deepseek-account`,
      `deepseek-official`,
    ]);
    function GroupedModelSelect({
      locked,
      available,
      directory,
      load,
      select,
      resolveText,
      t,
      renderSlot,
      useMobile,
      useDocumentPortal,
    }) {
      const state = (0, react.useSyncExternalStore)(
        (fn) => directory.subscribe(fn),
        () => directory.getSnapshot(),
      );
      const mobile = useMobile();
      const Portal = useDocumentPortal();
      const [open, setOpen] = (0, react.useState)(false);
      const [pane, setPane] = (0, react.useState)(ROOT_PANE);
      const [query, setQuery] = (0, react.useState)(``);
      const [highlightedIndex, setHighlightedIndex] = (0, react.useState)(null);
      const [selectionFocus, setSelectionFocus] = (0, react.useState)(false);
      const lastActionRef = (0, react.useRef)(`load`);
      const [toast, setToast] = (0, react.useState)(null);
      const toastSeq = (0, react.useRef)(0);
      const rootRef = (0, react.useRef)(null);
      const triggerRef = (0, react.useRef)(null);
      const searchRef = (0, react.useRef)(null);
      const menuRef = (0, react.useRef)(null);
      const groupsRef = (0, react.useRef)(null);
      const itemRefs = (0, react.useRef)([]);
      const id = (0, react.useId)();
      const anchorStyle = {
        "--dsh-model-anchor": `--dsh-model-${id.replace(/[^\w-]/g, ``)}`,
      };
      const accountProviderName = t(`provider.account`);
      const groups = (0, react.useMemo)(
        () =>
          orderModelProviders(state.groups).map((group) => ({
            ...group,
            provider: {
              id: group.id,
              name:
                group.id === `deepseek-account`
                  ? accountProviderName
                  : group.name,
            },
          })),
        [state.groups, accountProviderName],
      );
      const choices = (0, react.useMemo)(
        () =>
          groups.flatMap((group) =>
            group.models.map((model) => ({
              group,
              model,
              selection: {
                provider: group.id,
                model: model.id,
                ...(model.reasoning?.defaultEffort === void 0
                  ? {}
                  : { reasoningEffort: model.reasoning.defaultEffort }),
              },
            })),
          ),
        [groups],
      );
      const showSearch = choices.length > 4;
      const displayGroups = (0, react.useMemo)(() => groupChoices(
        groups, group => group.provider.name, source => t('pixel.source.' + source),
      ), [groups, t]);
      const groupIndexes = (0, react.useMemo)(() => displayGroups.map(group => ({
        group, index: new TextSearchIndex(group.rows, row => ({
          fuzzy: [row.name, row.model.id], substring: [row.model.description],
        })),
      })), [displayGroups]);
      const filteredGroups = (0, react.useMemo)(() => groupIndexes.map(({ group, index }) => ({
        ...group, rows: index.search(showSearch ? query : ''),
      })).filter(group => group.rows.length > 0), [groupIndexes, query, showSearch]);
      const visibleModels = (0, react.useMemo)(() => filteredGroups.flatMap(group =>
        group.rows.map(({ provider, model }) => ({ provider: provider.id, model: model.id })),
      ), [filteredGroups]);
      const currentVisibleIndex = visibleModels.findIndex(
        (model) =>
          model.provider === state.current?.provider &&
          model.model === state.current.model,
      );
      const activeModelIndex = Math.min(
        highlightedIndex ?? Math.max(0, currentVisibleIndex),
        visibleModels.length - 1,
      );
      const currentChoice =
        choices[
          state.current === null
            ? -1
            : choices.findIndex(
                (c) =>
                  c.selection.provider === state.current?.provider &&
                  c.selection.model === state.current.model,
              )
        ];
      const reasoning = currentChoice?.model.reasoning;
      const effectiveEffort =
        state.current?.reasoningEffort ?? reasoning?.defaultEffort;
      const effortLabel =
        currentChoice === void 0
          ? void 0
          : reasoning === void 0
            ? state.retainedEffort
            : effectiveEffort === void 0
              ? t(`effort.providerDefault`)
              : (reasoning.efforts.find((level) => level.id === effectiveEffort)
                  ?.name ?? effectiveEffort);
      const hidesOff =
        currentChoice !== void 0 &&
        OFF_HIDDEN_PROVIDERS.has(currentChoice.selection.provider);
      const effortChoices = (0, react.useMemo)(() => {
        if (reasoning === void 0) return [];
        const offered = hidesOff
          ? reasoning.efforts.filter(
              (effort) =>
                effort.id !== `off` || effort.id === reasoning.defaultEffort,
            )
          : reasoning.efforts;
        return [
          ...(reasoning.defaultEffort === void 0
            ? [
                {
                  key: `provider-default`,
                  effort: void 0,
                  label: t(`effort.providerDefault`),
                },
              ]
            : []),
          ...offered.map((effort) => ({
            key: `effort:${effort.id}`,
            effort: effort.id,
            label: effort.name,
          })),
        ];
      }, [reasoning, hidesOff, t]);
      const { pending } = state;
      const busy = pending !== null;
      const reload = () => {
        lastActionRef.current = `load`;
        load();
      };
      (0, react.useEffect)(() => {
        if (!open) return;
        const closeOutside = (event) => {
          if (rootRef.current?.contains(event.target) === true) return;
          if (menuRef.current?.contains(event.target) === true) return;
          setOpen(false);
        };
        document.addEventListener(`pointerdown`, closeOutside);
        document.addEventListener(`mousedown`, closeOutside);
        return () => {
          document.removeEventListener(`pointerdown`, closeOutside);
          document.removeEventListener(`mousedown`, closeOutside);
        };
      }, [open]);
      (0, react.useLayoutEffect)(() => {
        if (!showSearch) {
          setQuery(``);
          setHighlightedIndex(null);
        }
      }, [showSearch]);
      const paneFocus = (0, react.useRef)(null);
      const previousShowSearch = (0, react.useRef)(showSearch);
      (0, react.useEffect)(() => {
        const changedSearchMode = previousShowSearch.current !== showSearch;
        previousShowSearch.current = showSearch;
        const intent =
          paneFocus.current ??
          (changedSearchMode && pane.kind === `model` ? `drill` : null);
        paneFocus.current = null;
        if (!open || intent === null) return;
        if (intent === `drill`) {
          if (pane.kind === `detail`) {
            if (menuRef.current?.contains(document.activeElement) !== true)
              (menuRef.current ?? triggerRef.current)?.focus();
            return;
          }
          if (pane.kind === `model` && showSearch && !mobile) {
            searchRef.current?.focus();
            return;
          }
          (
            menuRef.current?.querySelector(
              `[role="menuitemradio"][aria-checked="true"]:not([disabled])`,
            ) ??
            itemRefs.current.find((item) => item !== null && !item.disabled) ??
            triggerRef.current
          )?.focus();
          return;
        }
        const cell =
          intent.kind === `detail`
            ? Array.from(
                menuRef.current?.querySelectorAll(`[data-model-menu-pane]`) ??
                  [],
              ).find(
                (button) => button.dataset.modelMenuPane === intent.pane.key,
              )
            : itemRefs.current[intent.kind === `effort` ? 1 : 0];
        (cell !== null && cell !== void 0 && !cell.disabled
          ? cell
          : triggerRef.current
        )?.focus();
      }, [open, pane, showSearch, mobile]);
      (0, react.useEffect)(() => {
        const viewport = groupsRef.current;
        if (viewport === null) return;
        return (0,
        _deepseek_ai_dsh_client_ui_primitives_client.observeStickyMenuGroups)(
          viewport,
        );
      }, [available, open, pane, filteredGroups]);
      (0, react.useLayoutEffect)(() => {
        if (open && pane.kind === `model` && activeModelIndex >= 0)
          itemRefs.current[activeModelIndex]?.scrollIntoView({
            block: `nearest`,
          });
      }, [open, pane, activeModelIndex, visibleModels]);
      const changeQuery = (0, react.useCallback)((next) => {
        setQuery(next);
        setHighlightedIndex(0);
      }, []);
      const updateQuery = (0, react.useCallback)(
        (event) => {
          changeQuery(event.target.value);
        },
        [changeQuery],
      );
      const dismissToast = (0, react.useCallback)(() => {
        setToast(null);
      }, []);
      if (!available) return null;
      const show = () => {
        setSelectionFocus(false);
        triggerRef.current?.focus();
        setQuery(``);
        setHighlightedIndex(null);
        if (currentChoice === void 0) paneFocus.current = `drill`;
        setPane(currentChoice === void 0 ? MODEL_PANE : ROOT_PANE);
        setOpen(true);
        reload();
      };
      const close = (restoreFocus = false) => {
        setOpen(false);
        setPane(ROOT_PANE);
        if (restoreFocus)
          queueMicrotask(() => {
            triggerRef.current?.focus();
          });
      };
      const closeAfterSelection = () => {
        setSelectionFocus(true);
        close(true);
      };
      const drill = (next) => {
        setQuery(``);
        setHighlightedIndex(null);
        paneFocus.current = `drill`;
        setPane(next);
      };
      const back = (from) => {
        paneFocus.current = from;
        setPane(ROOT_PANE);
      };
      const controls = {
        locked: locked || busy,
        dismiss: () => {
          close();
          triggerRef.current?.focus();
        },
        reportFailure: (message) => {
          setToast({ seq: ++toastSeq.current, text: message });
        },
      };
      const moveFocus = (offset) => {
        const items = Array.from(
          menuRef.current?.querySelectorAll(
            `button[role="menuitem"]:not([disabled]), button[role="menuitemradio"]:not([disabled]), button[role="switch"]:not([disabled])`,
          ) ?? [],
        );
        if (items.length === 0) return;
        const active = items.findIndex(
          (item) => item === document.activeElement,
        );
        items[
          active === -1
            ? offset > 0
              ? 0
              : items.length - 1
            : (active + offset + items.length) % items.length
        ]?.focus();
      };
      const onRootKeyDown = (event) => {
        if (event.nativeEvent.isComposing) return;
        if (event.key === `Escape` && open) {
          event.preventDefault();
          if (
            pane.kind === `detail` ||
            (pane.kind !== `root` && currentChoice !== void 0)
          )
            back(pane);
          else close(true);
          return;
        }
        if (!open) return;
        if (pane.kind === `detail` && event.key === `Tab`) {
          event.preventDefault();
          close(true);
          return;
        }
        if (
          pane.kind === `model` &&
          showSearch &&
          (event.key === `ArrowDown` || event.key === `ArrowUp`)
        ) {
          event.preventDefault();
          if (!busy && visibleModels.length > 0) {
            setHighlightedIndex(
              (activeModelIndex +
                (event.key === `ArrowDown` ? 1 : -1) +
                visibleModels.length) %
                visibleModels.length,
            );
            searchRef.current?.focus();
          }
          return;
        }
        if (
          pane.kind === `model` &&
          showSearch &&
          event.target === searchRef.current &&
          (event.key === `Enter` || (event.key === `Tab` && !event.shiftKey))
        ) {
          if (event.key === `Tab` && visibleModels.length === 0) return;
          event.preventDefault();
          const highlighted = visibleModels[activeModelIndex];
          if (!busy && highlighted !== void 0) choose(highlighted);
          return;
        }
        if (event.key === `Tab`) {
          if (event.shiftKey) {
            event.preventDefault();
            if (pane.kind !== `root` && currentChoice !== void 0) back(pane);
            else close(true);
            return;
          }
          const focused = document.activeElement;
          const rows = Array.from(
            menuRef.current?.querySelectorAll(
              `button[role="menuitem"]:not([disabled]), button[role="menuitemradio"]:not([disabled]), button[role="switch"]:not([disabled])`,
            ) ?? [],
          );
          const row = rows.find((item) => item === focused);
          if (row !== void 0) {
            event.preventDefault();
            row.click();
            return;
          }
          if (focused !== triggerRef.current) return;
          event.preventDefault();
          if (pane.kind === `model` && showSearch) {
            setHighlightedIndex(null);
            searchRef.current?.focus();
            return;
          }
          (
            menuRef.current?.querySelector(
              `[role="menuitemradio"][aria-checked="true"]:not([disabled])`,
            ) ?? rows.find((item) => !item.disabled)
          )?.focus();
          return;
        }
        if (event.key === `ArrowDown` || event.key === `ArrowUp`) {
          event.preventDefault();
          moveFocus(event.key === `ArrowDown` ? 1 : -1);
        }
      };
      const onBlur = (event) => {
        if (pane.kind === `detail` && event.relatedTarget === null) return;
        if (
          rootRef.current?.contains(event.relatedTarget) === true ||
          menuRef.current?.contains(event.relatedTarget) === true
        )
          return;
        close();
      };
      const settleSelection = (result) => {
        if (result === void 0) return;
        if (result.ok) {
          if (rootRef.current !== null) closeAfterSelection();
          return;
        }
        const { error } = result;
        toastSeq.current += 1;
        setToast({
          seq: toastSeq.current,
          text:
            error.code === `session/writer-held`
              ? t(`error.sessionInUse`)
              : t(`error.action`, {
                  message: `${error.code}: ${error.message}`,
                }),
        });
      };
      const submit = (selection) => {
        lastActionRef.current = `select`;
        setSelectionFocus(true);
        triggerRef.current?.focus();
        select(selection).then(settleSelection);
      };
      const choose = (selection) => {
        if (
          state.current?.provider === selection.provider &&
          state.current.model === selection.model
        ) {
          closeAfterSelection();
          return;
        }
        submit(selection);
      };
      const chooseEffort = (effort) => {
        if (state.current === null) return;
        if (effectiveEffort === effort) {
          closeAfterSelection();
          return;
        }
        submit({
          provider: state.current.provider,
          model: state.current.model,
          ...(effort === void 0 ? {} : { reasoningEffort: effort }),
        });
      };
      const currentDisplay = displayGroups.flatMap(group => group.rows).find(({ provider, model }) =>
        provider.id === state.current?.provider && model.id === state.current.model,
      );
      const waiting = currentChoice === void 0 && state.status === `loading`;
      const modelLabel = waiting
        ? t(`trigger.loading`)
        : (currentDisplay?.name ?? t(`trigger.fallback`));
      const triggerLabel =
        effortLabel === void 0 ? modelLabel : `${modelLabel} · ${effortLabel}`;
      const triggerAria = waiting
        ? t(`trigger.loading`)
        : currentChoice === void 0
          ? t(`trigger.selectAria`)
          : effortLabel === void 0
            ? t(`trigger.aria`, { model: modelLabel })
            : t(`trigger.ariaEffort`, {
                model: modelLabel,
                effort: effortLabel,
              });
      const renderModelLabel = (provider, model, placement, selected) =>
        (0, react_jsx_runtime.jsxs)(`span`, {
          "data-provider-id": provider.id,
          "data-model-id": model.id,
          children: [placement === `option` ? null : currentDisplay?.prefix, renderSlot(
            `conversation.input.model.label`,
            { provider, model, placement, selected },
            {
              fallback:
                model.badge === void 0
                  ? model.name
                  : (0, react_jsx_runtime.jsxs)(`span`, {
                      className: ModelSelect_module_css_default.badgedName,
                      children: [
                        placement === `trigger`
                          ? (0, react_jsx_runtime.jsxs)(
                              react_jsx_runtime.Fragment,
                              {
                                children: [
                                  (0, react_jsx_runtime.jsx)(
                                    _deepseek_ai_dsh_client_ui_primitives_client.Tag,
                                    {
                                      className:
                                        ModelSelect_module_css_default.badge,
                                      tone: model.badge.tone,
                                      children: resolveText(model.badge.text),
                                    },
                                  ),
                                  ` `,
                                ],
                              },
                            )
                          : null,
                        (0, react_jsx_runtime.jsx)(`span`, {
                          className:
                            ModelSelect_module_css_default.badgedNameText,
                          children: model.name,
                        }),
                        placement === `trigger`
                          ? null
                          : (0, react_jsx_runtime.jsxs)(
                              react_jsx_runtime.Fragment,
                              {
                                children: [
                                  ` `,
                                  (0, react_jsx_runtime.jsx)(
                                    _deepseek_ai_dsh_client_ui_primitives_client.Tag,
                                    {
                                      className:
                                        ModelSelect_module_css_default.badge,
                                      tone: model.badge.tone,
                                      children: resolveText(model.badge.text),
                                    },
                                  ),
                                ],
                              },
                            ),
                      ],
                    }),
            },
          )],
        });
      let itemIndex = 0;
      let modelIndex = 0;
      const itemRef = () => {
        const at = itemIndex++;
        return (node) => {
          itemRefs.current[at] = node;
        };
      };
      return (0, react_jsx_runtime.jsxs)(`div`, {
        ref: rootRef,
        className: ModelSelect_module_css_default.root,
        onKeyDown: onRootKeyDown,
        onBlur,
        onMouseDown: (event) => {
          const target = event.target;
          if (
            target.closest?.(`button`) != null ||
            (pane.kind !== `detail` &&
              menuRef.current?.contains(event.target) === true &&
              target.closest?.(
                `a[href], input, select, textarea, [role="button"], [contenteditable], [tabindex]`,
              ) === null)
          )
            event.preventDefault();
        },
        children: [
          (0, react_jsx_runtime.jsxs)(`button`, {
            ref: triggerRef,
            type: `button`,
            className: ModelSelect_module_css_default.trigger,
            style: anchorStyle,
            "aria-label": triggerAria,
            "aria-haspopup": `menu`,
            "aria-expanded": open,
            "aria-controls": open ? `${id}-menu` : void 0,
            title: triggerLabel,
            "aria-busy": busy,
            "data-selection-focus": selectionFocus ? `` : void 0,
            onBlur: () => {
              setSelectionFocus(false);
            },
            disabled: locked,
            onClick: () => {
              if (open) close(true);
              else show();
            },
            children: [
              (0, react_jsx_runtime.jsx)(
                _deepseek_ai_dsh_client_ui_primitives_client.IconDataOutlineRegular,
                {
                  className: ModelSelect_module_css_default.triggerIcon,
                  size: 16,
                },
              ),
              (0, react_jsx_runtime.jsx)(`span`, {
                className: ModelSelect_module_css_default.triggerLabel,
                children:
                  currentChoice === void 0
                    ? modelLabel
                    : renderModelLabel(
                        currentChoice.group.provider,
                        currentChoice.model,
                        `trigger`,
                        true,
                      ),
              }),
              effortLabel !== void 0 &&
                (0, react_jsx_runtime.jsx)(`span`, {
                  className: ModelSelect_module_css_default.triggerEffort,
                  children: effortLabel,
                }),
              busy
                ? (0, react_jsx_runtime.jsx)(
                    _deepseek_ai_dsh_client_ui_primitives_client.StateDot,
                    { state: `ongoing` },
                  )
                : (0, react_jsx_runtime.jsx)(
                    _deepseek_ai_dsh_client_ui_primitives_client.IconChevronDownOutlineRegular,
                    {
                      className: clsx(
                        ModelSelect_module_css_default.chevron,
                        open && ModelSelect_module_css_default.chevronOpen,
                      ),
                    },
                  ),
            ],
          }),
          open &&
            (0, react_jsx_runtime.jsx)(Portal, {
              children: (0, react_jsx_runtime.jsxs)(
                _deepseek_ai_dsh_client_ui_primitives_client.MenuSurface,
                {
                  ref: menuRef,
                  "data-model-menu": ``,
                  tabIndex: pane.kind === `detail` ? -1 : void 0,
                  id: `${id}-menu`,
                  className: clsx(
                    ModelSelect_module_css_default.menu,
                    (pane.kind === `root` || pane.kind === `detail`) &&
                      ModelSelect_module_css_default.settingsMenu,
                  ),
                  style: anchorStyle,
                  role:
                    pane.kind === `model` || pane.kind === `detail`
                      ? `group`
                      : `menu`,
                  "aria-label":
                    pane.kind === `detail` ? pane.pane.title : t(`menu.aria`),
                  "aria-busy": state.status === `loading` || busy,
                  children: [
                    pane.kind === `root` &&
                      (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, {
                        children: [
                          (0, react_jsx_runtime.jsxs)(`button`, {
                            ref: itemRef(),
                            type: `button`,
                            role: `menuitem`,
                            className: ModelSelect_module_css_default.cell,
                            onClick: () => {
                              drill(MODEL_PANE);
                            },
                            children: [
                              (0, react_jsx_runtime.jsx)(`span`, {
                                className:
                                  ModelSelect_module_css_default.cellLabel,
                                children: t(`menu.model`),
                              }),
                              (0, react_jsx_runtime.jsx)(`span`, {
                                className:
                                  ModelSelect_module_css_default.cellValue,
                                children:
                                  currentChoice === void 0
                                    ? modelLabel
                                    : renderModelLabel(
                                        currentChoice.group.provider,
                                        currentChoice.model,
                                        `menu`,
                                        true,
                                      ),
                              }),
                              (0, react_jsx_runtime.jsx)(
                                _deepseek_ai_dsh_client_ui_primitives_client.IconChevronRightOutlineRegular,
                                {
                                  className:
                                    ModelSelect_module_css_default.cellChevron,
                                },
                              ),
                            ],
                          }),
                          reasoning !== void 0 &&
                            (0, react_jsx_runtime.jsxs)(`button`, {
                              ref: itemRef(),
                              type: `button`,
                              role: `menuitem`,
                              className: ModelSelect_module_css_default.cell,
                              onClick: () => {
                                drill(EFFORT_PANE);
                              },
                              children: [
                                (0, react_jsx_runtime.jsx)(`span`, {
                                  className:
                                    ModelSelect_module_css_default.cellLabel,
                                  children: t(`menu.effort`),
                                }),
                                (0, react_jsx_runtime.jsx)(`span`, {
                                  className:
                                    ModelSelect_module_css_default.cellValue,
                                  children: effortLabel,
                                }),
                                (0, react_jsx_runtime.jsx)(
                                  _deepseek_ai_dsh_client_ui_primitives_client.IconChevronRightOutlineRegular,
                                  {
                                    className:
                                      ModelSelect_module_css_default.cellChevron,
                                  },
                                ),
                              ],
                            }),
                          renderSlot(`conversation.input.model.options`, {
                            ...controls,
                            openPane: (pane) => {
                              drill({ kind: `detail`, pane });
                            },
                          }),
                        ],
                      }),
                    pane.kind === `model` &&
                      (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, {
                        children: [
                          showSearch &&
                            (0, react_jsx_runtime.jsxs)(`div`, {
                              className:
                                ModelSelect_module_css_default.searchRow,
                              children: [
                                (0, react_jsx_runtime.jsx)(
                                  _deepseek_ai_dsh_client_ui_primitives_client.Input,
                                  {
                                    ref: searchRef,
                                    className: clsx(
                                      ModelSelect_module_css_default.search,
                                      query !== `` &&
                                        ModelSelect_module_css_default.searchWithQuery,
                                    ),
                                    type: `text`,
                                    role: `searchbox`,
                                    "aria-label": t(`search.placeholder`),
                                    "aria-controls": `${id}-models`,
                                    "aria-activedescendant":
                                      activeModelIndex < 0
                                        ? void 0
                                        : `${id}-model-${activeModelIndex}`,
                                    placeholder: t(`search.placeholder`),
                                    value: query,
                                    readOnly: busy,
                                    onChange: updateQuery,
                                  },
                                ),
                                query !== `` &&
                                  (0, react_jsx_runtime.jsx)(`button`, {
                                    type: `button`,
                                    className:
                                      ModelSelect_module_css_default.searchClear,
                                    "aria-label": t(`search.clear`),
                                    disabled: busy,
                                    onClick: () => {
                                      changeQuery(``);
                                      searchRef.current?.focus();
                                    },
                                    children: (0, react_jsx_runtime.jsx)(
                                      _deepseek_ai_dsh_client_ui_primitives_client.IconCloseFillRegular,
                                      {},
                                    ),
                                  }),
                              ],
                            }),
                          state.status === `loading` &&
                            (0, react_jsx_runtime.jsx)(`div`, {
                              className: ModelSelect_module_css_default.status,
                              children: t(`status.loading`),
                            }),
                          state.error !== null &&
                            lastActionRef.current === `load` &&
                            (0, react_jsx_runtime.jsxs)(`div`, {
                              className: ModelSelect_module_css_default.error,
                              children: [
                                (0, react_jsx_runtime.jsx)(`span`, {
                                  children: t(`error.action`, {
                                    message: state.error,
                                  }),
                                }),
                                (0, react_jsx_runtime.jsx)(`button`, {
                                  type: `button`,
                                  className:
                                    ModelSelect_module_css_default.retry,
                                  onClick: reload,
                                  children: t(`retry`),
                                }),
                              ],
                            }),
                          state.failures.map((failure) =>
                            (0, react_jsx_runtime.jsxs)(
                              `div`,
                              {
                                className:
                                  ModelSelect_module_css_default.warning,
                                children: [
                                  (0, react_jsx_runtime.jsx)(`span`, {
                                    children: t(`warning.groupLoad`, {
                                      name:
                                        failure.id === `deepseek-account`
                                          ? t(`provider.account`)
                                          : failure.name,
                                      message: failure.message,
                                    }),
                                  }),
                                  (0, react_jsx_runtime.jsx)(`button`, {
                                    type: `button`,
                                    className:
                                      ModelSelect_module_css_default.retry,
                                    onClick: reload,
                                    children: t(`retry`),
                                  }),
                                ],
                              },
                              failure.id,
                            ),
                          ),
                          (0, react_jsx_runtime.jsx)(`div`, {
                            ref: groupsRef,
                            id: `${id}-models`,
                            className: clsx(
                              ModelSelect_module_css_default.groups,
                              `scrollable`,
                            ),
                            role: `menu`,
                            "aria-label": t(`menu.model`),
                            hidden: filteredGroups.length === 0,
                            children: filteredGroups.map((group) => {
                              return (0, react_jsx_runtime.jsx)(
                                _deepseek_ai_dsh_client_ui_primitives_client.MenuGroup,
                                {
                                  label: group.label,
                                  children: group.rows.map(({ provider, model, name, prefix }) => {
                                    const index = modelIndex++;
                                    const selected =
                                      state.current?.provider === provider.id &&
                                      state.current.model === model.id;
                                    return (0, react_jsx_runtime.jsxs)(
                                      `button`,
                                      {
                                        ref: itemRef(),
                                        type: `button`,
                                        role: `menuitemradio`,
                                        "aria-checked": selected,
                                        id: `${id}-model-${index}`,
                                        tabIndex: showSearch ? -1 : 0,
                                        onFocus: () => {
                                          setHighlightedIndex(index);
                                        },
                                        "data-highlighted":
                                          index === activeModelIndex
                                            ? ``
                                            : void 0,
                                        className: clsx(
                                          ModelSelect_module_css_default.option,
                                          ModelSelect_module_css_default.modelOption,
                                          selected &&
                                            ModelSelect_module_css_default.selected,
                                          index === activeModelIndex &&
                                            ModelSelect_module_css_default.optionActive,
                                        ),
                                        onMouseMove:
                                          busy || index === activeModelIndex
                                            ? void 0
                                            : () => {
                                                if (showSearch)
                                                  setHighlightedIndex(index);
                                                else
                                                  itemRefs.current[
                                                    index
                                                  ]?.focus();
                                              },
                                        title: name,
                                        disabled: busy,
                                        onClick: () => {
                                          choose({
                                            provider: provider.id,
                                            model: model.id,
                                          });
                                        },
                                        children: [
                                          (0, react_jsx_runtime.jsx)(`span`, {
                                            className:
                                              ModelSelect_module_css_default.optionCopy,
                                            children: (0, react_jsx_runtime.jsxs)(`span`, {
                                              className:
                                                ModelSelect_module_css_default.modelName,
                                              children: [prefix, renderModelLabel(provider, model, `option`, selected)],
                                            }),
                                          }),
                                          (0, react_jsx_runtime.jsx)(`span`, {
                                            className:
                                              ModelSelect_module_css_default.check,
                                            children:
                                              pending?.provider === provider.id &&
                                              pending.model === model.id
                                                ? (0, react_jsx_runtime.jsx)(
                                                    _deepseek_ai_dsh_client_ui_primitives_client.StateDot,
                                                    { state: `ongoing` },
                                                  )
                                                : selected
                                                  ? (0, react_jsx_runtime.jsx)(
                                                      _deepseek_ai_dsh_client_ui_primitives_client.IconCheckOutlineRegular,
                                                      {},
                                                    )
                                                  : null,
                                          }),
                                        ],
                                      },
                                      rowId(provider.id, model.id),
                                    );
                                  }),
                                },
                                group.key,
                              );
                            }),
                          }),
                          state.status === `ready` &&
                            filteredGroups.length === 0 &&
                            (0, react_jsx_runtime.jsx)(`div`, {
                              className: ModelSelect_module_css_default.empty,
                              role: `status`,
                              children: t(
                                choices.length === 0
                                  ? `empty.models`
                                  : `search.empty`,
                              ),
                            }),
                        ],
                      }),
                    pane.kind === `effort` &&
                      (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, {
                        children: [
                          state.error !== null &&
                            lastActionRef.current === `load` &&
                            (0, react_jsx_runtime.jsxs)(`div`, {
                              className: ModelSelect_module_css_default.error,
                              children: [
                                (0, react_jsx_runtime.jsx)(`span`, {
                                  children: t(`error.action`, {
                                    message: state.error,
                                  }),
                                }),
                                (0, react_jsx_runtime.jsx)(`button`, {
                                  type: `button`,
                                  className:
                                    ModelSelect_module_css_default.retry,
                                  onClick: reload,
                                  children: t(`action.reload`),
                                }),
                              ],
                            }),
                          (0, react_jsx_runtime.jsx)(`div`, {
                            className: clsx(
                              ModelSelect_module_css_default.groups,
                              `scrollable`,
                            ),
                            children:
                              effortChoices.length === 0
                                ? (0, react_jsx_runtime.jsx)(`div`, {
                                    className:
                                      ModelSelect_module_css_default.empty,
                                    children: t(`empty.efforts`),
                                  })
                                : effortChoices.map((level) =>
                                    (0, react_jsx_runtime.jsxs)(
                                      `button`,
                                      {
                                        ref: itemRef(),
                                        type: `button`,
                                        role: `menuitemradio`,
                                        "aria-checked":
                                          effectiveEffort === level.effort,
                                        className: clsx(
                                          ModelSelect_module_css_default.option,
                                          effectiveEffort === level.effort &&
                                            ModelSelect_module_css_default.selected,
                                        ),
                                        disabled: busy,
                                        onClick: () => {
                                          chooseEffort(level.effort);
                                        },
                                        children: [
                                          (0, react_jsx_runtime.jsx)(`span`, {
                                            className:
                                              ModelSelect_module_css_default.optionCopy,
                                            children: (0,
                                            react_jsx_runtime.jsx)(`span`, {
                                              className:
                                                ModelSelect_module_css_default.modelName,
                                              children: level.label,
                                            }),
                                          }),
                                          (0, react_jsx_runtime.jsx)(`span`, {
                                            className:
                                              ModelSelect_module_css_default.check,
                                            children:
                                              pending !== null &&
                                              pending.provider ===
                                                state.current?.provider &&
                                              pending.model ===
                                                state.current.model &&
                                              pending.reasoningEffort ===
                                                level.effort
                                                ? (0, react_jsx_runtime.jsx)(
                                                    _deepseek_ai_dsh_client_ui_primitives_client.StateDot,
                                                    { state: `ongoing` },
                                                  )
                                                : effectiveEffort ===
                                                    level.effort
                                                  ? (0, react_jsx_runtime.jsx)(
                                                      _deepseek_ai_dsh_client_ui_primitives_client.IconCheckOutlineRegular,
                                                      {},
                                                    )
                                                  : null,
                                          }),
                                        ],
                                      },
                                      level.key,
                                    ),
                                  ),
                          }),
                        ],
                      }),
                    pane.kind === `detail` &&
                      (0, react_jsx_runtime.jsx)(`div`, {
                        className: clsx(
                          ModelSelect_module_css_default.groups,
                          `scrollable`,
                        ),
                        children: renderSlot(
                          `conversation.input.model.pane`,
                          controls,
                          { entryKey: pane.pane.key },
                        ),
                      }),
                  ],
                },
              ),
            }),
          toast !== null &&
            (0, react_jsx_runtime.jsx)(
              _deepseek_ai_dsh_client_ui_primitives_client.Toast,
              {
                text: toast.text,
                icon: (0, react_jsx_runtime.jsx)(
                  _deepseek_ai_dsh_client_ui_primitives_client.IconWarningOutlineRegular,
                  {},
                ),
                anchor:
                  rootRef.current?.closest(`[data-composer-card]`) ?? null,
                onDone: dismissToast,
              },
              toast.seq,
            ),
        ],
      });
    }
    function rowId(providerId, modelId) {
      return `${providerId}/${modelId}`;
    }
      return { GroupedModelSelect, css };
    }
    function teamRenderer() {
    let _deepseek_ai_dsh_client_ui_primitives_client = require("@deepseek-ai/dsh-client-ui-primitives/client");
    const css = "._pixelV1Selector_root{min-width:0;position:relative}._pixelV1Selector_trigger{anchor-name:var(--dsh-model-anchor);border-radius:var(--dsw-radius-sm);min-width:0;max-width:360px;height:28px;color:var(--dsw-alias-label-secondary);cursor:pointer;background:0 0;border:none;outline:none;align-items:center;gap:4px;padding:0 4px 0 8px;font-size:13px;font-weight:400;line-height:20px;display:flex}@media (hover:hover){._pixelV1Selector_trigger:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}}._pixelV1Selector_trigger:focus-visible:not([data-selection-focus]){box-shadow:0 0 0 2px var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary))}._pixelV1Selector_trigger:disabled{color:var(--dsw-alias-label-dimmed);cursor:default}._pixelV1Selector_triggerLabel,._pixelV1Selector_triggerCaption{display:var(--dsh-composer-model-text-display,block);text-overflow:ellipsis;white-space:nowrap;min-width:0;overflow:hidden}._pixelV1Selector_trigger:not(._pixelV1Selector_teamMode) ._pixelV1Selector_triggerCaption{color:var(--dsw-alias-label-caption);flex-shrink:1000}._pixelV1Selector_triggerIcon{display:var(--dsh-composer-model-icon-display,none);flex:none;line-height:0}._pixelV1Selector_teamMode{grid-auto-flow:column;display:grid}._pixelV1Selector_teamIcon{display:var(--dsh-composer-model-text-display,contents)}._pixelV1Selector_teamMode:not(:disabled) :is(._pixelV1Selector_teamIcon,._pixelV1Selector_triggerCaption,._pixelV1Selector_triggerIcon,._pixelV1Selector_chevron){color:var(--dsw-alias-button-info-fill)}._pixelV1Selector_chevron{color:var(--dsw-alias-label-caption);flex:none;transition:transform .12s}._pixelV1Selector_chevronOpen{transform:rotate(180deg)}._pixelV1Selector_menu{box-sizing:border-box;position-anchor:var(--dsh-model-anchor);position-area:top span-left;margin:max(12px, var(--dsh-frame-overlay-top,12px)) 0 8px 12px;position-try-fallbacks:flip-inline, flip-block, flip-block flip-inline, --dsh-model-tall, --dsh-model-viewport;z-index:1100;--dsw-elevation-stroke-color:var(--dsw-alias-border-l1);width:fit-content;min-width:min(240px,100vw - 24px);max-width:min(420px,100vw - 24px,100% - 12px);height:fit-content;max-height:min(360px,100dvh - 96px);box-shadow:var(--dsw-elevation-prominent);color:var(--dsw-alias-label-primary);--dsh-scrollbar-thumb:var(--dsw-alias-scrollbar-bg-l2);--dsh-scrollbar-thumb-hover:var(--dsw-alias-scrollbar-hover-l2);border:0;flex-direction:column;place-self:safe end;padding:4px;display:flex;position:fixed;overflow:hidden}._pixelV1Selector_settingsMenu{width:min(240px,100vw - 24px)}@position-try --dsh-model-tall{position-area:span-all span-left;margin:max(12px, var(--dsh-frame-overlay-top,12px)) 0 12px 12px;align-self:safe start;max-height:min(360px, calc(100dvh - 12px - max(12px, var(--dsh-frame-overlay-top,12px))))}@position-try --dsh-model-viewport{position-area:span-all;margin:max(12px, var(--dsh-frame-overlay-top,12px)) 12px 12px;align-self:safe start;justify-self:safe start;max-height:min(360px, calc(100dvh - 12px - max(12px, var(--dsh-frame-overlay-top,12px))))}._pixelV1Selector_status,._pixelV1Selector_empty{color:var(--dsw-alias-label-tertiary);padding:8px;font-size:12px;line-height:18px}._pixelV1Selector_error,._pixelV1Selector_warning{border-radius:var(--dsw-radius-md);background:var(--dsw-alias-interactive-bg-hover-danger);color:var(--dsw-alias-state-error-primary);justify-content:space-between;align-items:flex-start;gap:6px;margin-bottom:3px;padding:6px 7px;font-size:11px;line-height:16px;display:flex}._pixelV1Selector_warning{background:var(--dsw-alias-bg-module-platform);color:var(--dsw-alias-state-warn-label)}._pixelV1Selector_retry{color:inherit;font:inherit;cursor:pointer;background:0 0;border:none;flex:none;padding:0;font-weight:600}._pixelV1Selector_searchRow{flex-shrink:0;margin:2px 0 3px;position:relative}._pixelV1Selector_searchRow ._pixelV1Selector_search{border-radius:var(--dsw-radius-md);background:0 0;border:0 solid #0000;height:auto;padding:5px 7px;display:flex}._pixelV1Selector_searchRow ._pixelV1Selector_searchWithQuery{padding-right:34px}._pixelV1Selector_searchClear{corner-shape:round;width:24px;height:24px;color:var(--dsw-alias-label-secondary);cursor:pointer;background:0 0;border:none;border-radius:50%;justify-content:center;align-items:center;padding:0;display:inline-flex;position:absolute;top:50%;right:4px;transform:translateY(-50%)}._pixelV1Selector_searchClear:focus-visible{background:var(--dsw-alias-interactive-bg-hover);outline:none}@media (hover:hover){._pixelV1Selector_searchClear:hover{background:var(--dsw-alias-interactive-bg-hover);outline:none}}._pixelV1Selector_searchRow ._pixelV1Selector_search:focus-within{border-color:#0000}._pixelV1Selector_searchRow ._pixelV1Selector_search input{padding:0;font-size:12px;line-height:normal}@media (pointer:coarse){._pixelV1Selector_searchRow ._pixelV1Selector_search input{font-size:16px}}._pixelV1Selector_searchRow ._pixelV1Selector_search input::placeholder{color:var(--dsw-alias-label-caption)}._pixelV1Selector_groups:not([hidden]){min-height:0;overflow:hidden auto}._pixelV1Selector_option{box-sizing:border-box;border-radius:var(--dsw-radius-md);width:auto;min-width:100%;min-height:34px;color:inherit;text-align:left;cursor:pointer;background:0 0;border:none;outline:none;align-items:center;gap:6px;padding:5px 7px;display:flex}._pixelV1Selector_option:focus-visible,._pixelV1Selector_optionActive:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}._pixelV1Selector_modelOption{max-width:100%}@media (hover:hover){._pixelV1Selector_option:not(._pixelV1Selector_modelOption):hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}}._pixelV1Selector_selected{background:0 0}._pixelV1Selector_option:disabled{color:var(--dsw-alias-label-dimmed);cursor:default}._pixelV1Selector_optionCopy{flex-direction:column;flex:1;min-width:0;display:flex}._pixelV1Selector_modelName{color:inherit;text-overflow:ellipsis;white-space:nowrap;font-size:13px;font-weight:400;line-height:18px;overflow:hidden}._pixelV1Selector_badgedName{vertical-align:baseline;white-space:nowrap;align-items:center;gap:4px;max-width:100%;display:inline-flex}._pixelV1Selector_badgedNameText{text-overflow:ellipsis;min-width:0;overflow:hidden}._pixelV1Selector_badge{flex:none}._pixelV1Selector_check{color:var(--dsw-alias-label-primary);flex:0 0 14px;place-items:center;display:grid}._pixelV1Selector_check svg{width:14px;height:14px}._pixelV1Selector_cell{box-sizing:border-box;border-radius:var(--dsw-radius-md);width:auto;min-width:100%;height:34px;color:var(--dsw-alias-label-primary);cursor:pointer;text-align:left;background:0 0;border:none;outline:none;align-items:center;gap:6px;padding:0 8px;font-size:13px;line-height:20px;display:flex}._pixelV1Selector_cell:focus-visible{background:var(--dsw-alias-interactive-bg-hover)}@media (hover:hover){._pixelV1Selector_cell:hover{background:var(--dsw-alias-interactive-bg-hover)}}._pixelV1Selector_cellLabel{white-space:nowrap;flex:none}._pixelV1Selector_cellValue{text-overflow:ellipsis;white-space:nowrap;text-align:right;min-width:0;color:var(--dsw-alias-label-tertiary);flex:auto;overflow:hidden}._pixelV1Selector_cellChevron{width:12px;height:12px;color:var(--dsw-alias-label-tertiary);flex:none}";
    function priority(id) {
      if (id === `deepseek-account`) return 0;
      if (id === `deepseek-official`) return 1;
      return 2;
    }
    function pickerGroups(groups, accountName) {
      return groups
        .toSorted((a, b) => priority(a.id) - priority(b.id))
        .map((group) =>
          group.id === `deepseek-account`
            ? { ...group, name: accountName }
            : group,
        );
    }
    function r(e) {
      var t,
        f,
        n = ``;
      if (`string` == typeof e || `number` == typeof e) n += e;
      else if (`object` == typeof e)
        if (Array.isArray(e)) {
          var o = e.length;
          for (t = 0; t < o; t++)
            e[t] && (f = r(e[t])) && (n && (n += ` `), (n += f));
        } else for (f in e) e[f] && (n && (n += ` `), (n += f));
      return n;
    }
    function clsx() {
      for (var e, t, f = 0, n = ``, o = arguments.length; f < o; f++)
        (e = arguments[f]) && (t = r(e)) && (n && (n += ` `), (n += t));
      return n;
    }
    var ModelSelect_module_css_default = {
      badge: `_pixelV1Selector_badge`,
      badgedName: `_pixelV1Selector_badgedName`,
      badgedNameText: `_pixelV1Selector_badgedNameText`,
      cell: `_pixelV1Selector_cell`,
      cellChevron: `_pixelV1Selector_cellChevron`,
      cellLabel: `_pixelV1Selector_cellLabel`,
      cellValue: `_pixelV1Selector_cellValue`,
      check: `_pixelV1Selector_check`,
      chevron: `_pixelV1Selector_chevron`,
      chevronOpen: `_pixelV1Selector_chevronOpen`,
      empty: `_pixelV1Selector_empty`,
      error: `_pixelV1Selector_error`,
      groups: `_pixelV1Selector_groups`,
      menu: `_pixelV1Selector_menu`,
      modelName: `_pixelV1Selector_modelName`,
      modelOption: `_pixelV1Selector_modelOption`,
      option: `_pixelV1Selector_option`,
      optionActive: `_pixelV1Selector_optionActive`,
      optionCopy: `_pixelV1Selector_optionCopy`,
      retry: `_pixelV1Selector_retry`,
      root: `_pixelV1Selector_root`,
      search: `_pixelV1Selector_search`,
      searchClear: `_pixelV1Selector_searchClear`,
      searchRow: `_pixelV1Selector_searchRow`,
      searchWithQuery: `_pixelV1Selector_searchWithQuery`,
      selected: `_pixelV1Selector_selected`,
      settingsMenu: `_pixelV1Selector_settingsMenu`,
      status: `_pixelV1Selector_status`,
      teamIcon: `_pixelV1Selector_teamIcon`,
      teamMode: `_pixelV1Selector_teamMode`,
      trigger: `_pixelV1Selector_trigger`,
      triggerCaption: `_pixelV1Selector_triggerCaption`,
      triggerIcon: `_pixelV1Selector_triggerIcon`,
      triggerLabel: `_pixelV1Selector_triggerLabel`,
      warning: `_pixelV1Selector_warning`,
    };
    function single(search, target) {
      if (!search || !target) return null;
      let query = getQuery(search);
      if (!isPrepared(target)) target = getPrepared(target);
      if ((query.bitflags & target._bitflags) !== query.bitflags) return null;
      let result =
        !query.hasSpace && query.lowerCodes.length === 2
          ? algorithm2(query, target)
          : algorithm(query, target);
      return result && materialize(result);
    }
    function go(search, targets, options) {
      if (targets instanceof SnapshotTargets)
        return goSnapshot(search, targets, options);
      let key = options?.key;
      let keys = !key && options?.keys;
      let firstTarget = targets[0];
      if (
        !key &&
        !keys &&
        typeof firstTarget === `object` &&
        firstTarget !== null &&
        !isPrepared(firstTarget)
      )
        throw new Error(
          `fuzzysort: key or keys is required when searching object targets`,
        );
      if (!search) return all(targets, options);
      let query = getQuery(search);
      if (keys) return goKeys(query, targets, options);
      let searchBitflags = query.bitflags;
      let twoChar = !query.hasSpace && query.lowerCodes.length === 2;
      let threshold = denormalizeScore(options?.threshold ?? 0.5);
      let limit = getLimit(options);
      let scoreFn = options?.scoreFn;
      let resultCount = 0;
      let limited = 0;
      let getter = key && makeGetter(key);
      for (let i = 0; i < targets.length; i++) {
        let obj = targets[i];
        let target = key ? (getter === null ? obj[key] : getter(obj)) : obj;
        if (!target) continue;
        if (!isPrepared(target)) target = getPrepared(target);
        if ((searchBitflags & target._bitflags) !== searchBitflags) continue;
        let result = twoChar
          ? algorithm2(query, target)
          : algorithm(query, target);
        if (result === null) continue;
        let resultScore = result._score;
        if (scoreFn) {
          result = materialize(result, key ? obj : void 0);
          resultScore = scoreFn(result);
          if (!resultScore) continue;
          result._score = resultScore = denormalizeScore(resultScore);
        }
        if (resultScore < threshold) continue;
        let room = resultCount < limit;
        if (room) resultCount++;
        else {
          limited++;
          if (resultScore <= heap.peek()._score) continue;
        }
        if (!scoreFn) result = materialize(result, key ? obj : void 0);
        room ? heap.add(result) : heap.replaceTop(result);
      }
      return finishResults(resultCount, limited);
    }
    function highlight(result, open = `<b>`, close = `</b>`, threshold = 0.5) {
      let callback = typeof open === `function` ? open : null;
      let target = result.target;
      if (
        result._bestKeyScore !== void 0 &&
        normalizeScore(result._score) <
          normalizeScore(result._bestKeyScore) * threshold
      )
        return callback ? [target] : target;
      let raw = result._indexes;
      let indexes =
        raw === void 0
          ? result.indexes
          : raw.slice(0, raw.len ?? raw.length).sort((a, b) => a - b);
      if (!indexes.length) return callback ? [target] : target;
      let output = callback ? [] : ``;
      let lastIndex = 0;
      let matchI = 0;
      for (let i = 0; i < indexes.length; ) {
        let start = indexes[i++];
        let end = start + 1;
        while (indexes[i] === end) {
          i++;
          end++;
        }
        let before = target.slice(lastIndex, start);
        let match = target.slice(start, end);
        if (callback) output.push(before, callback(match, matchI++));
        else output += before + open + match + close;
        lastIndex = end;
      }
      if (callback) output.push(target.slice(lastIndex));
      else output += target.slice(lastIndex);
      return output;
    }
    function score(result) {
      let value = result.score;
      return value === void 0 ? normalizeScore(result._score) : value;
    }
    function remap(mappings) {
      for (let char in mappings) {
        remappings[char] = mappings[char];
        if (char.charCodeAt(0) < 128) customAsciiRemappings = true;
      }
      cleanup();
    }
    function prepare(target) {
      return prepTarget(target);
    }
    function snapshot(targets, options) {
      return new SnapshotTargets(targets, options);
    }
    function cleanup() {
      targetCache.clear();
      searchCache.clear();
      heap.clear();
      simpleMatch = [];
      strictMatch = [];
      seen = [];
      seenAt = [];
      changes = [];
      partials = [];
      spaceScores = [];
      partIndexes = [];
      winnerIndexes = [];
      winnerScores = [];
      winnerKeys = [];
      keyTargets = [];
      keyResults = [];
      candidateBitOffsets = [];
      seenGeneration = 0;
    }
    function goSnapshotValues(search, snapshot, options, singleChar) {
      let targets = snapshot._targets;
      let objects = snapshot._objects;
      let threshold = denormalizeScore(options?.threshold ?? 0.5);
      let limit = getLimit(options);
      let scoreFn = options?.scoreFn;
      let searchLen = search.lowerCodes.length;
      let shortSearch = !search.hasSpace && searchLen <= 3;
      let twoChar = !search.hasSpace && searchLen === 2;
      let rows = snapshot._candidateRows;
      let rowsLength = snapshot._candidateLength;
      let matchedRows = snapshot._rows;
      let matchedCount = 0;
      let resultCount = 0;
      let limited = 0;
      for (let n = 0; n < rowsLength; n++) {
        let i = rows === null ? n : rows[n];
        let target = targets[i];
        if (
          target === noTarget ||
          (search.bitflags & target._bitflags) !== search.bitflags
        )
          continue;
        let targetShort = shortSearch && target.target.length < 65535;
        let cutoff =
          !scoreFn && threshold === -INF && resultCount >= limit
            ? heap.peek()._score
            : -INF;
        let result;
        if (singleChar && targetShort)
          result = algorithm1(search, target, snapshot._first, i);
        else if (twoChar && targetShort) {
          let start = snapshot._offsets[i];
          let end = snapshot._offsets[i + 1];
          result = algorithm2(
            search,
            target,
            snapshot._beginnings,
            start,
            end,
            cutoff,
          );
        } else if (twoChar)
          result = algorithm2(search, target, null, 0, 0, cutoff);
        else if (targetShort) {
          let start = snapshot._offsets[i];
          let end = snapshot._offsets[i + 1];
          result = algorithm(
            search,
            target,
            false,
            false,
            false,
            true,
            snapshot._beginnings,
            start,
            end,
            cutoff,
          );
        } else
          result = algorithm(
            search,
            target,
            false,
            false,
            false,
            true,
            null,
            0,
            0,
            cutoff,
          );
        if (result === null) continue;
        matchedRows[matchedCount++] = i;
        if (result === prunedMatch) {
          limited++;
          continue;
        }
        let resultScore = result._score;
        if (scoreFn) {
          result = materialize(result, objects?.[i]);
          resultScore = scoreFn(result);
          if (!resultScore) continue;
          result._score = resultScore = denormalizeScore(resultScore);
        }
        if (resultScore < threshold) continue;
        let room = resultCount < limit;
        if (room) resultCount++;
        else {
          limited++;
          if (resultScore <= heap.peek()._score) continue;
        }
        if (objects && !scoreFn) result = materialize(result, objects[i]);
        room ? heap.add(result) : heap.replaceTop(result);
      }
      snapshot._matchedRowsLen = matchedCount;
      return finishResults(
        resultCount,
        limited,
        !objects && !scoreFn && materialize,
      );
    }
    function goSnapshot(search, snapshot, options) {
      if (options?.key || options?.keys)
        throw new Error(
          `fuzzysort: key/keys must be provided to snapshot(), not go()`,
        );
      snapshot._finish();
      if (!search) return allSnapshot(snapshot, options);
      let query = getQuery(search);
      let backtrack = snapshot._backtrack(query, options);
      if (backtrack) return backtrack;
      snapshot._beginSearch(query);
      try {
        let results;
        if (snapshot._mode < 2) {
          let searchLen = query.lowerCodes.length;
          let code = query.lowerCodes[0];
          results = goSnapshotValues(
            query,
            snapshot,
            options,
            searchLen === 1 && code >= 97 && code <= 122,
          );
        } else results = goKeys(query, snapshot._objects, options, snapshot);
        snapshot._endSearch(query);
        snapshot._remember(query, results, options);
        return results;
      } catch (error) {
        snapshot._resetSearch();
        throw error;
      }
    }
    function goKeys(query, objects, options, snapshot) {
      let indexed = snapshot !== void 0;
      let keys = indexed ? null : options.keys;
      let getters = indexed ? null : keys.map(makeGetter);
      let targets = indexed ? snapshot._targets : null;
      let keysLength = indexed ? snapshot._keysLength : keys.length;
      let searchBitflags = query.bitflags;
      let hasSpace = query.hasSpace;
      let spaceCount = query.parts.length;
      let threshold = denormalizeScore(options?.threshold ?? 0.5);
      let limit = getLimit(options);
      let searchLen = query.lowerCodes.length;
      let short = indexed && !hasSpace && searchLen <= 3;
      let twoChar = !hasSpace && searchLen === 2;
      let code = query.lowerCodes[0];
      let singleChar = short && searchLen === 1 && code >= 97 && code <= 122;
      let scoreFn = options?.scoreFn;
      let deferMaterialization =
        indexed && !scoreFn && (limit !== INF || threshold > -INF);
      let rows = indexed ? snapshot._candidateRows : null;
      let rowsLength = indexed ? snapshot._candidateLength : objects.length;
      let matchedRows = indexed ? snapshot._rows : null;
      let matchedCount = 0;
      let resultCount = 0;
      let limited = 0;
      outer: for (let n = 0; n < rowsLength; n++) {
        let i = rows === null ? n : rows[n];
        let row = i * keysLength;
        if (indexed) {
          if ((searchBitflags & snapshot._bitflags[i]) !== searchBitflags)
            continue;
        } else {
          let obj = objects[i];
          let keysBitflags = 0;
          for (let k = 0; k < keysLength; k++) {
            let target = getters[k] === null ? obj[keys[k]] : getters[k](obj);
            if (!target) target = noTarget;
            else if (!isPrepared(target)) target = getPrepared(target);
            keyTargets[k] = target;
            keysBitflags |= target._bitflags;
          }
          if ((searchBitflags & keysBitflags) !== searchBitflags) continue;
        }
        if (hasSpace)
          for (let s = 0; s < spaceCount; s++) {
            spaceScores[s] = winnerScores[s] = -INF;
            winnerKeys[s] = -1;
          }
        for (let k = 0; k < keysLength; k++) {
          let target = indexed ? targets[row + k] : keyTargets[k];
          if (target === noTarget) {
            keyResults[k] = noTarget;
            continue;
          }
          if (hasSpace && indexed) {
            let possible = false;
            for (let s = 0; s < spaceCount; s++) {
              let partBitflags = query.parts[s].bitflags;
              if ((partBitflags & target._bitflags) === partBitflags) {
                possible = true;
                break;
              }
            }
            if (!possible) {
              keyResults[k] = noTarget;
              continue;
            }
          } else if (
            !hasSpace &&
            (searchBitflags & target._bitflags) !== searchBitflags
          ) {
            keyResults[k] = noTarget;
            continue;
          }
          let match;
          if (indexed) {
            let valueRow = row + k;
            let targetShort = short && target.target.length < 65535;
            if (singleChar && targetShort)
              match = algorithm1(query, target, snapshot._first, valueRow);
            else if (twoChar && targetShort) {
              let start = snapshot._offsets[valueRow];
              let end = snapshot._offsets[valueRow + 1];
              match = algorithm2(
                query,
                target,
                snapshot._beginnings,
                start,
                end,
              );
            } else if (twoChar) match = algorithm2(query, target);
            else if (targetShort) {
              let start = snapshot._offsets[valueRow];
              let end = snapshot._offsets[valueRow + 1];
              match = algorithm(
                query,
                target,
                false,
                false,
                false,
                true,
                snapshot._beginnings,
                start,
                end,
              );
            } else match = algorithm(query, target, false, hasSpace);
          } else
            match = twoChar
              ? algorithm2(query, target)
              : algorithm(query, target, false, hasSpace);
          if (match === null) {
            keyResults[k] = noTarget;
            continue;
          }
          keyResults[k] = deferMaterialization ? match : materialize(match);
          if (hasSpace) {
            mergePartScores(spaceCount);
            for (let s = 0; s < spaceCount; s++) {
              let partScore = partials[s];
              if (partScore <= winnerScores[s]) continue;
              winnerScores[s] = partScore;
              winnerKeys[s] = k;
              let source = partIndexes[s];
              let winner = (winnerIndexes[s] ||= []);
              winner.length = source.length;
              for (let j = 0; j < source.length; j++) winner[j] = source[j];
            }
          }
        }
        if (hasSpace) {
          for (let s = 0; s < spaceCount; s++)
            if (winnerKeys[s] !== -1)
              appendIndexes(
                keyResults[winnerKeys[s]]._indexes,
                winnerIndexes[s],
              );
        }
        let resultScore;
        if (hasSpace) {
          resultScore = 0;
          for (let s = 0; s < spaceCount; s++) {
            let partScore = spaceScores[s];
            if (partScore === -INF) continue outer;
            resultScore += partScore;
          }
        } else {
          resultScore = mergeScores(keyResults, keysLength);
          if (resultScore === -INF) continue;
        }
        if (indexed) matchedRows[matchedCount++] = i;
        let result = deferMaterialization
          ? null
          : captureKeysResult(
              keyResults,
              keysLength,
              objects[i],
              resultScore,
              hasSpace,
            );
        if (scoreFn) {
          resultScore = scoreFn(result);
          if (!resultScore) continue;
          result._score = resultScore = denormalizeScore(resultScore);
        }
        if (resultScore < threshold) continue;
        let room = resultCount < limit;
        if (room) resultCount++;
        else {
          limited++;
          if (resultScore <= heap.peek()._score) continue;
        }
        if (result === null)
          result = captureKeysResult(
            keyResults,
            keysLength,
            objects[i],
            resultScore,
            hasSpace,
          );
        room ? heap.add(result) : heap.replaceTop(result);
      }
      if (indexed) snapshot._matchedRowsLen = matchedCount;
      return finishResults(
        resultCount,
        limited,
        deferMaterialization && materializeKeys,
      );
    }
    function allSnapshot(snapshot, options) {
      let results = [];
      let targets = snapshot._targets;
      let objects = snapshot._objects;
      let keysLength = snapshot._keysLength;
      let total = keysLength === void 0 ? targets.length : objects.length;
      results.total = total;
      let limit = getLimit(options);
      for (let i = 0, length = Math.min(total, limit); i < length; i++) {
        if (keysLength === void 0) {
          results.push(newResult(targets[i].target, -INF, objects?.[i]));
          continue;
        }
        let row = i * keysLength;
        for (let k = 0; k < keysLength; k++) {
          let target = targets[row + k];
          keyResults[k] =
            target === noTarget ? noTarget : newResult(target.target, -INF);
        }
        results.push(
          captureKeysResult(keyResults, keysLength, objects[i], -INF),
        );
      }
      return results;
    }
    function all(targets, options) {
      let results = [];
      results.total = targets.length;
      let limit = getLimit(options);
      let key = options?.key;
      let keys = !key && options?.keys;
      if (keys) {
        let getters = keys.map(makeGetter);
        for (let obj of targets) {
          for (let k = keys.length - 1; k >= 0; k--) {
            let target = getters[k] === null ? obj[keys[k]] : getters[k](obj);
            if (!target) keyResults[k] = noTarget;
            else {
              if (!isPrepared(target)) target = getPrepared(target);
              target._score = -INF;
              target._indexes.len = 0;
              keyResults[k] = target;
            }
          }
          results.push(captureKeysResult(keyResults, keys.length, obj, -INF));
          if (results.length >= limit) break;
        }
        return results;
      }
      let getter = key && makeGetter(key);
      for (let obj of targets) {
        let target = key ? (getter === null ? obj[key] : getter(obj)) : obj;
        if (target == null) continue;
        if (!isPrepared(target)) target = getPrepared(target);
        if (key) target = newResult(target.target, -INF, obj);
        else {
          target._score = -INF;
          target._indexes.len = 0;
        }
        results.push(target);
        if (results.length >= limit) break;
      }
      return results;
    }
    function finishResults(length, limited, transform) {
      if (!length) return noResults;
      let results = new Array(length);
      for (let i = length - 1; i >= 0; i--) {
        let result = heap.poll();
        if (transform) result = transform(result);
        if (result instanceof KeysResult && !result._partWinners)
          markBestKeyScore(result);
        results[i] = result;
      }
      results.total = length + limited;
      return results;
    }
    function materializeKeys(result) {
      for (let k = 0; k < result.length; k++)
        if (result[k] !== noTarget) result[k] = materialize(result[k]);
      return result;
    }
    function algorithm1(search, target, firstTable, row) {
      let matchI = target._targetLower.indexOf(search._lower);
      if (matchI === -1) return null;
      let beginning = firstTable[row * 26 + search.lowerCodes[0] - 97];
      let strict = beginning !== 0;
      if (strict) matchI = beginning - 1;
      let score = matchI === 0 ? 0 : -matchI * matchI * 0.2;
      if (!strict) score *= 1e3;
      else if (target._beginningsLen > 24)
        score *= (target._beginningsLen - 24) * 10;
      target._score = score - target._targetLowerCodes.length + 1;
      target._indexes[0] = matchI;
      target._indexes.len = 1;
      return target;
    }
    function algorithm2(
      search,
      target,
      beginnings = null,
      start = 0,
      end = 0,
      cutoff = -INF,
    ) {
      let targetCodes = target._targetLowerCodes;
      let targetLen = targetCodes.length;
      let firstCode = search.lowerCodes[0];
      let secondCode = search.lowerCodes[1];
      let first = 0;
      while (targetCodes[first] !== firstCode)
        if (++first >= targetLen) return null;
      let second = first + 1;
      while (targetCodes[second] !== secondCode)
        if (++second >= targetLen) return null;
      if (cutoff !== -INF && scoreCeiling(2, targetLen) <= cutoff)
        return prunedMatch;
      if (beginnings === null) {
        beginnings = target._beginnings;
        if (beginnings === null)
          target._beginnings = beginnings = makeBeginnings(target);
        end = beginnings.length;
      }
      let substringI = target._targetLower.indexOf(search._lower, first);
      let substring = substringI !== -1;
      let low = lowerBound(beginnings, start, end, substringI);
      let substringStart =
        substring && low < end && beginnings[low] === substringI;
      let strict = substringStart && substringI === first;
      if (!strict) {
        let firstBeginning = start;
        while (firstBeginning < end && beginnings[firstBeginning] < first)
          firstBeginning++;
        for (let backtracks = 0; firstBeginning < end; ) {
          let strictFirst = beginnings[firstBeginning];
          if (targetCodes[strictFirst] !== firstCode) {
            firstBeginning++;
            continue;
          }
          let consecutive = strictFirst + 1;
          if (targetCodes[consecutive] === secondCode) {
            first = strictFirst;
            second = consecutive;
            strict = true;
            break;
          }
          let secondBeginning = firstBeginning + 1;
          while (
            secondBeginning < end &&
            beginnings[secondBeginning] <= consecutive
          )
            secondBeginning++;
          while (
            secondBeginning < end &&
            targetCodes[beginnings[secondBeginning]] !== secondCode
          )
            secondBeginning++;
          if (secondBeginning < end) {
            first = strictFirst;
            second = beginnings[secondBeginning];
            strict = true;
            break;
          }
          if (++backtracks > 200) break;
          firstBeginning++;
        }
      }
      if (substring && !substringStart) {
        while (low < end && beginnings[low] <= substringI) low++;
        for (; low < end; low++) {
          let index = beginnings[low];
          if (
            targetCodes[index] === firstCode &&
            targetCodes[index + 1] === secondCode
          ) {
            substringI = index;
            substringStart = true;
            break;
          }
        }
      }
      if (substring && (!strict || substringStart)) {
        first = substringI;
        second = substringI + 1;
      }
      let resultScore = second - first === 1 ? 0 : first - second * 2 - 11;
      if (first) resultScore -= first * first * 0.2;
      if (!strict) resultScore *= 1e3;
      else if (end - start > 24) resultScore *= (end - start - 24) * 10;
      let lengthPenalty = (targetLen - 2) / 2;
      resultScore -= lengthPenalty;
      if (substring) resultScore /= 5;
      if (substringStart) resultScore /= 5;
      resultScore -= lengthPenalty;
      target._score =
        substring &&
        second === first + 1 &&
        (second + 1 === targetLen ||
          isBeginning(beginnings, start, end, second + 1))
          ? resultScore + Math.min(4, -resultScore / 2)
          : resultScore;
      target._indexes[0] = first;
      target._indexes[1] = second;
      target._indexes.len = 2;
      return target;
    }
    function algorithm(
      search,
      target,
      spaces = false,
      partial = false,
      changed = false,
      singleMatch = true,
      beginnings = null,
      start = 0,
      end = 0,
      cutoff = -INF,
    ) {
      if (!spaces && search.hasSpace)
        return algorithmSpaces(search, target, partial);
      let searchCodes = search.lowerCodes;
      let targetCodes = target._targetLowerCodes;
      let searchLen = searchCodes.length;
      let targetLen = targetCodes.length;
      let searchCode = searchCodes[0];
      let searchI = 0;
      let targetI = 0;
      for (;;) {
        if (searchCode === targetCodes[targetI]) {
          simpleMatch[searchI] = targetI;
          if (++searchI === searchLen) break;
          searchCode = searchCodes[searchI];
        }
        if (++targetI >= targetLen) return null;
      }
      if (
        cutoff !== -INF &&
        searchLen > 1 &&
        scoreCeiling(searchLen, targetLen) <= cutoff
      )
        return prunedMatch;
      if (searchLen === 1 && !changed && singleMatch) {
        let matchI;
        let strict;
        if (target._singleMatchCode === searchCode) {
          matchI = target._singleMatchIndex;
          strict = target._singleMatchStrict;
        } else if (target._nextBeginningIndexes !== null) {
          let next = target._nextBeginningIndexes;
          targetI = simpleMatch[0] === 0 ? 0 : next[simpleMatch[0] - 1];
          while (targetI < targetLen && searchCode !== targetCodes[targetI])
            targetI = next[targetI];
          strict = targetI < targetLen;
          matchI = strict ? targetI : simpleMatch[0];
        } else {
          prepareSingleMatch(target, searchCode, simpleMatch[0]);
          matchI = target._singleMatchIndex;
          strict = target._singleMatchStrict;
        }
        let resultScore = matchI === 0 ? 0 : -matchI * matchI * 0.2;
        if (!strict) resultScore *= 1e3;
        else if (target._beginningsLen > 24)
          resultScore *= (target._beginningsLen - 24) * 10;
        target._score = resultScore - (targetLen - 1);
        target._indexes[0] = matchI;
        target._indexes.len = 1;
        return target;
      }
      searchI = 0;
      let strict = false;
      let strictLen = 0;
      let next = target._nextBeginningIndexes;
      if (beginnings === null && next === null)
        next = target._nextBeginningIndexes = makeNextBeginnings(target);
      let beginningLen =
        beginnings === null
          ? changed
            ? 0
            : target._beginningsLen
          : end - start;
      if (!beginningLen) {
        beginningLen = 1;
        for (let i = next[0]; i < targetLen; i = next[i]) beginningLen++;
        if (!changed) target._beginningsLen = beginningLen;
      }
      let substringI =
        searchLen <= 1
          ? -1
          : target._targetLower.indexOf(search._lower, simpleMatch[0]);
      let isSubstring = substringI !== -1;
      let substringStart =
        isSubstring &&
        (substringI === 0 ||
          (beginnings
            ? isBeginning(beginnings, start, end, substringI)
            : next[substringI - 1] === substringI));
      if (substringStart && substringI === simpleMatch[0]) strict = true;
      else {
        targetI =
          simpleMatch[0] === 0
            ? 0
            : beginnings
              ? nextBeginning(
                  beginnings,
                  start,
                  end,
                  simpleMatch[0] - 1,
                  targetLen,
                )
              : next[simpleMatch[0] - 1];
        let backtracks = 0;
        if (targetI !== targetLen)
          for (;;)
            if (targetI >= targetLen) {
              if (searchI <= 0 || ++backtracks > 200) break;
              searchI--;
              let previous = strictMatch[--strictLen];
              targetI = beginnings
                ? nextBeginning(beginnings, start, end, previous, targetLen)
                : next[previous];
            } else if (searchCodes[searchI] === targetCodes[targetI]) {
              strictMatch[strictLen++] = targetI;
              if (++searchI === searchLen) {
                strict = true;
                break;
              }
              targetI++;
            } else
              targetI = beginnings
                ? nextBeginning(beginnings, start, end, targetI, targetLen)
                : next[targetI];
      }
      if (isSubstring && !substringStart)
        if (beginnings)
          for (let b = start; b < end; b++) {
            let i = beginnings[b];
            if (i <= substringI) continue;
            let s = 0;
            for (; s < searchLen && searchCodes[s] === targetCodes[i + s]; s++);
            if (s === searchLen) {
              substringI = i;
              substringStart = true;
              break;
            }
          }
        else
          for (let i = 0; i < next.length; i = next[i]) {
            if (i <= substringI) continue;
            let s = 0;
            for (; s < searchLen && searchCodes[s] === targetCodes[i + s]; s++);
            if (s === searchLen) {
              substringI = i;
              substringStart = true;
              break;
            }
          }
      let matches;
      if (!strict) {
        if (isSubstring)
          for (let i = 0; i < searchLen; i++) simpleMatch[i] = substringI + i;
        matches = simpleMatch;
      } else if (substringStart) {
        for (let i = 0; i < searchLen; i++) simpleMatch[i] = substringI + i;
        matches = simpleMatch;
      } else matches = strictMatch;
      let matchEnd = matches[searchLen - 1] + 1;
      let substringEnd =
        isSubstring &&
        matchEnd - matches[0] === searchLen &&
        (matchEnd === targetLen ||
          (beginnings
            ? isBeginning(beginnings, start, end, matchEnd)
            : next[matchEnd - 1] === matchEnd));
      target._score = calculateScore(
        matches,
        searchLen,
        targetLen,
        strict,
        beginningLen,
        isSubstring,
        substringStart,
        substringEnd,
      );
      for (let i = 0; i < searchLen; i++) target._indexes[i] = matches[i];
      target._indexes.len = searchLen;
      return target;
    }
    function mergePartScores(length) {
      for (let i = 0; i < length; i++) {
        let partial = partials[i];
        let best = spaceScores[i];
        if (partial > -1e3 && best > -INF)
          best = Math.max(best, (best + partial) / 4);
        spaceScores[i] = Math.max(best, partial);
      }
    }
    function appendIndexes(indexes, additions) {
      let length = indexes.len;
      outer: for (let i = 0; i < additions.length; i++) {
        let index = additions[i];
        for (let j = 0; j < length; j++)
          if (indexes[j] === index) continue outer;
        indexes[length++] = index;
      }
      indexes.len = length;
    }
    function mergeScores(results, length) {
      let total = -INF;
      for (let i = 0; i < length; i++) {
        let score = results[i]._score;
        if (score > -1e3 && total > -INF)
          total = Math.max(total, (total + score) / 4);
        if (score > total) total = score;
      }
      return total;
    }
    function calculateScore(
      matches,
      searchLen,
      targetLen,
      strict,
      beginningLen,
      substring,
      substringStart,
      substringEnd,
    ) {
      let score = 0;
      let groups = 0;
      for (let i = 1; i < searchLen; i++)
        if (matches[i] - matches[i - 1] !== 1) {
          score -= matches[i];
          groups++;
        }
      let unmatchedDistance =
        matches[searchLen - 1] - matches[0] - (searchLen - 1);
      score -= (12 + unmatchedDistance) * groups;
      if (matches[0] !== 0) score -= matches[0] * matches[0] * 0.2;
      if (!strict) score *= 1e3;
      else if (beginningLen > 24) score *= (beginningLen - 24) * 10;
      let lengthPenalty = (targetLen - searchLen) / 2;
      score -= lengthPenalty;
      let substringBonus = 1 + searchLen * searchLen;
      if (substring) score /= substringBonus;
      if (substringStart) score /= substringBonus;
      score -= lengthPenalty;
      return substringEnd ? score + Math.min(4, -score / 2) : score;
    }
    function algorithmSpaces(search, target, partial) {
      let seenLen = 0;
      let generation = ++seenGeneration;
      let score = 0;
      let result = null;
      let previousFirst = 0;
      let searches = search.parts;
      let changesLen = 0;
      let matched = false;
      for (let i = 0; i < searches.length; i++) {
        partials[i] = -INF;
        if (partial) (partIndexes[i] ||= []).length = 0;
        result = algorithm(
          searches[i],
          target,
          false,
          false,
          changesLen !== 0,
          false,
        );
        if (result === null) {
          if (partial) continue;
          resetBeginnings(target, changesLen);
          return null;
        }
        matched = true;
        if (i < searches.length - 1) {
          let indexes = result._indexes;
          let consecutive = true;
          for (let j = 0; j < indexes.len - 1; j++)
            if (indexes[j + 1] - indexes[j] !== 1) {
              consecutive = false;
              break;
            }
          if (consecutive) {
            let beginning = indexes[indexes.len - 1] + 1;
            let previous = target._nextBeginningIndexes[beginning - 1];
            for (
              let j = beginning - 1;
              j >= 0 && target._nextBeginningIndexes[j] === previous;
              j--
            ) {
              target._nextBeginningIndexes[j] = beginning;
              changes[changesLen * 2] = j;
              changes[changesLen * 2 + 1] = previous;
              changesLen++;
            }
          }
        }
        if (partial) {
          let indexes = partIndexes[i];
          indexes.length = result._indexes.len;
          for (let j = 0; j < indexes.length; j++)
            indexes[j] = result._indexes[j];
        }
        let partScore = result._score / searches.length;
        score += partScore;
        partials[i] = partScore;
        if (result._indexes[0] < previousFirst)
          score -= (previousFirst - result._indexes[0]) * 2;
        previousFirst = result._indexes[0];
        if (!partial)
          for (let j = 0; j < result._indexes.len; j++) {
            let index = result._indexes[j];
            if (seenAt[index] === generation) continue;
            seenAt[index] = generation;
            seen[seenLen++] = index;
          }
      }
      if (partial && !matched) return null;
      resetBeginnings(target, changesLen);
      if (target._bitflags & SPACE_BIT) {
        let spacedResult = algorithm(search, target, true);
        if (spacedResult !== null && spacedResult._score > score) {
          if (partial) {
            let searchFrom = 0;
            for (let i = 0; i < searches.length; i++) {
              partials[i] = spacedResult._score / searches.length;
              let part = searches[i]._lower;
              let searchI = search._lower.indexOf(part, searchFrom);
              let indexes = partIndexes[i];
              indexes.length = part.length;
              for (let j = 0; j < part.length; j++)
                indexes[j] = spacedResult._indexes[searchI + j];
              searchFrom = searchI + part.length;
            }
            if (spacedResult._score < GOOD_PART_SCORE)
              spacedResult._indexes.len = 0;
          }
          return spacedResult;
        }
      }
      if (partial) {
        result = target;
        let targetLower = target._targetLower;
        for (let i = 1; i < searches.length; i++) {
          let previous = partIndexes[i - 1];
          if (!previous.length || !partIndexes[i].length) continue;
          let previousEnd = previous[previous.length - 1] + 1;
          let at = previousEnd;
          let code;
          while (
            (code = targetLower.charCodeAt(at)) === 32 ||
            (code >= 9 && code <= 13)
          )
            at++;
          let part = searches[i]._lower;
          if (!targetLower.startsWith(part, at)) continue;
          for (let j = previousEnd; j < at; j++) previous.push(j);
          let indexes = partIndexes[i];
          indexes.length = part.length;
          for (let j = 0; j < part.length; j++) indexes[j] = at + j;
        }
        result._indexes.len = 0;
        for (let i = 0; i < searches.length; i++)
          if (partials[i] * searches.length >= GOOD_PART_SCORE)
            appendIndexes(result._indexes, partIndexes[i]);
      } else {
        for (let i = 0; i < seenLen; i++) result._indexes[i] = seen[i];
        result._indexes.len = seenLen;
      }
      result._score = score;
      return result;
    }
    function resetBeginnings(target, changesLen) {
      for (let i = changesLen - 1; i >= 0; i--)
        target._nextBeginningIndexes[changes[i * 2]] = changes[i * 2 + 1];
    }
    var SnapshotTargets = class {
      constructor(targets, options) {
        this._mode = options?.keys ? 2 : options?.key ? 1 : 0;
        this._keys = this._mode === 2 ? options.keys.slice() : [options?.key];
        this._input = targets.slice();
        this._index = 0;
        this._done = false;
        this._error = null;
        this._scheduled = null;
        if (targets.length === 0) this._finish();
        else this._schedule();
      }
      _schedule() {
        if (this._scheduled !== null) return;
        this._scheduled = scheduleTask((deadline) => {
          this._scheduled = null;
          this._run(deadline);
        });
      }
      _cancel() {
        if (this._scheduled !== null) this._scheduled();
        this._scheduled = null;
      }
      _initialize() {
        if (this._targets) return;
        let keysLength = this._mode === 2 ? this._keys.length : 1;
        let valueCount = this._input.length * keysLength;
        let rowCount = this._input.length;
        this._targets = new Array(valueCount);
        this._first = new Uint16Array(valueCount * 26);
        this._offsets = new Uint32Array(valueCount + 1);
        this._buildingBeginnings = [];
        this._rowCount = rowCount;
        this._rowWords = (rowCount + 31) >> 5;
        this._rowBits = new Uint32Array(this._rowWords * 32);
        this._rows = new Uint32Array(rowCount);
        this._lastRowsLen = 0;
        this._matchedRowsLen = 0;
        this._lastQuery = null;
        this._candidateRows = null;
        this._candidateLength = rowCount;
        this._history = [];
        if (this._mode) {
          this._objects = this._input;
          this._getters = this._keys.map(makeGetter);
        }
        if (this._mode === 2) {
          this._keysLength = keysLength;
          this._bitflags = new Int32Array(rowCount);
        }
      }
      _run(deadline) {
        if (this._done || this._error) return;
        let end = Date.now() + 4;
        let hasTime = () =>
          deadline && !deadline.didTimeout
            ? deadline.timeRemaining() > 1
            : Date.now() < end;
        try {
          this._initialize();
          do this._prepareOne();
          while (this._index < this._input.length && hasTime());
          if (this._index === this._input.length) this._complete();
          else this._schedule();
        } catch (error) {
          this._error = error;
          this._done = true;
        }
      }
      _indexRow(row, bitflags) {
        let flags = bitflags >>> 0;
        let word = row >> 5;
        let mask = 1 << (row & 31);
        let words = this._rowWords;
        let bits = this._rowBits;
        while (flags) {
          let lowest = flags & -flags;
          let bit = 31 - Math.clz32(lowest);
          bits[bit * words + word] |= mask;
          flags = (flags & (flags - 1)) >>> 0;
        }
      }
      _prepareOne() {
        let i = this._index++;
        let mode = this._mode;
        let obj = this._input[i];
        let keysLength = mode === 2 ? this._keysLength : 1;
        let bitflags = 0;
        for (let k = 0; k < keysLength; k++) {
          let value =
            mode === 0
              ? obj
              : this._getters[k] === null
                ? obj[this._keys[k]]
                : this._getters[k](obj);
          let row = mode === 2 ? i * keysLength + k : i;
          let prepared = (this._targets[row] = value
            ? prepTarget(value)
            : noTarget);
          if (prepared !== noTarget)
            indexBeginnings(
              prepared,
              this._first,
              row,
              this._buildingBeginnings,
            );
          this._offsets[row + 1] = this._buildingBeginnings.length;
          bitflags |= prepared._bitflags;
        }
        if (mode === 2) this._bitflags[i] = bitflags;
        this._indexRow(i, bitflags);
      }
      _complete() {
        this._beginnings = Uint16Array.from(this._buildingBeginnings);
        this._buildingBeginnings =
          this._input =
          this._getters =
          this._keys =
            null;
        this._done = true;
      }
      _bitOffsets(bitflags) {
        let offsetsLen = 0;
        let words = this._rowWords;
        for (let bit = 0; bit < 32; bit++)
          if (bitflags & (1 << bit))
            candidateBitOffsets[offsetsLen++] = bit * words;
        return offsetsLen;
      }
      _matchRows(bitflags, fill = false, stop = INF) {
        let offsetsLen = this._bitOffsets(bitflags);
        if (!offsetsLen) {
          if (fill) {
            this._candidateRows = null;
            this._candidateLength = this._rowCount;
          }
          return this._rowCount;
        }
        let bits = this._rowBits;
        let words = this._rowWords;
        let rowsLen = 0;
        for (let word = 0; word < words; word++) {
          let matches = bits[candidateBitOffsets[0] + word];
          for (let i = 1; i < offsetsLen && matches; i++)
            matches &= bits[candidateBitOffsets[i] + word];
          if (!fill) {
            rowsLen += bitCount(matches);
            if (rowsLen >= stop) return rowsLen;
            continue;
          }
          while (matches) {
            let lowest = matches & -matches;
            this._rows[rowsLen++] = (word << 5) + 31 - Math.clz32(lowest);
            matches = (matches & (matches - 1)) >>> 0;
          }
        }
        if (fill) {
          this._candidateRows = this._rows;
          this._candidateLength = rowsLen;
        }
        return rowsLen;
      }
      _beginSearch(query) {
        this._matchedRowsLen = 0;
        let previousQuery = this._lastQuery;
        let previousLength = this._lastRowsLen;
        this._lastQuery = null;
        let bitflags = query.bitflags >>> 0;
        if (previousQuery !== null && query._lower.startsWith(previousQuery)) {
          if (
            previousLength <= this._matchRows(bitflags, false, previousLength)
          ) {
            this._candidateRows = this._rows;
            this._candidateLength = previousLength;
            return;
          }
        }
        this._matchRows(bitflags, true);
      }
      _endSearch(query) {
        this._lastRowsLen = this._matchedRowsLen;
        this._matchedRowsLen = 0;
        this._lastQuery = query._lower || null;
        this._candidateRows = null;
        this._candidateLength = 0;
      }
      _backtrack(query, options) {
        let history = this._history;
        if (
          history.length < 2 ||
          options?.scoreFn ||
          options?.threshold !== void 0
        )
          return null;
        let limit = getLimit(options);
        if (limit === INF) return null;
        let current = history[history.length - 1];
        let value = query._lower;
        if (
          current.query === value &&
          current.limit === limit &&
          current.results
        )
          return copyResults(current.results);
        if (
          value.length >= current.query.length ||
          !current.query.startsWith(value)
        )
          return null;
        let i = history.length - 2;
        while (i >= 0 && history[i].query.length > value.length) i--;
        let entry = history[i];
        if (!entry || entry.query !== value || entry.limit !== limit)
          return null;
        history.length = i + 1;
        if (!entry.results) return null;
        this._resetSearch();
        return copyResults(entry.results);
      }
      _remember(query, results, options) {
        let history = this._history;
        let limit = getLimit(options);
        if (
          options?.scoreFn ||
          options?.threshold !== void 0 ||
          limit === INF ||
          results.length > 256
        ) {
          history.length = 0;
          return;
        }
        let value = query._lower;
        let last = history[history.length - 1];
        if (last && !value.startsWith(last.query)) history.length = 0;
        else if (last?.query === value && last.limit === limit) history.pop();
        history.push({
          query: value,
          limit,
          results: value.length <= 32 ? copyResults(results) : null,
        });
      }
      _resetSearch() {
        this._lastQuery = null;
        this._lastRowsLen = this._matchedRowsLen = this._candidateLength = 0;
        this._candidateRows = null;
      }
      _finish() {
        if (this._error) throw this._error;
        if (this._done) return;
        this._cancel();
        try {
          this._initialize();
          while (this._index < this._input.length) this._prepareOne();
          this._complete();
        } catch (error) {
          this._error = error;
          this._done = true;
          throw error;
        }
      }
    };
    function copyResult(result) {
      if (result === noTarget) return noTarget;
      if (result instanceof KeysResult) {
        let copy = result.map(copyResult);
        copy.obj = result.obj;
        copy._score = result._score;
        if (result._partWinners) copy._partWinners = true;
        return copy;
      }
      let copy = materialize(result, result.obj);
      if (result._bestKeyScore !== void 0)
        copy._bestKeyScore = result._bestKeyScore;
      let indexes = result._indexes;
      copy._indexes = indexes.slice(0, indexes.len ?? indexes.length);
      copy._indexes.len = copy._indexes.length;
      return copy;
    }
    function copyResults(results) {
      let copies = results.map(copyResult);
      copies.total = results.total;
      return copies;
    }
    function prepTarget(target) {
      if (isPrepared(target)) target = target.target;
      else if (typeof target === `number`) target = `` + target;
      else if (typeof target !== `string`) target = ``;
      let info = lowerInfo(target);
      return newResult(
        target,
        -INF,
        null,
        info._lower,
        info.lowerCodes,
        info.bitflags,
      );
    }
    function prepQuery(search) {
      if (typeof search === `number`) search = `` + search;
      else if (typeof search !== `string`) search = ``;
      search = remapChars(search).trim();
      let info = lowerInfoRemapped(search);
      info.bitflags &= ~SPACE_BIT;
      info.parts = info.hasSpace
        ? [...new Set(info._lower.split(/\s+/))].map(prepQuery)
        : [];
      return info;
    }
    function getPrepared(target) {
      if (target.length > 999) return prepTarget(target);
      let prepared = targetCache.get(target);
      if (prepared === void 0)
        targetCache.set(target, (prepared = prepTarget(target)));
      return prepared;
    }
    function getQuery(search) {
      if (search.length > 999) return prepQuery(search);
      let prepared = searchCache.get(search);
      if (prepared === void 0) {
        if (searchCache.size >= 512) searchCache.clear();
        searchCache.set(search, (prepared = prepQuery(search)));
      }
      return prepared;
    }
    function scanBeginnings(prepared, visit) {
      let target = remapChars(prepared.target);
      let wasUpper = false;
      let wasAlnum = false;
      let count = 0;
      for (let i = 0; i < target.length; i++) {
        let code = target.charCodeAt(i);
        let upper = code >= 65 && code <= 90;
        let alnum =
          upper || (code >= 97 && code <= 122) || (code >= 48 && code <= 57);
        let beginning = (upper && !wasUpper) || !wasAlnum || !alnum;
        wasUpper = upper;
        wasAlnum = alnum;
        if (beginning) {
          count++;
          visit(i);
        }
      }
      prepared._beginningsLen = count;
    }
    function indexBeginnings(prepared, firstTable, row, packed) {
      if (prepared.target.length >= 65535) return;
      let target = remapChars(prepared.target);
      let lowerCodes = prepared._targetLowerCodes;
      let offset = row * 26;
      let wasUpper = false;
      let wasAlnum = false;
      let count = 0;
      for (let i = 0; i < target.length; i++) {
        let code = target.charCodeAt(i);
        let upper = code >= 65 && code <= 90;
        let alnum =
          upper || (code >= 97 && code <= 122) || (code >= 48 && code <= 57);
        let beginning = (upper && !wasUpper) || !wasAlnum || !alnum;
        wasUpper = upper;
        wasAlnum = alnum;
        if (!beginning) continue;
        count++;
        packed.push(i);
        code = lowerCodes[i];
        if (code >= 97 && code <= 122) {
          let slot = offset + code - 97;
          if (firstTable[slot] === 0) firstTable[slot] = i + 1;
        }
      }
      prepared._beginningsLen = count;
    }
    function prepareSingleMatch(prepared, searchCode, fallbackIndex) {
      let matchI = fallbackIndex;
      let strict = false;
      scanBeginnings(prepared, (i) => {
        if (!strict && searchCode === prepared._targetLowerCodes[i]) {
          matchI = i;
          strict = true;
        }
      });
      prepared._singleMatchCode = searchCode;
      prepared._singleMatchIndex = matchI;
      prepared._singleMatchStrict = strict;
    }
    function makeBeginnings(prepared) {
      let beginnings = [];
      scanBeginnings(prepared, (i) => beginnings.push(i));
      return beginnings;
    }
    function makeNextBeginnings(prepared) {
      let next = [];
      let fill = 0;
      scanBeginnings(prepared, (i) => {
        for (; fill < i; fill++) next[fill] = i;
      });
      for (; fill < prepared.target.length; fill++)
        next[fill] = prepared.target.length;
      return next;
    }
    function remapCharacter(char) {
      let remapped = remappings[char];
      if (remapped !== void 0) return remapped;
      if (char.charCodeAt(0) < 128) return char;
      remapped = char.normalize(`NFKD`).replace(/[\u0300-\u036f]/g, ``);
      return remapped.length === 1 ? remapped : char;
    }
    function remapChars(value) {
      if (customAsciiRemappings)
        return value.replace(/[\s\S]/g, remapCharacter);
      return /[^\x00-\x7F]|[\\"`]/.test(value)
        ? value.replace(/[^\x00-\x7F]|[\\"`]/g, remapCharacter)
        : value;
    }
    function lowerInfo(value) {
      return lowerInfoRemapped(remapChars(value));
    }
    function lowerInfoRemapped(value) {
      let lower = value.toLowerCase();
      let lowerCodes = [];
      let bitflags = 0;
      let hasSpace = false;
      for (let i = 0; i < lower.length; i++) {
        let code = (lowerCodes[i] = lower.charCodeAt(i));
        if (code === 32) {
          hasSpace = true;
          bitflags |= SPACE_BIT;
          continue;
        }
        let bit =
          code >= 97 && code <= 122
            ? code - 97
            : code >= 48 && code <= 57
              ? 26
              : code <= 127
                ? 30
                : 31;
        bitflags |= 1 << bit;
      }
      return { lowerCodes, bitflags, hasSpace, _lower: lower };
    }
    var Result = class {
      get ["indexes"]() {
        return this._indexes.slice(0, this._indexes.len).sort((a, b) => a - b);
      }
      set ["indexes"](value) {
        this._indexes = value;
      }
      ["highlight"](open, close, threshold) {
        return highlight(this, open, close, threshold);
      }
      get ["score"]() {
        return normalizeScore(this._score);
      }
    };
    var KeysResult = class extends Array {
      get ["score"]() {
        return normalizeScore(this._score);
      }
    };
    function newResult(
      target,
      score = -INF,
      obj = null,
      lower = ``,
      lowerCodes = null,
      bitflags = 0,
    ) {
      let result = new Result();
      result.target = target;
      result.obj = obj;
      result._score = score;
      result._indexes = [];
      result._targetLower = lower;
      result._targetLowerCodes = lowerCodes;
      result._nextBeginningIndexes = null;
      result._beginnings = null;
      result._beginningsLen = 0;
      result._singleMatchCode = result._singleMatchIndex = -1;
      result._singleMatchStrict = false;
      result._bitflags = bitflags;
      return result;
    }
    function materialize(prepared, obj = null) {
      let result = new Result();
      result.target = prepared.target;
      result.obj = obj;
      result._score = prepared._score;
      result._indexes = prepared._indexes;
      return result;
    }
    function markBestKeyScore(result) {
      let best = -INF;
      for (let i = 0; i < result.length; i++)
        if (result[i] !== noTarget && result[i]._score > best)
          best = result[i]._score;
      for (let i = 0; i < result.length; i++)
        if (result[i] !== noTarget) result[i]._bestKeyScore = best;
      return result;
    }
    function captureKeysResult(
      matches,
      keysLength,
      obj,
      score,
      partWinners = false,
    ) {
      let result = new KeysResult(keysLength);
      for (let k = 0; k < keysLength; k++) result[k] = matches[k];
      result.obj = obj;
      result._score = score;
      if (partWinners) result._partWinners = true;
      return result;
    }
    let normalizeScore = (value) =>
      value === -INF
        ? 0
        : value > 1
          ? value
          : Math.E ** (((-value + 1) ** 0.04307 - 1) * -2);
    let denormalizeScore = (value) =>
      value === 0
        ? -INF
        : value > 1
          ? value
          : 1 - Math.pow(Math.log(value) / -2 + 1, 1 / 0.04307);
    let GOOD_PART_SCORE = denormalizeScore(0.5);
    let isPrepared = (value) =>
      typeof value === `object` && typeof value?._bitflags === `number`;
    function makeGetter(key) {
      if (typeof key === `function`) return key;
      let path = Array.isArray(key)
        ? key
        : typeof key === `string` && key.includes(`.`)
          ? key.split(`.`)
          : null;
      if (path === null) return null;
      return (obj) => {
        if (path !== key) {
          let direct = obj[key];
          if (direct !== void 0) return direct;
        }
        for (let i = 0; obj && i < path.length; i++) obj = obj[path[i]];
        return obj;
      };
    }
    function scoreCeiling(searchLen, targetLen) {
      let lengthPenalty = (targetLen - searchLen) / 2;
      let bonus = 1 + searchLen * searchLen;
      let score = -lengthPenalty - lengthPenalty / (bonus * bonus);
      return score + Math.min(4, -score / 2);
    }
    function bitCount(value) {
      value -= (value >>> 1) & 1431655765;
      value = (value & 858993459) + ((value >>> 2) & 858993459);
      return (((value + (value >>> 4)) & 252645135) * 16843009) >>> 24;
    }
    function lowerBound(values, start, end, value) {
      while (start < end) {
        let middle = (start + end) >> 1;
        if (values[middle] < value) start = middle + 1;
        else end = middle;
      }
      return start;
    }
    function nextBeginning(indexes, start, end, index, targetLen) {
      let next = lowerBound(indexes, start, end, index + 1);
      return next < end ? indexes[next] : targetLen;
    }
    function isBeginning(indexes, start, end, index) {
      let found = lowerBound(indexes, start, end, index);
      return found < end && indexes[found] === index;
    }
    function getLimit(options) {
      return (options?.limit ?? 10) || INF;
    }
    function scheduleTask(run) {
      let id;
      if (typeof requestIdleCallback === `function`) {
        id = requestIdleCallback(run, { timeout: 100 });
        return () =>
          typeof cancelIdleCallback === `function` && cancelIdleCallback(id);
      }
      if (typeof setImmediate === `function`) {
        id = setImmediate(run);
        return () => typeof clearImmediate === `function` && clearImmediate(id);
      }
      id = setTimeout(run);
      return () => clearTimeout(id);
    }
    function createHeap() {
      let items = [];
      let length = 0;
      function down() {
        let index = 0;
        let item = items[0];
        for (let child = 1; child < length; child = 1 + index * 2) {
          let right = child + 1;
          index =
            right < length && items[right]._score < items[child]._score
              ? right
              : child;
          items[(index - 1) >> 1] = items[index];
        }
        for (
          let parent = (index - 1) >> 1;
          index > 0 && item._score < items[parent]._score;
          parent = ((index = parent) - 1) >> 1
        )
          items[index] = items[parent];
        items[index] = item;
      }
      return {
        add(item) {
          let index = length++;
          for (
            let parent = (index - 1) >> 1;
            index > 0 && item._score < items[parent]._score;
            parent = ((index = parent) - 1) >> 1
          )
            items[index] = items[parent];
          items[index] = item;
        },
        poll() {
          if (!length) return;
          let root = items[0];
          let last = items[--length];
          items[length] = void 0;
          if (length) {
            items[0] = last;
            down();
          }
          return root;
        },
        peek() {
          return length ? items[0] : void 0;
        },
        replaceTop(item) {
          items[0] = item;
          down();
        },
        clear() {
          items.length = length = 0;
        },
      };
    }
    let INF = Infinity;
    let SPACE_BIT = 1 << 27;
    let noResults = [];
    noResults.total = 0;
    let targetCache = new Map(),
      searchCache = new Map();
    let simpleMatch = [],
      strictMatch = [];
    let seen = [],
      seenAt = [];
    let changes = [],
      partials = [],
      spaceScores = [];
    let partIndexes = [],
      winnerIndexes = [],
      winnerScores = [],
      winnerKeys = [];
    let keyTargets = [],
      keyResults = [];
    let candidateBitOffsets = [];
    let seenGeneration = 0;
    let remappings = {};
    let remapFrom = '\\"`‘’‚‛“”„‟«»‹›‐–—−⁄∕…øØłŁđĐðÐıħĦŧŦ';
    let remapTo = `/''''''''''''''----//.oOlLdDdDihHtT`;
    for (let i = 0; i < 35; i++) remappings[remapFrom[i]] = remapTo[i];
    let customAsciiRemappings = false;
    let heap = createHeap();
    let noTarget = prepTarget(``);
    let prunedMatch = {};
    var fuzzysort_default = {
      single,
      go,
      highlight,
      score,
      remap,
      prepare,
      snapshot,
      cleanup,
    };
    const FUZZY_PREFIX = 4;
    const FUZZY_SUBSTRING = 3;
    const FUZZY_SUBSEQUENCE = 2;
    const SUBSTRING = 1;
    const WORD_CHAR = /[\p{L}\p{N}]/u;
    const UPPER = /\p{Lu}/u;
    const LOWER = /\p{Ll}/u;
    const UNSPACED = /[\p{scx=Han}\p{scx=Hira}\p{scx=Kana}\p{scx=Hang}]/u;
    function codePointAt(text, index) {
      return String.fromCodePoint(text.codePointAt(index));
    }
    function codePointBefore(text, index) {
      const low = text.charCodeAt(index - 1);
      return codePointAt(
        text,
        low >= 56320 && low <= 57343 && index >= 2 ? index - 2 : index - 1,
      );
    }
    function wordStart(text, index) {
      if (index === 0) return true;
      const char = codePointAt(text, index);
      const previous = codePointBefore(text, index);
      return (
        !WORD_CHAR.test(previous) ||
        UNSPACED.test(char) ||
        (UPPER.test(char) && LOWER.test(previous))
      );
    }
    const PRINTABLE_ASCII = /^[\x20-\x7e]*$/;
    const DIACRITIC = /[\u0300-\u036f]/gu;
    const STROKED = {
      ø: `o`,
      Ø: `O`,
      ł: `l`,
      Ł: `L`,
      đ: `d`,
      Đ: `D`,
      ð: `d`,
      Ð: `D`,
      ı: `i`,
      ħ: `h`,
      Ħ: `H`,
      ŧ: `t`,
      Ŧ: `T`,
    };
    const STROKED_CHAR = /[øØłŁđĐðÐıħĦŧŦ]/gu;
    function strip(value) {
      if (PRINTABLE_ASCII.test(value)) return value;
      return value
        .normalize(`NFKD`)
        .replace(DIACRITIC, ``)
        .normalize(`NFKC`)
        .replace(STROKED_CHAR, (char) => STROKED[char]);
    }
    function foldText(value) {
      return strip(value).toLowerCase();
    }
    function prepareKeys(keys, reuse, into) {
      return {
        fuzzy: (keys.fuzzy ?? []).flatMap((value) => {
          if (value === void 0 || value === ``) return [];
          let name = into.fuzzy.get(value) ?? reuse?.fuzzy.get(value);
          if (name === void 0) {
            const stripped = strip(value);
            name = {
              stripped,
              folded: stripped.toLowerCase(),
              starts: void 0,
              tails: new Map(),
            };
          }
          into.fuzzy.set(value, name);
          return [name];
        }),
        substring: (keys.substring ?? []).flatMap((value) => {
          if (value === void 0 || value === ``) return [];
          const folded =
            into.substring.get(value) ??
            reuse?.substring.get(value) ??
            foldText(value);
          into.substring.set(value, folded);
          return [folded];
        }),
      };
    }
    function build(items, keys, reuse) {
      const preparations = { fuzzy: new Map(), substring: new Map() };
      return {
        keys: items.map((item) => prepareKeys(keys(item), reuse, preparations)),
        preparations,
      };
    }
    function inOrder(term, text) {
      let at = 0;
      for (const char of term) {
        at = text.indexOf(char, at);
        if (at === -1) return false;
        at += char.length;
      }
      return true;
    }
    function fuzzyNameScore(term, name) {
      if (!inOrder(term.folded, name.folded)) return void 0;
      if (name.starts === void 0) {
        const starts = [];
        let index = 0;
        for (const char of name.stripped) {
          if (wordStart(name.stripped, index)) starts.push(index);
          index += char.length;
        }
        name.starts = starts;
      }
      const first = codePointAt(term.stripped, 0).toLowerCase();
      let best;
      for (const start of name.starts) {
        if (codePointAt(name.stripped, start).toLowerCase() !== first) continue;
        let tail = name.tails.get(start);
        if (tail === void 0) {
          tail = fuzzysort_default.prepare(name.stripped.slice(start));
          name.tails.set(start, tail);
        }
        const result = fuzzysort_default.single(term.stripped, tail);
        if (
          result !== null &&
          wordStart(name.stripped, start + result.indexes[0])
        )
          best = best === void 0 ? result.score : Math.max(best, result.score);
      }
      return best;
    }
    function termScore(term, keys) {
      let best;
      const take = (score) => {
        best = best === void 0 ? score : Math.max(best, score);
      };
      for (const name of keys.fuzzy) {
        const at = name.folded.indexOf(term.folded);
        if (at === 0) take(FUZZY_PREFIX);
        else if (at > 0) take(FUZZY_SUBSTRING);
        else {
          const score = fuzzyNameScore(term, name);
          if (score !== void 0) take(FUZZY_SUBSEQUENCE + Math.min(score, 0.99));
        }
      }
      for (const text of keys.substring)
        if (text.includes(term.folded)) take(SUBSTRING);
      return best;
    }
    var TextSearchIndex = class TextSearchIndex {
      #items;
      #keys;
      #preparations;
      constructor(items, keys) {
        const built = build(items, keys, void 0);
        this.#items = items;
        this.#keys = built.keys;
        this.#preparations = built.preparations;
      }
      update(items, keys) {
        const next = new TextSearchIndex([], keys);
        const built = build(items, keys, this.#preparations);
        next.#items = items;
        next.#keys = built.keys;
        next.#preparations = built.preparations;
        return next;
      }
      search(query) {
        const terms = query
          .trim()
          .split(/\s+/u)
          .map((term) => ({ stripped: strip(term), folded: foldText(term) }))
          .filter((term) => term.folded !== ``);
        if (terms.length === 0) return this.#items;
        const ranked = [];
        this.#keys.forEach((itemKeys, index) => {
          let score = 0;
          for (const term of terms) {
            const hit = termScore(term, itemKeys);
            if (hit === void 0) return;
            score += hit;
          }
          ranked.push({ index, score });
        });
        ranked.sort(
          (left, right) => right.score - left.score || left.index - right.index,
        );
        return ranked.map((entry) => this.#items[entry.index]);
      }
    };
    const ROOT_PANE = { kind: `root` };
    const MODEL_PANE = { kind: `model` };
    const EFFORT_PANE = { kind: `effort` };
    const OFF_HIDDEN_PROVIDERS = new Set([
      `deepseek-account`,
      `deepseek-official`,
    ]);
    function GroupedModelSelect({
      locked,
      available,
      directory,
      load,
      select,
      resolveText,
      t,
      renderSlot,
      useProjection,
      useMobile,
      useDocumentPortal,
    }) {
      const state = (0, react.useSyncExternalStore)(
        (fn) => directory.subscribe(fn),
        () => directory.getSnapshot(),
      );
      const teamEnabled = useProjection(
        `agentTeam`,
        (team) => team?.enabled === true,
      );
      const mobile = useMobile();
      const Portal = useDocumentPortal();
      const [open, setOpen] = (0, react.useState)(false);
      const [pane, setPane] = (0, react.useState)(ROOT_PANE);
      const [query, setQuery] = (0, react.useState)(``);
      const [highlightedIndex, setHighlightedIndex] = (0, react.useState)(null);
      const [selectionFocus, setSelectionFocus] = (0, react.useState)(false);
      const lastActionRef = (0, react.useRef)(`load`);
      const [toast, setToast] = (0, react.useState)(null);
      const toastSeq = (0, react.useRef)(0);
      const rootRef = (0, react.useRef)(null);
      const triggerRef = (0, react.useRef)(null);
      const searchRef = (0, react.useRef)(null);
      const menuRef = (0, react.useRef)(null);
      const groupsRef = (0, react.useRef)(null);
      const itemRefs = (0, react.useRef)([]);
      const id = (0, react.useId)();
      const anchorStyle = {
        "--dsh-model-anchor": `--dsh-model-${id.replace(/[^\w-]/g, ``)}`,
      };
      const accountProviderName = t(`provider.account`);
      const groups = (0, react.useMemo)(
        () =>
          pickerGroups(state.groups, accountProviderName).map((group) => ({
            ...group,
            provider: { id: group.id, name: group.name },
          })),
        [state.groups, accountProviderName],
      );
      const choices = (0, react.useMemo)(
        () =>
          groups.flatMap((group) =>
            group.models.map((model) => ({ group, model })),
          ),
        [groups],
      );
      const showSearch = choices.length > 4;
      const displayGroups = (0, react.useMemo)(() => groupChoices(
        groups, group => group.provider.name, source => t('pixel.source.' + source),
      ), [groups, t]);
      const groupIndexes = (0, react.useMemo)(() => displayGroups.map(group => ({
        group, index: new TextSearchIndex(group.rows, row => ({
          fuzzy: [row.name, row.model.id], substring: [row.model.description],
        })),
      })), [displayGroups]);
      const filteredGroups = (0, react.useMemo)(() => groupIndexes.map(({ group, index }) => ({
        ...group, rows: index.search(showSearch ? query : ''),
      })).filter(group => group.rows.length > 0), [groupIndexes, query, showSearch]);
      const visibleModels = (0, react.useMemo)(() => filteredGroups.flatMap(group =>
        group.rows.map(({ provider, model }) => ({ provider: provider.id, model: model.id })),
      ), [filteredGroups]);
      const currentVisibleIndex = visibleModels.findIndex(
        (model) =>
          model.provider === state.current?.provider &&
          model.model === state.current.model,
      );
      const activeModelIndex = Math.min(
        highlightedIndex ?? Math.max(0, currentVisibleIndex),
        visibleModels.length - 1,
      );
      const currentChoice =
        choices[
          state.current === null
            ? -1
            : choices.findIndex(
                (c) =>
                  c.group.id === state.current?.provider &&
                  c.model.id === state.current.model,
              )
        ];
      const reasoning = currentChoice?.model.reasoning;
      const effectiveEffort =
        state.current?.reasoningEffort ?? reasoning?.defaultEffort;
      const effortLabel =
        currentChoice === void 0
          ? void 0
          : reasoning === void 0
            ? state.retainedEffort
            : effectiveEffort === void 0
              ? t(`effort.providerDefault`)
              : (reasoning.efforts.find((level) => level.id === effectiveEffort)
                  ?.name ?? effectiveEffort);
      const hidesOff =
        currentChoice !== void 0 &&
        OFF_HIDDEN_PROVIDERS.has(currentChoice.group.id);
      const effortChoices = (0, react.useMemo)(() => {
        if (reasoning === void 0) return [];
        const offered = hidesOff
          ? reasoning.efforts.filter(
              (effort) =>
                effort.id !== `off` || effort.id === reasoning.defaultEffort,
            )
          : reasoning.efforts;
        return [
          ...(reasoning.defaultEffort === void 0
            ? [
                {
                  key: `provider-default`,
                  effort: void 0,
                  label: t(`effort.providerDefault`),
                },
              ]
            : []),
          ...offered.map((effort) => ({
            key: `effort:${effort.id}`,
            effort: effort.id,
            label: effort.name,
          })),
        ];
      }, [reasoning, hidesOff, t]);
      const { pending } = state;
      const busy = pending !== null;
      const reload = () => {
        lastActionRef.current = `load`;
        load();
      };
      (0, react.useEffect)(() => {
        if (!open) return;
        const closeOutside = (event) => {
          if (rootRef.current?.contains(event.target) === true) return;
          if (menuRef.current?.contains(event.target) === true) return;
          setOpen(false);
        };
        document.addEventListener(`pointerdown`, closeOutside);
        document.addEventListener(`mousedown`, closeOutside);
        return () => {
          document.removeEventListener(`pointerdown`, closeOutside);
          document.removeEventListener(`mousedown`, closeOutside);
        };
      }, [open]);
      (0, react.useLayoutEffect)(() => {
        if (!showSearch) {
          setQuery(``);
          setHighlightedIndex(null);
        }
      }, [showSearch]);
      const paneFocus = (0, react.useRef)(null);
      const previousShowSearch = (0, react.useRef)(showSearch);
      (0, react.useEffect)(() => {
        const changedSearchMode = previousShowSearch.current !== showSearch;
        previousShowSearch.current = showSearch;
        const intent =
          paneFocus.current ??
          (changedSearchMode && pane.kind === `model` ? `drill` : null);
        paneFocus.current = null;
        if (!open || intent === null) return;
        if (intent === `drill`) {
          if (pane.kind === `detail`) {
            if (menuRef.current?.contains(document.activeElement) !== true)
              (menuRef.current ?? triggerRef.current)?.focus();
            return;
          }
          if (pane.kind === `model` && showSearch && !mobile) {
            searchRef.current?.focus();
            return;
          }
          (
            menuRef.current?.querySelector(
              `[role="menuitemradio"][aria-checked="true"]:not([disabled])`,
            ) ??
            itemRefs.current.find((item) => item !== null && !item.disabled) ??
            triggerRef.current
          )?.focus();
          return;
        }
        const cell =
          intent.kind === `detail`
            ? Array.from(
                menuRef.current?.querySelectorAll(`[data-model-menu-pane]`) ??
                  [],
              ).find(
                (button) => button.dataset.modelMenuPane === intent.pane.key,
              )
            : itemRefs.current[intent.kind === `effort` ? 1 : 0];
        (cell !== null && cell !== void 0 && !cell.disabled
          ? cell
          : triggerRef.current
        )?.focus();
      }, [open, pane, showSearch, mobile]);
      (0, react.useEffect)(() => {
        const viewport = groupsRef.current;
        if (viewport === null) return;
        return (0,
        _deepseek_ai_dsh_client_ui_primitives_client.observeStickyMenuGroups)(
          viewport,
        );
      }, [available, open, pane, filteredGroups]);
      (0, react.useLayoutEffect)(() => {
        if (open && pane.kind === `model` && activeModelIndex >= 0)
          itemRefs.current[activeModelIndex]?.scrollIntoView({
            block: `nearest`,
          });
      }, [open, pane, activeModelIndex, visibleModels]);
      const changeQuery = (0, react.useCallback)((next) => {
        setQuery(next);
        setHighlightedIndex(0);
      }, []);
      const updateQuery = (0, react.useCallback)(
        (event) => {
          changeQuery(event.target.value);
        },
        [changeQuery],
      );
      const dismissToast = (0, react.useCallback)(() => {
        setToast(null);
      }, []);
      if (!available) return null;
      const show = () => {
        setSelectionFocus(false);
        triggerRef.current?.focus();
        setQuery(``);
        setHighlightedIndex(null);
        if (currentChoice === void 0) paneFocus.current = `drill`;
        setPane(currentChoice === void 0 ? MODEL_PANE : ROOT_PANE);
        setOpen(true);
        reload();
      };
      const close = (restoreFocus = false) => {
        setOpen(false);
        setPane(ROOT_PANE);
        if (restoreFocus)
          queueMicrotask(() => {
            triggerRef.current?.focus();
          });
      };
      const closeAfterSelection = () => {
        setSelectionFocus(true);
        close(true);
      };
      const drill = (next) => {
        setQuery(``);
        setHighlightedIndex(null);
        paneFocus.current = `drill`;
        setPane(next);
      };
      const back = (from) => {
        paneFocus.current = from;
        setPane(ROOT_PANE);
      };
      const controls = {
        locked: locked || busy,
        dismiss: () => {
          close();
          triggerRef.current?.focus();
        },
        reportFailure: (message) => {
          setToast({ seq: ++toastSeq.current, text: message });
        },
      };
      const moveFocus = (offset) => {
        const items = Array.from(
          menuRef.current?.querySelectorAll(
            `button[role="menuitem"]:not([disabled]), button[role="menuitemradio"]:not([disabled]), button[role="switch"]:not([disabled])`,
          ) ?? [],
        );
        if (items.length === 0) return;
        const active = items.findIndex(
          (item) => item === document.activeElement,
        );
        items[
          active === -1
            ? offset > 0
              ? 0
              : items.length - 1
            : (active + offset + items.length) % items.length
        ]?.focus();
      };
      const onRootKeyDown = (event) => {
        if (event.nativeEvent.isComposing) return;
        if (event.key === `Escape` && open) {
          event.preventDefault();
          if (
            pane.kind === `detail` ||
            (pane.kind !== `root` && currentChoice !== void 0)
          )
            back(pane);
          else close(true);
          return;
        }
        if (!open) return;
        if (pane.kind === `detail` && event.key === `Tab`) {
          event.preventDefault();
          close(true);
          return;
        }
        if (
          pane.kind === `model` &&
          showSearch &&
          (event.key === `ArrowDown` || event.key === `ArrowUp`)
        ) {
          event.preventDefault();
          if (!busy && visibleModels.length > 0) {
            setHighlightedIndex(
              (activeModelIndex +
                (event.key === `ArrowDown` ? 1 : -1) +
                visibleModels.length) %
                visibleModels.length,
            );
            searchRef.current?.focus();
          }
          return;
        }
        if (
          pane.kind === `model` &&
          showSearch &&
          event.target === searchRef.current &&
          (event.key === `Enter` || (event.key === `Tab` && !event.shiftKey))
        ) {
          if (event.key === `Tab` && visibleModels.length === 0) return;
          event.preventDefault();
          const highlighted = visibleModels[activeModelIndex];
          if (!busy && highlighted !== void 0) choose(highlighted);
          return;
        }
        if (event.key === `Tab`) {
          if (event.shiftKey) {
            event.preventDefault();
            if (pane.kind !== `root` && currentChoice !== void 0) back(pane);
            else close(true);
            return;
          }
          const focused = document.activeElement;
          const rows = Array.from(
            menuRef.current?.querySelectorAll(
              `button[role="menuitem"]:not([disabled]), button[role="menuitemradio"]:not([disabled]), button[role="switch"]:not([disabled])`,
            ) ?? [],
          );
          const row = rows.find((item) => item === focused);
          if (row !== void 0) {
            event.preventDefault();
            row.click();
            return;
          }
          if (focused !== triggerRef.current) return;
          event.preventDefault();
          if (pane.kind === `model` && showSearch) {
            setHighlightedIndex(null);
            searchRef.current?.focus();
            return;
          }
          (
            menuRef.current?.querySelector(
              `[role="menuitemradio"][aria-checked="true"]:not([disabled])`,
            ) ?? rows.find((item) => !item.disabled)
          )?.focus();
          return;
        }
        if (event.key === `ArrowDown` || event.key === `ArrowUp`) {
          event.preventDefault();
          moveFocus(event.key === `ArrowDown` ? 1 : -1);
        }
      };
      const onBlur = (event) => {
        if (pane.kind === `detail` && event.relatedTarget === null) return;
        if (
          rootRef.current?.contains(event.relatedTarget) === true ||
          menuRef.current?.contains(event.relatedTarget) === true
        )
          return;
        close();
      };
      const settleSelection = (result) => {
        if (result === void 0) return;
        if (result.ok) {
          if (rootRef.current !== null) closeAfterSelection();
          return;
        }
        const { error } = result;
        toastSeq.current += 1;
        setToast({
          seq: toastSeq.current,
          text:
            error.code === `session/writer-held`
              ? t(`error.sessionInUse`)
              : t(`error.action`, {
                  message: `${error.code}: ${error.message}`,
                }),
        });
      };
      const submit = (selection) => {
        lastActionRef.current = `select`;
        setSelectionFocus(true);
        triggerRef.current?.focus();
        select(selection).then(settleSelection);
      };
      const choose = (selection) => {
        if (
          state.current?.provider === selection.provider &&
          state.current.model === selection.model
        ) {
          closeAfterSelection();
          return;
        }
        submit(selection);
      };
      const chooseEffort = (effort) => {
        if (state.current === null) return;
        if (effectiveEffort === effort) {
          closeAfterSelection();
          return;
        }
        submit({
          provider: state.current.provider,
          model: state.current.model,
          ...(effort === void 0 ? {} : { reasoningEffort: effort }),
        });
      };
      const currentDisplay = displayGroups.flatMap(group => group.rows).find(({ provider, model }) =>
        provider.id === state.current?.provider && model.id === state.current.model,
      );
      const waiting = currentChoice === void 0 && state.status === `loading`;
      const modelLabel = waiting
        ? t(`trigger.loading`)
        : (currentDisplay?.name ?? t(`trigger.fallback`));
      const showTeam = teamEnabled && !waiting;
      const modelsIcon = (0, react_jsx_runtime.jsx)(
        _deepseek_ai_dsh_client_ui_primitives_client.IconDataOutlineRegular,
        { size: 16 },
      );
      const triggerLabel =
        effortLabel === void 0 ? modelLabel : `${modelLabel} · ${effortLabel}`;
      const triggerDescription = showTeam
        ? `${triggerLabel} · ${t(`trigger.team`)}`
        : triggerLabel;
      let triggerAria;
      if (waiting) triggerAria = modelLabel;
      else if (currentChoice === void 0)
        triggerAria = showTeam ? triggerDescription : t(`trigger.selectAria`);
      else if (showTeam || effortLabel === void 0)
        triggerAria = t(`trigger.aria`, { model: triggerDescription });
      else
        triggerAria = t(`trigger.ariaEffort`, {
          model: modelLabel,
          effort: effortLabel,
        });
      const renderModelLabel = (provider, model, placement, selected) =>
        (0, react_jsx_runtime.jsxs)(`span`, {
          "data-provider-id": provider.id,
          "data-model-id": model.id,
          children: [placement === `option` ? null : currentDisplay?.prefix, renderSlot(
            `conversation.input.model.label`,
            { provider, model, placement, selected },
            {
              fallback:
                model.badge === void 0
                  ? model.name
                  : (0, react_jsx_runtime.jsxs)(`span`, {
                      className: ModelSelect_module_css_default.badgedName,
                      children: [
                        placement === `trigger`
                          ? (0, react_jsx_runtime.jsxs)(
                              react_jsx_runtime.Fragment,
                              {
                                children: [
                                  (0, react_jsx_runtime.jsx)(
                                    _deepseek_ai_dsh_client_ui_primitives_client.Tag,
                                    {
                                      className:
                                        ModelSelect_module_css_default.badge,
                                      tone: model.badge.tone,
                                      children: resolveText(model.badge.text),
                                    },
                                  ),
                                  ` `,
                                ],
                              },
                            )
                          : null,
                        (0, react_jsx_runtime.jsx)(`span`, {
                          className:
                            ModelSelect_module_css_default.badgedNameText,
                          children: model.name,
                        }),
                        placement === `trigger`
                          ? null
                          : (0, react_jsx_runtime.jsxs)(
                              react_jsx_runtime.Fragment,
                              {
                                children: [
                                  ` `,
                                  (0, react_jsx_runtime.jsx)(
                                    _deepseek_ai_dsh_client_ui_primitives_client.Tag,
                                    {
                                      className:
                                        ModelSelect_module_css_default.badge,
                                      tone: model.badge.tone,
                                      children: resolveText(model.badge.text),
                                    },
                                  ),
                                ],
                              },
                            ),
                      ],
                    }),
            },
          )],
        });
      let itemIndex = 0;
      let modelIndex = 0;
      const itemRef = () => {
        const at = itemIndex++;
        return (node) => {
          itemRefs.current[at] = node;
        };
      };
      return (0, react_jsx_runtime.jsxs)(`div`, {
        ref: rootRef,
        className: ModelSelect_module_css_default.root,
        onKeyDown: onRootKeyDown,
        onBlur,
        onMouseDown: (event) => {
          const target = event.target;
          if (
            target.closest?.(`button`) != null ||
            (pane.kind !== `detail` &&
              menuRef.current?.contains(event.target) === true &&
              target.closest?.(
                `a[href], input, select, textarea, [role="button"], [contenteditable], [tabindex]`,
              ) === null)
          )
            event.preventDefault();
        },
        children: [
          (0, react_jsx_runtime.jsxs)(`button`, {
            ref: triggerRef,
            type: `button`,
            className: clsx(
              ModelSelect_module_css_default.trigger,
              showTeam && ModelSelect_module_css_default.teamMode,
            ),
            style: anchorStyle,
            "aria-label": triggerAria,
            "aria-haspopup": `menu`,
            "aria-expanded": open,
            "aria-controls": open ? `${id}-menu` : void 0,
            title: triggerDescription,
            "aria-busy": busy,
            "data-selection-focus": selectionFocus ? `` : void 0,
            onBlur: () => {
              setSelectionFocus(false);
            },
            disabled: locked,
            onClick: () => {
              if (open) close(true);
              else show();
            },
            children: [
              (0, react_jsx_runtime.jsx)(`span`, {
                className: ModelSelect_module_css_default.triggerIcon,
                children: showTeam
                  ? renderSlot(
                      `conversation.input.model.teamIcon`,
                      { size: 16 },
                      { fallback: modelsIcon },
                    )
                  : modelsIcon,
              }),
              (0, react_jsx_runtime.jsx)(`span`, {
                className: ModelSelect_module_css_default.triggerLabel,
                children:
                  currentChoice === void 0
                    ? modelLabel
                    : renderModelLabel(
                        currentChoice.group.provider,
                        currentChoice.model,
                        `trigger`,
                        true,
                      ),
              }),
              showTeam &&
                (0, react_jsx_runtime.jsx)(`span`, {
                  className: ModelSelect_module_css_default.teamIcon,
                  children: renderSlot(`conversation.input.model.teamIcon`, {
                    size: 14,
                  }),
                }),
              effortLabel !== void 0 &&
                (0, react_jsx_runtime.jsx)(`span`, {
                  className: ModelSelect_module_css_default.triggerCaption,
                  children: effortLabel,
                }),
              busy
                ? (0, react_jsx_runtime.jsx)(
                    _deepseek_ai_dsh_client_ui_primitives_client.StateDot,
                    { state: `ongoing` },
                  )
                : (0, react_jsx_runtime.jsx)(
                    _deepseek_ai_dsh_client_ui_primitives_client.IconChevronDownOutlineRegular,
                    {
                      className: clsx(
                        ModelSelect_module_css_default.chevron,
                        open && ModelSelect_module_css_default.chevronOpen,
                      ),
                    },
                  ),
            ],
          }),
          open &&
            (0, react_jsx_runtime.jsx)(Portal, {
              children: (0, react_jsx_runtime.jsxs)(
                _deepseek_ai_dsh_client_ui_primitives_client.MenuSurface,
                {
                  ref: menuRef,
                  "data-model-menu": ``,
                  tabIndex: pane.kind === `detail` ? -1 : void 0,
                  id: `${id}-menu`,
                  className: clsx(
                    ModelSelect_module_css_default.menu,
                    (pane.kind === `root` || pane.kind === `detail`) &&
                      ModelSelect_module_css_default.settingsMenu,
                  ),
                  style: anchorStyle,
                  role:
                    pane.kind === `model` || pane.kind === `detail`
                      ? `group`
                      : `menu`,
                  "aria-label":
                    pane.kind === `detail` ? pane.pane.title : t(`menu.aria`),
                  "aria-busy": state.status === `loading` || busy,
                  children: [
                    pane.kind === `root` &&
                      (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, {
                        children: [
                          (0, react_jsx_runtime.jsxs)(`button`, {
                            ref: itemRef(),
                            type: `button`,
                            role: `menuitem`,
                            className: ModelSelect_module_css_default.cell,
                            onClick: () => {
                              drill(MODEL_PANE);
                            },
                            children: [
                              (0, react_jsx_runtime.jsx)(`span`, {
                                className:
                                  ModelSelect_module_css_default.cellLabel,
                                children: t(`menu.model`),
                              }),
                              (0, react_jsx_runtime.jsx)(`span`, {
                                className:
                                  ModelSelect_module_css_default.cellValue,
                                children:
                                  currentChoice === void 0
                                    ? modelLabel
                                    : renderModelLabel(
                                        currentChoice.group.provider,
                                        currentChoice.model,
                                        `menu`,
                                        true,
                                      ),
                              }),
                              (0, react_jsx_runtime.jsx)(
                                _deepseek_ai_dsh_client_ui_primitives_client.IconChevronRightOutlineRegular,
                                {
                                  className:
                                    ModelSelect_module_css_default.cellChevron,
                                },
                              ),
                            ],
                          }),
                          reasoning !== void 0 &&
                            (0, react_jsx_runtime.jsxs)(`button`, {
                              ref: itemRef(),
                              type: `button`,
                              role: `menuitem`,
                              className: ModelSelect_module_css_default.cell,
                              onClick: () => {
                                drill(EFFORT_PANE);
                              },
                              children: [
                                (0, react_jsx_runtime.jsx)(`span`, {
                                  className:
                                    ModelSelect_module_css_default.cellLabel,
                                  children: t(`menu.effort`),
                                }),
                                (0, react_jsx_runtime.jsx)(`span`, {
                                  className:
                                    ModelSelect_module_css_default.cellValue,
                                  children: effortLabel,
                                }),
                                (0, react_jsx_runtime.jsx)(
                                  _deepseek_ai_dsh_client_ui_primitives_client.IconChevronRightOutlineRegular,
                                  {
                                    className:
                                      ModelSelect_module_css_default.cellChevron,
                                  },
                                ),
                              ],
                            }),
                          renderSlot(`conversation.input.model.options`, {
                            ...controls,
                            openPane: (pane) => {
                              drill({ kind: `detail`, pane });
                            },
                          }),
                        ],
                      }),
                    pane.kind === `model` &&
                      (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, {
                        children: [
                          showSearch &&
                            (0, react_jsx_runtime.jsxs)(`div`, {
                              className:
                                ModelSelect_module_css_default.searchRow,
                              children: [
                                (0, react_jsx_runtime.jsx)(
                                  _deepseek_ai_dsh_client_ui_primitives_client.Input,
                                  {
                                    ref: searchRef,
                                    className: clsx(
                                      ModelSelect_module_css_default.search,
                                      query !== `` &&
                                        ModelSelect_module_css_default.searchWithQuery,
                                    ),
                                    type: `text`,
                                    role: `searchbox`,
                                    "aria-label": t(`search.placeholder`),
                                    "aria-controls": `${id}-models`,
                                    "aria-activedescendant":
                                      activeModelIndex < 0
                                        ? void 0
                                        : `${id}-model-${activeModelIndex}`,
                                    placeholder: t(`search.placeholder`),
                                    value: query,
                                    readOnly: busy,
                                    onChange: updateQuery,
                                  },
                                ),
                                query !== `` &&
                                  (0, react_jsx_runtime.jsx)(`button`, {
                                    type: `button`,
                                    className:
                                      ModelSelect_module_css_default.searchClear,
                                    "aria-label": t(`search.clear`),
                                    disabled: busy,
                                    onClick: () => {
                                      changeQuery(``);
                                      searchRef.current?.focus();
                                    },
                                    children: (0, react_jsx_runtime.jsx)(
                                      _deepseek_ai_dsh_client_ui_primitives_client.IconCloseFillRegular,
                                      {},
                                    ),
                                  }),
                              ],
                            }),
                          state.status === `loading` &&
                            (0, react_jsx_runtime.jsx)(`div`, {
                              className: ModelSelect_module_css_default.status,
                              children: t(`status.loading`),
                            }),
                          state.error !== null &&
                            lastActionRef.current === `load` &&
                            (0, react_jsx_runtime.jsxs)(`div`, {
                              className: ModelSelect_module_css_default.error,
                              children: [
                                (0, react_jsx_runtime.jsx)(`span`, {
                                  children: t(`error.action`, {
                                    message: state.error,
                                  }),
                                }),
                                (0, react_jsx_runtime.jsx)(`button`, {
                                  type: `button`,
                                  className:
                                    ModelSelect_module_css_default.retry,
                                  onClick: reload,
                                  children: t(`retry`),
                                }),
                              ],
                            }),
                          state.failures.map((failure) =>
                            (0, react_jsx_runtime.jsxs)(
                              `div`,
                              {
                                className:
                                  ModelSelect_module_css_default.warning,
                                children: [
                                  (0, react_jsx_runtime.jsx)(`span`, {
                                    children: t(`warning.groupLoad`, {
                                      name:
                                        failure.id === `deepseek-account`
                                          ? t(`provider.account`)
                                          : failure.name,
                                      message: failure.message,
                                    }),
                                  }),
                                  (0, react_jsx_runtime.jsx)(`button`, {
                                    type: `button`,
                                    className:
                                      ModelSelect_module_css_default.retry,
                                    onClick: reload,
                                    children: t(`retry`),
                                  }),
                                ],
                              },
                              failure.id,
                            ),
                          ),
                          (0, react_jsx_runtime.jsx)(`div`, {
                            ref: groupsRef,
                            id: `${id}-models`,
                            className: clsx(
                              ModelSelect_module_css_default.groups,
                              `scrollable`,
                            ),
                            role: `menu`,
                            "aria-label": t(`menu.model`),
                            hidden: filteredGroups.length === 0,
                            children: filteredGroups.map((group) => {
                              return (0, react_jsx_runtime.jsx)(
                                _deepseek_ai_dsh_client_ui_primitives_client.MenuGroup,
                                {
                                  label: group.label,
                                  children: group.rows.map(({ provider, model, name, prefix }) => {
                                    const index = modelIndex++;
                                    const selected =
                                      state.current?.provider === provider.id &&
                                      state.current.model === model.id;
                                    return (0, react_jsx_runtime.jsxs)(
                                      `button`,
                                      {
                                        ref: itemRef(),
                                        type: `button`,
                                        role: `menuitemradio`,
                                        "aria-checked": selected,
                                        id: `${id}-model-${index}`,
                                        tabIndex: showSearch ? -1 : 0,
                                        onFocus: () => {
                                          setHighlightedIndex(index);
                                        },
                                        "data-highlighted":
                                          index === activeModelIndex
                                            ? ``
                                            : void 0,
                                        className: clsx(
                                          ModelSelect_module_css_default.option,
                                          ModelSelect_module_css_default.modelOption,
                                          selected &&
                                            ModelSelect_module_css_default.selected,
                                          index === activeModelIndex &&
                                            ModelSelect_module_css_default.optionActive,
                                        ),
                                        onMouseMove:
                                          busy || index === activeModelIndex
                                            ? void 0
                                            : () => {
                                                if (showSearch)
                                                  setHighlightedIndex(index);
                                                else
                                                  itemRefs.current[
                                                    index
                                                  ]?.focus();
                                              },
                                        title: name,
                                        disabled: busy,
                                        onClick: () => {
                                          choose({
                                            provider: provider.id,
                                            model: model.id,
                                          });
                                        },
                                        children: [
                                          (0, react_jsx_runtime.jsx)(`span`, {
                                            className:
                                              ModelSelect_module_css_default.optionCopy,
                                            children: (0, react_jsx_runtime.jsxs)(`span`, {
                                              className:
                                                ModelSelect_module_css_default.modelName,
                                              children: [prefix, renderModelLabel(provider, model, `option`, selected)],
                                            }),
                                          }),
                                          (0, react_jsx_runtime.jsx)(`span`, {
                                            className:
                                              ModelSelect_module_css_default.check,
                                            children:
                                              pending?.provider === provider.id &&
                                              pending.model === model.id
                                                ? (0, react_jsx_runtime.jsx)(
                                                    _deepseek_ai_dsh_client_ui_primitives_client.StateDot,
                                                    { state: `ongoing` },
                                                  )
                                                : selected
                                                  ? (0, react_jsx_runtime.jsx)(
                                                      _deepseek_ai_dsh_client_ui_primitives_client.IconCheckOutlineRegular,
                                                      {},
                                                    )
                                                  : null,
                                          }),
                                        ],
                                      },
                                      rowId(provider.id, model.id),
                                    );
                                  }),
                                },
                                group.key,
                              );
                            }),
                          }),
                          state.status === `ready` &&
                            filteredGroups.length === 0 &&
                            (0, react_jsx_runtime.jsx)(`div`, {
                              className: ModelSelect_module_css_default.empty,
                              role: `status`,
                              children: t(
                                choices.length === 0
                                  ? `empty.models`
                                  : `search.empty`,
                              ),
                            }),
                        ],
                      }),
                    pane.kind === `effort` &&
                      (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, {
                        children: [
                          state.error !== null &&
                            lastActionRef.current === `load` &&
                            (0, react_jsx_runtime.jsxs)(`div`, {
                              className: ModelSelect_module_css_default.error,
                              children: [
                                (0, react_jsx_runtime.jsx)(`span`, {
                                  children: t(`error.action`, {
                                    message: state.error,
                                  }),
                                }),
                                (0, react_jsx_runtime.jsx)(`button`, {
                                  type: `button`,
                                  className:
                                    ModelSelect_module_css_default.retry,
                                  onClick: reload,
                                  children: t(`action.reload`),
                                }),
                              ],
                            }),
                          (0, react_jsx_runtime.jsx)(`div`, {
                            className: clsx(
                              ModelSelect_module_css_default.groups,
                              `scrollable`,
                            ),
                            children:
                              effortChoices.length === 0
                                ? (0, react_jsx_runtime.jsx)(`div`, {
                                    className:
                                      ModelSelect_module_css_default.empty,
                                    children: t(`empty.efforts`),
                                  })
                                : effortChoices.map((level) =>
                                    (0, react_jsx_runtime.jsxs)(
                                      `button`,
                                      {
                                        ref: itemRef(),
                                        type: `button`,
                                        role: `menuitemradio`,
                                        "aria-checked":
                                          effectiveEffort === level.effort,
                                        className: clsx(
                                          ModelSelect_module_css_default.option,
                                          effectiveEffort === level.effort &&
                                            ModelSelect_module_css_default.selected,
                                        ),
                                        disabled: busy,
                                        onClick: () => {
                                          chooseEffort(level.effort);
                                        },
                                        children: [
                                          (0, react_jsx_runtime.jsx)(`span`, {
                                            className:
                                              ModelSelect_module_css_default.optionCopy,
                                            children: (0,
                                            react_jsx_runtime.jsx)(`span`, {
                                              className:
                                                ModelSelect_module_css_default.modelName,
                                              children: level.label,
                                            }),
                                          }),
                                          (0, react_jsx_runtime.jsx)(`span`, {
                                            className:
                                              ModelSelect_module_css_default.check,
                                            children:
                                              pending !== null &&
                                              pending.provider ===
                                                state.current?.provider &&
                                              pending.model ===
                                                state.current.model &&
                                              pending.reasoningEffort ===
                                                level.effort
                                                ? (0, react_jsx_runtime.jsx)(
                                                    _deepseek_ai_dsh_client_ui_primitives_client.StateDot,
                                                    { state: `ongoing` },
                                                  )
                                                : effectiveEffort ===
                                                    level.effort
                                                  ? (0, react_jsx_runtime.jsx)(
                                                      _deepseek_ai_dsh_client_ui_primitives_client.IconCheckOutlineRegular,
                                                      {},
                                                    )
                                                  : null,
                                          }),
                                        ],
                                      },
                                      level.key,
                                    ),
                                  ),
                          }),
                        ],
                      }),
                    pane.kind === `detail` &&
                      (0, react_jsx_runtime.jsx)(`div`, {
                        className: clsx(
                          ModelSelect_module_css_default.groups,
                          `scrollable`,
                        ),
                        children: renderSlot(
                          `conversation.input.model.pane`,
                          controls,
                          { entryKey: pane.pane.key },
                        ),
                      }),
                  ],
                },
              ),
            }),
          toast !== null &&
            (0, react_jsx_runtime.jsx)(
              _deepseek_ai_dsh_client_ui_primitives_client.Toast,
              {
                text: toast.text,
                icon: (0, react_jsx_runtime.jsx)(
                  _deepseek_ai_dsh_client_ui_primitives_client.IconWarningOutlineRegular,
                  {},
                ),
                anchor:
                  rootRef.current?.closest(`[data-composer-card]`) ?? null,
                onDone: dismissToast,
              },
              toast.seq,
            ),
        ],
      });
    }
    function rowId(providerId, modelId) {
      return `${providerId}/${modelId}`;
    }
      return { GroupedModelSelect, css };
    }
    const teamSignatures = ["21959:4288289670","203:1828648818"];
    const signatures = ["19466:1002199525","226:1039581027"];
    const modernSignatures = ["21457:3656862563","203:1828648818"];
    function fingerprint(fn) {
  const text = Function.prototype.toString.call(fn).replaceAll('\r', '');
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
  return text.length + ':' + (hash >>> 0);
}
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

    return { apply, inject };
  },
});
