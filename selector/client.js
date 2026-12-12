/* Derived from @deepseek-ai/dsh-client-ui-model-selection@0.2.2-rc.5; see LICENSE. */
window.__ModuleLoader__.load({
  id: `dsh-pixel-v1-selector`,
  factory: (require) => {
    var module = { exports: {} };
    var exports = module.exports;
    Object.defineProperty(exports, Symbol.toStringTag, { value: `Module` });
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
    const signatures = ["19466:1002199525","226:1039581027"];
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
            const ui = ctx.get('commandUi')?.live?.contributions?.get('model')?.ui;
            if (current && entries.includes(current.entry) && current.ui === ui &&
                current.entry.component === current.menu && ui.options === current.options) return;
            current?.dispose();
            current = undefined;
            const entry = entries.find(e => e.locale === 'model' && typeof e.inject === 'function' &&
              e.children?.[slot + '.label']?.kind === 'single' && e.children?.[slot + '.options']?.kind === 'list' &&
              typeof e.component === 'function' && fingerprint(e.component) === signatures[0]);
            if (!entry || ui?.kind !== 'popupSelect' || ui.searchMode !== 'fuzzy-label' ||
                typeof ui.onSelect !== 'function' || typeof ui.options !== 'function' || fingerprint(ui.options) !== signatures[1]) return;
            const original = entry.component, getOptions = ui.options;
            let active = true, unannounce, unregister, stopWatching, style;
            const commandUi = ctx.get('commandUi');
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
      }, 'Pixel selector: reversible rc.5 presentation');
    }

    exports.apply = apply;
    exports.inject = inject;
    return module.exports;
  },
});
