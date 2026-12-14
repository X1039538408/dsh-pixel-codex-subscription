window.__ModuleLoader__.load({
  id: 'dsh-pixel-codex-subscription',
  factory(require) {
    const { createElement: h, useCallback, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } = require('react');
    const CHANNEL = '/pixel-codex-subscription';
    const GROUPS = { codex: 'Codex 模型', api: 'API 模型' };
    const PROXY_LABELS = { system: '跟随系统代理', direct: '强制直连', environment: '环境代理（严格）' };
    const CHECK_LABELS = {
      ACCESSIBLE: '可访问（模型列表包含当前接口，未发起生成请求）',
      LISTED: '已列出（未验证生成请求）',
      PROTOCOL_NOT_LISTED: '当前接口未列出',
      NOT_LISTED: '未列出',
    };
    const USAGE_LOGS = 'https://api.ai-pixel.online/usage-logs/common';
    const DIAG_LABEL = {
      OK: '已连接，密钥可读取模型目录；未发起生成', MISSING_CREDENTIAL: '尚未配置模型密钥',
      AUTH: '密钥无效或已过期', ACCESS: '权限受限，检查白名单或分组', QUOTA: '账户或密钥额度受限',
      MODEL_OR_ENDPOINT: '模型或接口路径未找到', RATE_LIMIT: '触发限流', UPSTREAM: 'Pixel 或上游返回异常',
      ENOTFOUND: 'DNS 解析失败', EAI_AGAIN: 'DNS 解析暂时失败', ECONNRESET: '连接被重置',
      ECONNREFUSED: '连接被拒绝', TIMEOUT: '查询超时', ABORTED: '已取消', TRANSPORT: '网络连接失败',
      STREAM_ERROR: '模型流异常结束', PROXY_NOT_CONFIGURED: '严格环境代理模式未配置适用代理',
    };
    const ROOM_LABEL = {
      duplicate: '请求 ID 重复，不能唯一归属。', skipped: '未查询房间。',
      needs_token: '未配置使用日志只读令牌。', no_request: '没有可关联的 Pixel 请求 ID。',
      not_found: '使用日志暂未找到同一请求；稍后可再查。',
      denied: 'Pixel 拒绝读取日志，请检查令牌有效期和 usage:read 权限。',
      unavailable: '无法从使用日志确认房间。', changed: '最近请求或令牌已变化，请重新查询。',
    };
    const PENDING = {
      setRecovery: '正在保存自动恢复设置…',
      setStreamIdleTimeout: '正在保存流式空闲超时…',
      diagnose: '正在诊断连接…', latestRequest: '正在读取最近请求…', lookupRoom: '正在查使用日志…',
      setLogToken: '正在保存日志令牌…', clearLogToken: '正在移除日志令牌…',
      status: '正在读取 Pixel 配置…',
      setKey: '正在验证密钥，验证通过后保存…',
      setModels: '正在保存模型设置…',
      checkModels: '正在检查模型…',
      balance: '正在查询余额…',
    };
    const FAILURES = {
      setRecovery: '无法确认自动恢复设置，请重试。',
      setStreamIdleTimeout: '无法确认流式空闲超时设置，请重试。',
      diagnose: '无法完成连接诊断。', latestRequest: '无法读取最近请求。', lookupRoom: '无法查询命中房间。',
      setLogToken: '日志令牌保存失败。', clearLogToken: '日志令牌移除失败。',
      status: '无法读取 Pixel 配置，请重试。',
      setKey: '保存密钥失败，请检查输入并重试。',
      setModels: '保存模型设置失败，请重试。',
      checkModels: '无法检查模型，请稍后重试。',
      balance: '无法查询余额，请稍后重试。',
    };
    const ERROR_COPY = {
      STALE_CONFIG: '配置已变化，请重新读取配置并核对后再提交。',
      STALE_DIRECTORY: '目录已过期，请重新获取最新模型并核对后再提交。',
      INVALID_MODEL: '请检查模型名称、协议、上下文长度和最大输出。',
      LIMIT_EXCEEDED: '参数超过已知上限，请刷新目录并调低上下文长度或最大输出。',
      ROUTE_IN_USE: '该路由已由其他供应商管理，请检查供应商配置。',
      ACCESS_DENIED: '此操作仅限 DSH 所有者。',
      INVALID_KEY: '密钥格式不正确，请检查后重试；原密钥保持不变。',
      AUTH: 'Pixel 拒绝当前密钥访问，请检查密钥及权限；原密钥保持不变。',
      NETWORK: '连接 Pixel 模型目录失败，请检查网络后重试；原密钥保持不变。',
      UPSTREAM: 'Pixel 未返回有效模型目录，请稍后重试；原密钥保持不变。',
      BALANCE_UNAVAILABLE: '未返回余额，请检查密钥的额度查询权限。',
      MISSING_CREDENTIAL: '请先配置 Pixel API Key。',
      INVALID_LOG_TOKEN: '请输入 Pixel 的 nap_ 访问令牌，只授予「用量：读」。',
    };
    const BUTTON = 'pixelSettingsButton';
    const integerFormat = new Intl.NumberFormat('zh-CN');
    const amountFormat = new Intl.NumberFormat('zh-CN', { maximumSignificantDigits: 21 });
    const STYLE = `
.pixelSettings {
  display: grid; gap: 12px; max-width: 720px;
  color: var(--dsw-alias-label-primary);
}
.pixelSettings h2, .pixelSettings h3, .pixelSettings h4, .pixelSettings p { margin: 0; }
.pixelSettings h2 { font-size: 16px; line-height: 24px; font-weight: 500; }
.pixelSettings h3, .pixelSettings h4 { font-size: 14px; line-height: 22px; font-weight: 500; }
.pixelSettingsCard {
  display: grid; gap: 10px; min-width: 0; padding: 14px 16px;
  border: 1px solid var(--dsw-alias-border-l2); border-radius: 12px;
  background: var(--dsw-alias-bg-layer-1);
}
.pixelSettingsRow { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 12px; }
.pixelSettingsForm, .pixelSettingsGroup { display: grid; gap: 8px; min-width: 0; }
.pixelSettingsLabel { font-size: 13px; line-height: 20px; }
.pixelSettingsMeta, .pixelSettingsFeedback { font-size: 13px; line-height: 20px; }
.pixelSettingsMeta { color: var(--dsw-alias-label-secondary); }
.pixelSettingsError { color: var(--dsw-alias-state-error-primary); }
.pixelSettingsInput, .pixelSettingsButton {
  box-sizing: border-box; min-height: 32px; padding: 5px 10px; font: inherit;
  color: var(--dsw-alias-label-primary); border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 8px; background: var(--dsw-alias-bg-module-platform);
}
.pixelSettingsInput { flex: 1 1 220px; width: 100%; min-width: 0; }
.pixelSettingsButton:not(:disabled) { cursor: pointer; }
.pixelSettingsButton:not(:disabled):hover { border-color: var(--dsw-alias-label-secondary); }
.pixelSettingsInput:disabled, .pixelSettingsButton:disabled { color: var(--dsw-alias-label-secondary); opacity: .62; }
.pixelDiagnostics { overflow-wrap: anywhere; font-variant-numeric: tabular-nums; }
.pixelDiagnostics summary { cursor: pointer; padding-block: 5px; }
.pixelSettings :is(button, input, select, summary):focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }
.pixelSettingsList { list-style: none; margin: 0; padding: 0; }
.pixelSettingsModel, .pixelSettingsCheck { padding: 8px 0; border-top: 1px solid var(--dsw-alias-border-l2); }
.pixelSettingsModel label { display: flex; align-items: flex-start; gap: 8px; min-height: 28px; cursor: pointer; }
.pixelSettingsModel label:has(input:disabled) { cursor: default; }
.pixelSettingsModel input { flex: 0 0 auto; width: 16px; height: 16px; margin: 3px 0 0; accent-color: var(--dsw-alias-brand-primary); }
.pixelSettingsModelText { display: grid; gap: 2px; min-width: 0; overflow-wrap: anywhere; }
.pixelSettingsLimits { display: flex; flex-wrap: wrap; gap: 2px 14px; font-variant-numeric: tabular-nums; }
.pixelSettingsCheck, .pixelCatalog { overflow-wrap: anywhere; }
.pixelCatalog :is(select, input):focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }
.pixelCatalogTools { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; min-width: 0; }
.pixelCatalogTools select { flex: 1 1 110px; }
.pixelCatalogTools select:last-child { flex-basis: 155px; }
.pixelCatalogTools label, .pixelCatalogPick { display: flex; align-items: center; gap: 6px; min-height: 32px; font-size: 13px; }
.pixelCatalog input[type=checkbox] { margin: 0; width: 16px; height: 16px; flex: none; accent-color: var(--dsw-alias-brand-primary); }
.pixelCatalogPick { flex: 1 1 290px; min-width: 0; align-items: start; gap: 10px; }
.pixelCatalogPick input { margin-top: 3px !important; }
.pixelCatalogList { max-height: min(56vh, 560px); overflow: auto; padding: 0 4px; }
.pixelCatalogList li { border-top: 1px solid var(--dsw-alias-border-l2); padding: 10px 0; }
.pixelCatalogFields { display: grid; gap: 8px; grid-template-columns: repeat(auto-fit, minmax(min(100%, 200px), 1fr)); }
.pixelCatalogFields label { display: grid; gap: 4px; min-width: 0; }
.pixelCatalog .pixelSettingsForm { border-block: 1px solid var(--dsw-alias-border-l2); padding: 10px 0; }
.pixelCatalog .pixelSettingsButton { font-size: 13px; }
.pixelCatalog .pixelPrimary:not(:disabled) { color: var(--dsw-alias-brand-primary); border-color: currentColor; }
@media (max-width: 540px) {
  .pixelCatalog { padding: 12px; }
  .pixelCatalog :is(.pixelSettingsButton, .pixelSettingsInput, .pixelCatalogTools label) { min-height: 40px; }
  .pixelCatalogList li { gap: 6px; }
}
`;

    async function call(rpc, command) {
      const response = await rpc.call(CHANNEL, 'settings', command);
      const reply = response?.ok === true ? response.value : null;
      if (reply?.ok === true) return reply;
      // Do not surface or log server or transport messages; they may contain request data.
      const code = reply?.code ?? response?.error?.code;
      throw new Error(Object.hasOwn(ERROR_COPY, code) ? code : 'REQUEST_FAILED');
    }

    function readStatus(reply) {
      const status = reply?.status;
      return typeof status?.configured === 'boolean' && Array.isArray(status.models) && status.groups
        ? status
        : null;
    }

    function formatLimit(value) {
      return Number.isSafeInteger(value) && value > 0 ? `${integerFormat.format(value)} token` : '—';
    }

    function formatBalance(balance) {
      if (!Number.isFinite(balance?.amount)) return 'Pixel 未返回余额。';
      const label = balance.scope === 'wallet' ? '钱包余额' : balance.scope === 'token' ? '密钥余额' : '余额';
      const currency = /^[A-Z]{3}$/.test(balance.currency ?? '') ? ` ${balance.currency}` : '';
      return `${label}：${amountFormat.format(balance.amount)}${currency}`;
    }

    function ModelGroup({ group, models, settings, pending, setModel }) {
      const titleId = useId();
      const keepOne = group === 'codex' && models.filter((model) => model.enabled === true).length === 1;
      const availability = settings?.registered !== true ? '该模型组当前未注册。' : '该模型组当前不可修改。';
      return h('section', { className: 'pixelSettingsGroup', 'aria-labelledby': titleId },
        h('h4', { id: titleId }, GROUPS[group]),
        settings?.canConfigure !== true && h('p', { className: 'pixelSettingsMeta' }, availability),
        group === 'codex' && settings?.canConfigure === true && h('p', { className: 'pixelSettingsMeta' }, '至少保留一个 Codex 模型。'),
        models.length === 0
          ? h('p', { className: 'pixelSettingsMeta' }, '此组没有模型。')
          : h('ul', { className: 'pixelSettingsList', role: 'list' }, models.map((model) =>
            h('li', { className: 'pixelSettingsModel', key: model.id },
              h('label', null,
                h('input', {
                  type: 'checkbox', checked: model.enabled === true,
                  disabled: Boolean(pending) || settings?.canConfigure !== true || (keepOne && model.enabled === true),
                  'aria-label': `${GROUPS[group]} · ${model.name || model.id}`,
                  onChange: (event) => setModel(group, model.id, event.currentTarget.checked),
                }),
                h('span', { className: 'pixelSettingsModelText' },
                  h('span', { className: 'pixelSettingsLabel' }, model.name || model.id),
                  h('span', { className: 'pixelSettingsMeta' }, [model.id, model.api].filter(Boolean).join(' · ')),
                  h('span', { className: 'pixelSettingsMeta pixelSettingsLimits' },
                    h('span', null, `上下文：${formatLimit(model.contextWindow)}`),
                    h('span', null, `最大输出：${formatLimit(model.maxTokens)}`),
                  ),
                ),
              ),
            ),
          )),
      );
    }

    const PROTOCOLS = {
      'openai-responses': 'Responses', 'openai-completions': 'Chat Completions', 'anthropic-messages': 'Anthropic Messages',
    };
    const VIEWS = { all: '全部', visible: '已显示', pending: '待添加', hidden: '已隐藏' };
    const options = labels => Object.entries(labels).map(([value, label]) => h('option', { key: value, value }, label));
    const actionButton = (label, disabled, onClick, primary = false) => h('button', {
      type: 'button', className: primary ? `${BUTTON} pixelPrimary` : BUTTON, disabled, onClick,
    }, label);
    const meta = text => h('p', { className: 'pixelSettingsMeta' }, text);
    const positive = value => Number.isSafeInteger(value) && value > 0;
    const ceiling = (...values) => Math.min(...values.filter(positive));
    function modelLimits(row, rec) {
      return {
        contextWindow: ceiling(rec?.limits?.contextWindow ?? row?.limits?.contextWindow),
        maxTokens: ceiling(rec?.limits?.maxTokens ?? row?.limits?.maxTokens ?? row?.limitHint),
      };
    }
    function modelDraft(row, rec = row.recommendation) {
      const values = rec || row;
      return {
        id: row.id, name: row.name || row.id,
        api: rec ? rec.api || '' : row.api ?? (row.apis?.length === 1 ? row.apis[0] : ''),
        contextWindow: String(values.contextWindow ?? ''), maxTokens: String(values.maxTokens ?? ''),
        vision: values.vision === true, reasoning: values.reasoning === true,
      };
    }
    function modelIssue(draft, limits = {}) {
      if (!draft.name.trim()) return '请填写显示名称。';
      if (!Object.hasOwn(PROTOCOLS, draft.api)) return '请选择并确认模型协议。';
      if (![draft.contextWindow, draft.maxTokens].every(value => /^\d+$/.test(value) && Number.isSafeInteger(+value) && +value > 0)) {
        return '请填写上下文长度和最大输出，均须为正整数。';
      }
      if (+draft.contextWindow > 10_000_000) return '上下文长度不能超过 10,000,000 token。';
      if (+draft.maxTokens > 1_000_000) return '最大输出不能超过 1,000,000 token。';
      if (+draft.contextWindow > limits.contextWindow) return `上下文长度超过已知上限 ${formatLimit(limits.contextWindow)}。`;
      if (+draft.maxTokens > limits.maxTokens) return `最大输出超过已知上限 ${formatLimit(limits.maxTokens)}。`;
      if (+draft.maxTokens > +draft.contextWindow) return '最大输出不能超过上下文长度。';
      return '';
    }
    function modelPayload(draft) {
      return { id: draft.id, api: draft.api, vision: draft.vision, name: draft.name.trim(),
        contextWindow: +draft.contextWindow, maxTokens: +draft.maxTokens,
        reasoning: draft.api !== 'anthropic-messages' && draft.reasoning };
    }
    // Pricing is advisory: never turn an input boundary into a validation limit.
    function tierPlan(row, base, price) {
      const first = price?.tiers?.[0];
      if (!positive(first?.max) || !price.tiers[1] || !base || !positive(base.contextWindow) || !positive(base.maxTokens)) return null;
      const limits = modelLimits(row, base);
      const capacity = Math.min(base.contextWindow, limits.contextWindow, 10_000_000);
      const output = Math.min(base.maxTokens, limits.maxTokens, 1_000_000);
      const pair = (contextWindow, cap) => ({ contextWindow, maxTokens: Math.min(output, cap, Math.floor(contextWindow / 8)) });
      const balanced = pair(Math.min(capacity, first.max), 32768);
      if (!positive(balanced.maxTokens)) return null;
      return { balanced, economy: pair(Math.floor(balanced.contextWindow * 0.75), 8192),
        long: pair(capacity, 65536), full: {contextWindow: capacity, maxTokens: Math.min(output, capacity)} };
    }
    function PricingNote({ price, plan, draft, source, adding, apply }) {
      if (!price) return meta('未匹配到公开价格，按模型能力或原配置设置。');
      if (price.unsupported) return meta('无法可靠识别计费规则，按模型能力或原配置设置。');
      if (!price.tiers?.length) return meta('公开价目未列出长度分档，按模型能力设置。');
      const pair = row => `${formatLimit(+row.contextWindow)} / ${formatLimit(+row.maxTokens)}`;
      const threshold = row => Math.floor(Math.min(+row.contextWindow * 0.8, +row.contextWindow - +row.maxTokens - 65536));
      const estimate = row => positive(threshold(row)) ? formatLimit(threshold(row)) : '余量不足，请核对压缩设置';
      const delta = n => `${n > 0 ? '+' : ''}${Number(n.toPrecision(6))}`;
      return h('div', {className:'pixelSettingsGroup'},
        plan && meta(`${adding ? '草稿' : '已保存'} ${pair(adding ? draft : source)} · 均衡 ${pair(plan.balanced)}（上下文 / 最大输出）`),
        plan && meta(`均衡取能力参考与首档上界的较小值，输出最多留 1/8，且不超过 32,768。${plan.balanced.maxTokens < +(adding ? draft : source).maxTokens ? '降低最大输出可能缩短单次回复。' : ''}`),
        plan && apply,
        price.tiers.length === 1 ? meta('公开价目仅列出单一费率，按模型能力设置。') : meta(`首档输入最多 ${formatLimit(price.tiers[0].max)}，含缓存读写，不是窗口上限。${+draft.contextWindow > price.tiers[0].max ? '当前窗口可能跨档。' : ''}`),
        h('details', null, h('summary', null, '平台基础价与压缩估算'),
          meta('每百万 token 美元基础价（输入 / 输出），不含账户分组倍率及缓存折扣，非实付。'),
          price.tiers.map(({min,max,input,output}, i) => {
            const prev = price.tiers[i-1];
            return h('p', {className:'pixelSettingsMeta',key:min}, `${integerFormat.format(min)}${max == null ? ' 起' : '–'+integerFormat.format(max)}：$${input} / $${output}${prev ? `（较上档 ${delta(input-prev.input)} / ${delta(output-prev.output)}）` : ''}`);
          }),
          meta(`假设按窗口 80%、安全余量 65,536、全额预留最大输出，预计压缩点：草稿 ${estimate(draft)}${plan ? `，均衡 ${estimate(plan.balanced)}` : ''}。实际取决于请求与宿主设置，不能保证不跨档。`)));
    }
    function ModelEditor({ draft, update, adding, source, latest, busy, canUse, submit, cancel, price, plan }) {
      const [advanced, setAdvanced] = useState(!adding || !latest);
      const [applied, setApplied] = useState(adding ? latest : null);
      const [preview, setPreview] = useState(null);
      const [accepted, setAccepted] = useState(null);
      const apis = adding ? source?.apis ?? [] : [draft.api];
      const choices = Object.keys(PROTOCOLS).filter(api => !apis.length || apis.includes(api));
      const rec = latest && (adding || latest.api === draft.api) ? latest : null;
      const limits = modelLimits(source, rec);
      const estimated = !!applied && (applied.verified !== true || rec?.verified !== true || !rec.api || rec.api !== draft.api);
      const confirmed = accepted?.draft === draft && accepted.rec === rec;
      const customized = applied && (applied.api !== draft.api || applied.contextWindow !== +draft.contextWindow
        || applied.maxTokens !== +draft.maxTokens || applied.vision !== draft.vision || applied.reasoning !== draft.reasoning);
      const issue = !source ? '当前列表中已找不到该模型，请取消后重新选择。'
        : draft.api && !choices.includes(draft.api) ? '目录中的协议已变化，请重新选择。'
        : (draft.vision && latest?.noVision) || (draft.reasoning && latest?.noReasoning) ? '目录明确不支持所选能力，请在高级自定义中取消勾选。'
        : modelIssue(draft, limits) || (!canUse(draft.api) ? '该协议的模型组当前不可修改。' : '')
          || (estimated && !confirmed ? '请先确认使用估算值。' : '');
      const apply = () => {
        const next = modelDraft(draft, rec);
        const api = next.api || draft.api;
        const context = Math.min(+next.contextWindow, limits.contextWindow, 10_000_000);
        update({ ...next, api, reasoning: api !== 'anthropic-messages' && next.reasoning,
          contextWindow: String(context), maxTokens: String(Math.min(+next.maxTokens, context, limits.maxTokens, 1_000_000)) });
        setApplied(rec);
        setPreview(null);
      };
      const purpose = (label, context, output) => actionButton(label, busy || !positive(context) || !positive(output), () => {
        if (rec && rec.verified !== true) setApplied(rec);
        setPreview(null);
        const size = Math.min(context, limits.contextWindow, 10_000_000);
        update({ ...draft, contextWindow: String(size), maxTokens: String(Math.min(output, size, limits.maxTokens, 1_000_000)) });
      });
      const preset = (name, label, numbers) => {
        const max = name === 'maxTokens' ? ceiling(limits.maxTokens, +draft.contextWindow, 1_000_000) : limits.contextWindow;
        return h('label', { className: 'pixelSettingsLabel' }, `${label}预设`,
          h('select', { className: 'pixelSettingsInput', 'aria-label': `${label}预设`, disabled: busy,
            value: numbers.includes(+draft[name]) ? draft[name] : '',
            onChange: e => update({ ...draft, [name]: e.currentTarget.value }) },
          h('option', { value: '' }, '自定义'), numbers.map(n => h('option', {
            key: n, value: String(n), disabled: n > max,
          }, `${formatLimit(n)}${n > max ? '（超出上限）' : ''}`))));
      };
      const input = (name, label, numeric = false) => h('label', { className: 'pixelSettingsLabel' }, label,
        h('input', { className: 'pixelSettingsInput', 'aria-label': label, value: draft[name], disabled: busy,
          inputMode: numeric ? 'numeric' : 'text', onChange: e => update({ ...draft, [name]: e.currentTarget.value }) }));
      const ability = (name, label, disabled) => h('label', null,
        h('input', { type: 'checkbox', 'aria-label': label, disabled: busy || disabled,
          checked: !disabled && draft[name], onChange: e => update({ ...draft, [name]: e.currentTarget.checked }) }), label);
      return h('form', { className: 'pixelSettingsForm', onSubmit: e => { e.preventDefault(); if (!busy && !issue) return submit(); } },
        h('h4', null, `${adding ? '添加' : '编辑'}模型 · ${source?.name || draft.id}${source?.name && source.name !== draft.id ? `（${draft.id}）` : ''}`),
        source && h(PricingNote, {price,plan,draft,source,adding,apply:plan && purpose('应用智能推荐',plan.balanced.contextWindow,plan.balanced.maxTokens)}),
        applied && meta(`${customized ? '已手动调整，原推荐' : '智能推荐'} · ${applied.detail || ''} 来源：协议 ${applied.sources?.api || '待确认'}，上下文 ${applied.sources?.contextWindow || '未知'}，输出 ${applied.sources?.maxTokens || '未知'}。`),
        applied && meta(`当前设置：对话总容量 ${formatLimit(+draft.contextWindow)}，单次回复上限 ${formatLimit(+draft.maxTokens)}。${draft.vision ? '可输入图片。' : ''}${draft.reasoning && draft.api !== 'anthropic-messages' ? '已开启推理。' : ''}`),
        adding && !apis.length && meta('目录未声明协议，请按服务商说明手动确认。'),
        adding && source?.manualResponses && meta('目录未明确列出 Responses。如需按 Codex 方式接入，请先确认支持 Responses。添加后不可更改协议。'),
        adding && !source?.manualResponses && apis.length > 1 && meta('目录列出多个协议，请选择一个。添加后不可更改协议。'),
        h('div', { className: 'pixelCatalogFields' },
          input('name', '显示名称'),
          h('label', { className: 'pixelSettingsLabel' }, '模型协议',
            h('select', { className: 'pixelSettingsInput', 'aria-label': '模型协议', disabled: busy || !adding || (apis.length === 1 && draft.api === apis[0]),
              value: choices.includes(draft.api) ? draft.api : '', onChange: e => {
                const api = e.currentTarget.value;
                update({ ...draft, api, reasoning: api !== 'anthropic-messages' && draft.reasoning });
              } }, !draft.api || !choices.includes(draft.api) ? h('option', { value: '' }, '请选择协议') : null,
            choices.map(api => h('option', { key: api, value: api }, PROTOCOLS[api]))))),
        rec && rec !== applied && h('div', { className: 'pixelSettingsGroup' },
          meta(`最新推荐：${PROTOCOLS[rec.api] || '协议待确认'} · 上下文 ${formatLimit(rec.contextWindow)} · 最大输出 ${formatLimit(rec.maxTokens)}。${rec.detail || ''}`),
          preview === rec ? h('div', { className: 'pixelCatalogTools' },
            meta('将替换草稿中的推荐参数和能力选项，保留显示名称。保存后才会生效。'),
            actionButton('确认应用推荐', busy, apply), actionButton('保留草稿', busy, () => setPreview(null)))
            : actionButton(plan ? '预览参数和能力选项' : '应用最新推荐', busy, () => setPreview(rec))),
        !adding && latest && !rec && meta('推荐协议不同，不能覆盖现有模型。'),
        !adding && positive(source?.limitHint) && h('div', { className: 'pixelCatalogTools' },
          meta(`服务端曾提示最大输出不能超过 ${formatLimit(source.limitHint)}。修正只会更新草稿。`),
          actionButton('按提示修正最大输出', busy || (+draft.maxTokens > 0 && +draft.maxTokens <= Math.min(source.limitHint, limits.maxTokens)),
            () => update({ ...draft, maxTokens: String(ceiling(source.limitHint, limits.maxTokens, +draft.contextWindow, 1_000_000)) }))),
        adding && (applied || latest) && h('button', { type: 'button', className: BUTTON, disabled: busy,
          'aria-expanded': advanced, onClick: () => setAdvanced(!advanced) }, advanced ? '收起高级自定义' : '高级自定义'),
        advanced && h('div', { className: 'pixelSettingsGroup' },
          h('div', { className: 'pixelCatalogTools' },
            adding && !plan && rec && rec === applied && actionButton('智能推荐', busy, apply),
            purpose('经济', plan?.economy.contextWindow ?? Math.min(16384, rec?.contextWindow ?? source?.contextWindow), plan?.economy.maxTokens ?? Math.min(2048, rec?.maxTokens ?? source?.maxTokens)),
            purpose('均衡', plan?.balanced.contextWindow ?? rec?.contextWindow ?? source?.contextWindow, plan?.balanced.maxTokens ?? rec?.maxTokens ?? source?.maxTokens),
            purpose('长文', plan?.long.contextWindow ?? rec?.contextWindow ?? source?.contextWindow, plan?.long.maxTokens ?? Math.min(65536, rec?.maxTokens ?? source?.maxTokens)),
            purpose('充分发挥', Number.isFinite(limits.contextWindow) ? limits.contextWindow : plan?.full.contextWindow ?? rec?.contextWindow ?? source?.contextWindow,
              Number.isFinite(limits.maxTokens) ? limits.maxTokens : plan?.full.maxTokens ?? rec?.maxTokens ?? source?.maxTokens)),
          meta('经济为输入留更多余量。长文和充分发挥可能跨档。充分发挥使用已知上限，未知时沿用推荐或原值。修改只影响草稿，保存后生效。'),
          meta(`上下文包括对话历史、输入和回复；最大输出只限制单次回复。单位为 token（文本片段）。已知上限：上下文 ${Number.isFinite(limits.contextWindow) ? formatLimit(limits.contextWindow) : '未知'}，输出 ${Number.isFinite(limits.maxTokens) ? formatLimit(limits.maxTokens) : '未知'}。`),
          h('div', { className: 'pixelCatalogFields' },
            preset('contextWindow', '上下文长度', [8192, 16384, 32768, 65536, 131072, 200000, 256000, 272000, 400000, 500000, 1000000]), input('contextWindow', '上下文长度', true),
            preset('maxTokens', '最大输出', [512, 1024, 2048, 4096, 8192, 16384, 32768, 64000, 128000]), input('maxTokens', '最大输出', true)),
          h('div', { className: 'pixelCatalogTools' }, ability('vision', '支持图片', !!latest?.noVision && !draft.vision),
            (!latest?.noReasoning || draft.reasoning) && ability('reasoning', '支持推理', !draft.api || draft.api === 'anthropic-messages')),
          meta('仅勾选已确认的能力。')),
        estimated && h('div', { className: 'pixelCatalogTools' },
          meta('部分参数为估算，实际可用范围可能不同。若请求失败，请核对协议或调低长度。'),
          h('label', null, h('input', { type: 'checkbox', 'aria-label': '确认使用估算值', disabled: busy,
            checked: confirmed, onChange: e => setAccepted(e.currentTarget.checked ? { draft, rec } : null) }), '确认使用估算值')),
        issue && h('p', { className: 'pixelSettingsMeta', role: 'status' }, issue),
        h('div', { className: 'pixelCatalogTools' }, actionButton(adding ? '确认添加' : '保存修改', busy || !!issue, submit, true),
          actionButton('取消', busy, cancel)));
    }

    function validDirectory(data) {
      return Array.isArray(data?.candidates) && data.snapshot && Number.isFinite(data.at);
    }
    const supportsEfforts = row => Array.isArray(row?.efforts) && Array.isArray(row.availableEfforts) && row.availableEfforts.length > 0;
    const effortSummary = row => !supportsEfforts(row) ? '当前模型或协议不支持设置思考档位'
      : `思考档位（${row.customEfforts ? '自定义' : '默认'}）${row.efforts.join('、') || '不指定'}${row.verifiedEfforts ? '' : ' · 未验证'}`;

    function EffortEditor({ id, row, draft, update, disabled, busy, save, cancel }) {
      const available = supportsEfforts(row) ? row.availableEfforts : [];
      const next = available.filter(level => draft.includes(level));
      const unchanged = next.length === row?.efforts?.length && next.every(level => row.efforts.includes(level));
      return h('div', { className: 'pixelSettingsForm' },
        h('strong', null, `${id} · 思考档位`),
        !available.length ? meta('模型已移除或不再支持设置思考档位，请返回列表。') : h('div', { className: 'pixelSettingsGroup' },
          meta(`当前${effortSummary(row)}`),
          !row.verifiedEfforts && meta('此模型的档位尚未验证。请按模型文档选择，不支持的档位可能导致请求失败。'),
          meta('勾选要在模型选择器中显示的档位，取消勾选即可移除。全部清空表示不指定思考档位。'),
          h('div', { className: 'pixelCatalogTools', role: 'group', 'aria-label': `${id} 可选思考档位` },
            available.map(level => h('label', { key: level }, h('input', {
              type: 'checkbox', 'aria-label': `思考档位 ${level}`, checked: next.includes(level), disabled,
              onChange: e => update(e.currentTarget.checked ? [...next, level] : next.filter(item => item !== level)),
            }), level)))),
        h('div', { className: 'pixelCatalogTools' },
          actionButton('保存档位', disabled || !available.length || unchanged, () => save(next), true),
          actionButton('清空', disabled || !next.length, () => update([])),
          actionButton('恢复默认', disabled || !available.length || (!row.customEfforts && unchanged), () => row.customEfforts ? save(null) : update(row.efforts)),
          actionButton('取消', busy, cancel)));
    }

    function ModelCatalog({ status, pending, run, checks, rpc, directory, setDirectory }) {
      const [pricing,setPricing] = useState(null);
      const [loading,setLoading] = useState(false);
      const sequence = useRef(0);
      const refresh = useCallback(async (force = false) => {
        const request = ++sequence.current;
        setLoading(true);
        try {
          const data = await call(rpc,{ action:'pricing', force });
          if (!Array.isArray(data.models) || !positive(data.updatedAt)) throw new Error();
          if (request === sequence.current) setPricing(data);
        } catch {
          if (request === sequence.current) setPricing(last => ({...last, stale:true}));
        } finally {
          if (request === sequence.current) setLoading(false);
        }
      }, [rpc]);
      useEffect(() => {
        if (status.publicPricing) refresh();
        return () => { sequence.current++; };
      }, [refresh,status.publicPricing]);
      useEffect(() => {
        if (!pricing?.updatedAt || pricing.stale) return;
        const timer = setTimeout(() => setPricing(last => last === pricing ? {...last,stale:true} : last), Math.max(0,pricing.updatedAt+86400000-Date.now()));
        return () => clearTimeout(timer);
      }, [pricing]);
      const [notice, setNotice] = useState(null);
      const [query, setQuery] = useState('');
      const [view, setView] = useState('all');
      const [protocol, setProtocol] = useState('');
      const [selected, setSelected] = useState(new Set());
      const [editor, setEditor] = useState(null);
      const busy = !!pending;
      const local = new Map(status.models.map(row => [row.id, row]));
      const {remote, prices, plans} = useMemo(() => {
        const prices = new Map((pricing?.models ?? []).map(p => [p.id,p]));
        const remote = new Map((directory?.candidates ?? []).map(row => [row.id,row]));
        const plans = new Map();
        if (pricing?.stale === false && Date.now() < pricing.updatedAt + 86400000) {
          const sources = new Map([...remote,...status.models.map(row => [row.id,row])]);
          for (const [id,row] of sources) {
            const candidate = remote.get(id), rec = candidate?.recommendation;
            if (row.api && rec && rec.api !== row.api) continue;
            const plan = tierPlan(row,rec || row,prices.get(id));
            if (!plan) continue;
            plans.set(id,plan);
            if (candidate) remote.set(id,rec ? {...candidate,recommendation:{...rec,...plan.balanced}} : {...candidate,...plan.balanced});
          }
        }
        return {remote,prices,plans};
      },[directory,pricing,status.models]);
      const fresh = [...remote.values()].filter(row => !local.has(row.id));
      const rows = [...status.models, ...fresh];
      const state = row => !local.has(row.id) ? 'pending' : row.enabled ? 'visible' : 'hidden';
      const canUse = api => status.groups[api === 'openai-responses' ? 'codex' : 'api']?.canConfigure === true;
      const editable = row => row.api ? canUse(row.api) : (row.apis.length ? row.apis : Object.keys(PROTOCOLS)).some(canUse);
      const search = query.trim().toLowerCase();
      const results = rows.filter(row => (view === 'all' || state(row) === view)
        && (!protocol || row.api === protocol || row.apis?.includes(protocol))
        && `${row.id} ${row.name}`.toLowerCase().includes(search));
      const selectable = results.filter(editable);
      const chosen = selectable.filter(row => selected.has(row.id));
      const drafts = chosen.filter(row => state(row) === 'pending');
      const ready = [], incomplete = [];
      for (const row of drafts) {
        const draft = modelDraft(row);
        const rec = row.recommendation;
        if ((rec && (rec.verified !== true || !positive(rec.contextWindow) || !positive(rec.maxTokens)))
          || modelIssue(draft, modelLimits(row, rec)) || !canUse(draft.api) || (row.apis.length && !row.apis.includes(draft.api))) {
          incomplete.push(row);
        } else ready.push(draft);
      }
      const ids = kind => chosen.filter(row => state(row) === kind).map(row => row.id);
      const changeFilter = setter => e => { setter(e.currentTarget.value); setSelected(new Set()); };
      const discover = async () => {
        const reply = await run({ action: 'discoverModels' });
        if (!reply) return;
        if (!reply.ok || !validDirectory(reply)) {
          setNotice({ error: true, text: `获取失败，${directory ? '仍显示上次获取的目录' : '本地模型未变'}。${reply.text || '请稍后重试。'}` });
          return;
        }
        setDirectory(reply);
        setNotice(null);
        setSelected(new Set());
      };
      const manage = async (op, items, efforts) => {
        const command = { action: 'manageModels', revision: status.revision, op };
        if (op === 'efforts') command.efforts = efforts;
        if (op === 'add') command.snapshot = directory.snapshot;
        if (op === 'add' || op === 'edit') command.models = items.map(modelPayload);
        else command.ids = items;
        const reply = await run(command);
        if (!reply) return;
        if (!reply.ok) {
          setNotice({ error: true, code: reply.code, text: `本次更改未保存。${reply.text}` });
          return;
        }
        setEditor(null);
        setSelected(new Set());
        if (op === 'efforts') {
          setNotice({ text: `${items[0]} 已${efforts === null ? '恢复默认' : '保存'}思考档位。` });
          return;
        }
        const verb = { add: '添加', edit: '更新', show: '恢复', hide: '隐藏' }[op];
        setNotice({ text: `已${verb} ${items.length} 个模型。${op === 'add' && !editor && incomplete.length ? `另有 ${incomplete.length} 个需补充资料。` : ''}` });
      };
      const open = row => { setNotice(null); setEditor({ adding: !local.has(row.id), draft: modelDraft(row) }); };
      const renderRow = row => {
        const kind = state(row);
        const adding = kind === 'pending';
        const disabled = busy || !editable(row);
        const check = checks.get(`${row.group}:${row.id}`);
        const listed = remote.get(row.id);
        const rec = listed?.recommendation;
        const values = adding && rec ? rec : row;
        const mode = adding ? (rec ? rec.verified ? '智能推荐' : '推荐估算，需确认' : '手动配置')
          : row.custom ? (rec && ['api', 'contextWindow', 'maxTokens', 'vision', 'reasoning'].every(key => row[key] === rec[key]) ? '与推荐一致' : '手动配置') : '内置';
        const availability = adding ? (modelIssue(modelDraft(row)) ? '需补充资料' : '')
          : directory?.offline ? '离线缓存，当前可用性未知' : directory ? !listed ? '当前 Key 未列出' : listed.manualResponses && row.api === 'openai-responses' ? '目录未明确协议' : listed.apis.length && !listed.apis.includes(row.api) ? '当前接口未列出' : '目录已列出'
          : check && Object.hasOwn(CHECK_LABELS, check.code) ? CHECK_LABELS[check.code] : '';
        const protocolName = adding ? row.apis.map(api => row.manualResponses && api === 'openai-responses' ? 'Responses（待确认）' : PROTOCOLS[api]).join(' / ') || '协议待确认' : PROTOCOLS[row.api];
        return h('li', { key: row.id, className: 'pixelSettingsRow' },
          h('label', { className: 'pixelCatalogPick' },
            h('input', { type: 'checkbox', 'aria-label': `选择 ${row.id}`, checked: selected.has(row.id), disabled,
              onChange: e => {
                const next = new Set(selected);
                if (e.currentTarget.checked) next.add(row.id); else next.delete(row.id);
                setSelected(next);
              } }),
            h('span', { className: 'pixelSettingsModelText' },
              h('span', null, `${row.name || row.id} · ${VIEWS[kind]}`),
              h('span', { className: 'pixelSettingsMeta' }, [row.id, protocolName, mode, availability, !editable(row) && '模型组不可修改'].filter(Boolean).join(' · ')),
              h('span', { className: 'pixelSettingsMeta pixelSettingsLimits' }, `上下文 ${formatLimit(values.contextWindow)} · 最大输出 ${formatLimit(values.maxTokens)}`),
              !adding && Array.isArray(row.availableEfforts) && h('span', { className: 'pixelSettingsMeta' }, effortSummary(row)))),
          h('div', { className: 'pixelCatalogTools' },
            !adding && supportsEfforts(row) && actionButton('思考档位', disabled, () => {
              setNotice(null);
              setEditor({ effortId: row.id, draft: row.efforts });
            }),
            (adding || row.custom) && actionButton(adding ? '添加' : '编辑', disabled, () => open(row)),
            !adding && actionButton(row.enabled ? '隐藏' : '恢复', disabled, () => manage(row.enabled ? 'hide' : 'show', [row.id]))));
      };
      return h('div', { className: 'pixelSettingsCard pixelCatalog' },
        h('div', { className: 'pixelSettingsRow' }, h('h3', null, '模型管理'),
          actionButton('获取最新模型', busy || !status.configured, discover, true)),
        status.publicPricing && h('div',{className:'pixelCatalogTools'},
          actionButton('刷新价格', loading, () => refresh(true)),
          h('span',{className:'pixelSettingsMeta',role:'status'},loading ? '正在读取公开价格…' : !pricing?.updatedAt ? '价格暂不可用，按模型能力设置。' :
            `Pixel 公开价格 · ${new Date(pricing.updatedAt).toLocaleString('zh-CN')}${pricing.stale ? ' · 已过期，仅供参考，按模型能力设置。' : ''}`)),
        directory?.offline && h('p', { role: 'status' }, '正在显示离线缓存，目录可能已过期。联网后请重新获取。'),
        meta(directory ? `上次获取：${new Date(directory.at).toLocaleString()} · 待添加 ${fresh.length} 个${directory.offline ? '' : '（当前 Key 列出但未添加）'}`
          : status.configured ? '手动获取当前 Key 的模型目录，不会自动添加或恢复模型。' : '配置密钥后可获取最新模型。'),
        meta('目录不验证生成、工具或图片能力。隐藏只影响模型选择器，不会切换已有会话。'),
        pending === 'discoverModels' || pending === 'manageModels' ? h('p', { role: 'status' }, pending === 'discoverModels' ? '正在获取模型目录…' : '正在保存模型设置…')
          : notice && h('p', { role: notice.error ? 'alert' : 'status', className: notice.error ? 'pixelSettingsFeedback pixelSettingsError' : 'pixelSettingsFeedback' }, notice.text),
        notice?.code === 'STALE_CONFIG' && actionButton('重新读取配置', busy, async () => {
          const reply = await run({ action: 'status' });
          if (reply?.ok) { setNotice({ text: '已重新读取配置，请核对后再提交。' }); setSelected(new Set()); }
        }),
        editor?.effortId ? h(EffortEditor, { id: editor.effortId, row: local.get(editor.effortId), draft: editor.draft, busy,
          disabled: busy || !local.has(editor.effortId) || !editable(local.get(editor.effortId)),
          update: draft => setEditor({ ...editor, draft }), cancel: () => { setEditor(null); setNotice(null); },
          save: efforts => manage('efforts', [editor.effortId], efforts) })
        : !rows.length ? meta(directory ? '目录为空，可稍后重新获取。' : '尚未添加模型。')
        : editor ? h(ModelEditor, { ...editor, busy, canUse, price: prices.get(editor.draft.id), plan: plans.get(editor.draft.id), latest: remote.get(editor.draft.id)?.recommendation,
          source: editor.adding ? !local.has(editor.draft.id) && remote.get(editor.draft.id) : local.get(editor.draft.id),
          update: draft => setEditor({ ...editor, draft }), cancel: () => { setEditor(null); setNotice(null); },
          submit: () => manage(editor.adding ? 'add' : 'edit', [editor.draft]) })
        : h('div', { className: 'pixelSettingsGroup' },
          h('div', { className: 'pixelCatalogTools' },
            h('input', { type: 'search', className: 'pixelSettingsInput', placeholder: '搜索名称或 ID', 'aria-label': '搜索模型', value: query, onChange: changeFilter(setQuery) }),
            h('select', { className: 'pixelSettingsInput', 'aria-label': '模型状态', value: view, onChange: changeFilter(setView) }, options(VIEWS)),
            h('select', { className: 'pixelSettingsInput', 'aria-label': '筛选协议', value: protocol, onChange: changeFilter(setProtocol) }, options({ '': '全部协议', ...PROTOCOLS }))),
          h('div', { className: 'pixelCatalogTools' },
            h('label', null, h('input', { type: 'checkbox', 'aria-label': '全选当前结果', disabled: busy || !selectable.length,
              checked: !!chosen.length && chosen.length === selectable.length,
              onChange: e => setSelected(new Set(e.currentTarget.checked ? selectable.map(row => row.id) : [])) }), `全选 · ${results.length} 项`),
            !!chosen.length && meta(`已选 ${chosen.length} 项`),
            !!drafts.length && actionButton('批量添加', busy || !ready.length, () => manage('add', ready)),
            !!ids('visible').length && actionButton('批量隐藏', busy, () => manage('hide', ids('visible'))),
            !!ids('hidden').length && actionButton('批量恢复', busy, () => manage('show', ids('hidden')))),
          !!incomplete.length && meta(`仅添加资料齐全的 ${ready.length} 项。需补充资料或单独确认：${incomplete.map(row => row.id).join('、')}`),
          results.length ? h('ul', { role: 'list', className: 'pixelSettingsList pixelCatalogList' }, results.map(renderRow))
            : meta(view === 'pending' && !directory ? '请先获取最新模型。' : '没有符合条件的模型。')));
    }

    const IDLE_MINUTES = [2, 3, 5, 10, 20, 30];
    const RECOVERY_DEFAULTS = { enabled: true, mode: 'conservative', maxRetries: 2, failover: true, threshold: 3, cooldownMinutes: 5 };
    const MODES = { conservative: '保守', balanced: '均衡', aggressive: '激进' };
    const PRESETS = { mode: Object.keys(MODES), maxRetries: [1, 2, 3], threshold: [2, 3, 5], cooldownMinutes: [1, 5, 10, 30] };
    const validRecovery = value => typeof value?.enabled === 'boolean' && typeof value.failover === 'boolean'
      && Object.entries(PRESETS).every(([key, choices]) => choices.includes(value[key]));
    function RecoverySettings({ value, disabled, run }) {
      const settings = validRecovery(value) ? value : RECOVERY_DEFAULTS;
      const control = (key, label, unit = '') => {
        const choices = PRESETS[key];
        const blocked = disabled || (key !== 'enabled' && !settings.enabled)
          || (['threshold', 'cooldownMinutes'].includes(key) && !settings.failover);
        const props = { 'aria-label': label, disabled: blocked, onChange: event => {
          const target = event.currentTarget;
          const next = !choices ? target.checked : key === 'mode' ? target.value : Number(target.value);
          if (blocked || next === settings[key]) return;
          const recovery = Object.fromEntries(Object.keys(RECOVERY_DEFAULTS).map(name => [name, name === key ? next : settings[name]]));
          if (validRecovery(recovery)) return run({ action: 'setRecovery', recovery });
        } };
        return h('label', { className: 'pixelSettingsRow pixelSettingsLabel' }, label,
          choices ? h('select', { ...props, className: BUTTON, value: settings[key] }, choices.map(choice =>
            h('option', { key: choice, value: choice }, key === 'mode' ? MODES[choice] : `${choice} ${unit}`)))
          : h('input', { ...props, type: 'checkbox', checked: settings[key] }));
      };
      return h('div', { className: 'pixelSettingsCard' },
        h('h3', null, '请求失败时的处理'),
        control('enabled', '自动恢复'),
        h('p', { className: 'pixelSettingsMeta' }, '重试可能导致重复计费。所有模式在已有输出后不再重试。'),
        control('mode', '重试模式'),
        h('p', { className: 'pixelSettingsMeta' }, '保守：仅在明确未建立连接时重试。均衡：另含 502、503、504，以及明确给出短时 Retry-After 的 429。激进：还会在首次输出前发生空闲超时时重试。'),
        control('maxRetries', '最多重试', '次'),
        control('failover', '自动切换线路'),
        h('p', { className: 'pixelSettingsMeta' }, '开启后，请求可能改由另一入口发送：国内入口直连，国际入口使用环境代理。线路连续失败达到阈值后会暂时冷却。'),
        control('threshold', '连续失败阈值', '次'), control('cooldownMinutes', '冷却时间', '分钟'));
    }
    const ROUTES = { cn: '国内直连', api: '国际入口' };
    const SWITCH_REASON = { COOLDOWN: '线路冷却', CONNECT: '连接失败', HTTP: 'HTTP 错误', IDLE_TIMEOUT: '空闲超时', RATE_LIMIT: '限流' };
    const OUTCOME = { ok: '已完成', failed: '失败', cancelled: '已取消', running: '进行中', completed: '已完成', aborted: '已取消', error: '失败' };
    const PHASE = { preparing: '准备中', connecting: '连接中', waiting: '等待响应', streaming: '接收中', completed: '已完成', cancelled: '已取消' };
    const FAILURE = {
      CONNECTION: '连接失败', WAIT_RESPONSE: '等待响应时出错', STREAM_INTERRUPTED: '接收中断', IDLE_TIMEOUT: '流式空闲超时',
      HTTP: '服务返回错误', LOCAL: '本地处理失败', TIMEOUT: '请求超时',
    };
    const labelFor = (labels, key) => typeof key === 'string' && Object.hasOwn(labels, key) ? labels[key] : '';
    const validCount = value => Number.isSafeInteger(value) && value >= 0;
    function timing(label, ms) {
      if (!Number.isFinite(ms) || ms < 0) return '';
      return `${label} ${ms < 1000 ? `${Math.round(ms)} 毫秒` : `${Number((ms / 1000).toFixed(3))} 秒`}`;
    }
    const REUSE = { first: '首次连接', reused: '复用连接', unknown: '连接复用未知' };
    function transportDetails(row) {
      return [labelFor({ sse: 'SSE', ws: 'WebSocket' }, row.transport), labelFor(REUSE, row.connectionReuse),
        timing('首字', row.firstTextMs), validCount(row.inputTokens) && `输入 ${row.inputTokens} token`,
        validCount(row.cachedTokens) && `缓存 ${row.cachedTokens} token`].filter(Boolean).join(' · ');
    }
    function TransportMetrics({ metrics }) {
      if (!metrics) return null;
      const { samples, known, reused, cacheSamples, cachePercent } = metrics;
      if (![samples, known, reused, cacheSamples].every(validCount) || known > samples || reused > known || cacheSamples > samples) return null;
      const cache = cacheSamples && Number.isFinite(cachePercent) && cachePercent >= 0 && cachePercent <= 100
        ? `${Number(cachePercent.toFixed(2))}%` : '未知';
      return h('p', { className: 'pixelSettingsMeta' }, `最近 ${samples} 次 · ${known ? `已知连接中复用 ${reused}/${known}（${Number((100*reused/known).toFixed(1))}%）` : '连接复用未知'} · 输入缓存占比 ${cache}（${cacheSamples} 次有数据）`);
    }
    const displayModel = (id, models) => models?.find(m => m.id === id)?.name || id;
    function Stability({data, models}) {
      if (!data || !validCount(data.total) || !data.total || !validCount(data.success) || data.success > data.total) return null;
      const rate = n => Number.isFinite(n) && n >= 0 && n <= 100 ? `${Number(n.toFixed(1))}%` : '未知';
      const line = text => h('p', {className:'pixelSettingsMeta'}, text);
      const group = (title, values) => {
        const rows = Array.isArray(values) ? values.filter(r => typeof r?.name === 'string' && /^[a-z0-9._:/+-]{1,160}$/i.test(r.name)
          && !/(sk-|nap_)/i.test(r.name) && validCount(r.total) && r.total && validCount(r.success) && r.success <= r.total) : [];
        return line(`${title}：` + (rows.map(r => `${title === '模型' ? displayModel(r.name, models) : r.name} ${r.success}/${r.total}（${rate(100*r.success/r.total)}）`).join(' · ') || '暂无已确认样本'));
      };
      return h('details', null,
        h('summary', null, `日常稳定性 · 成功 ${data.success}/${data.total}（${rate(100*data.success/data.total)}）`),
        line('最多 20 次，重试单计，失败与取消计入分母。房间只统计手动确认的请求。首字只统计成功且有文本的样本。'),
        line([timing('首字 P50',data.p50Ms),timing('首字 P95',data.p95Ms),timing('最长流式空闲',data.maxIdleMs)].filter(Boolean).join(' · ') || '暂无耗时样本'),
        line(`长输入缓存占比（≥1024 token）：${rate(data.longCachePercent)} · ${validCount(data.longCacheSamples) ? data.longCacheSamples : 0} 次有效样本`),
        group('模型', data.models), group('思考强度', data.efforts), group('房间', data.rooms),
        line(IDLE_MINUTES.includes(data.recommendedMinutes) ? `建议空闲超时：${data.recommendedMinutes} 分钟，仅供参考，不自动修改。` : '暂无空闲超时调整建议。'));
    }
    function requestTitle(row, models) {
      const at = Number.isFinite(row.at) && row.at > 0 ? new Date(row.at).toLocaleString('zh-CN') : '';
      const model = typeof row.model === 'string' && /^[a-z0-9._:/+-]{1,160}$/i.test(row.model) && !/(?:^|[/:])(sk-|nap_)/i.test(row.model) ? row.model : '';
      const ordinal = row.retryIndex === 0 ? '首次请求' : PRESETS.maxRetries.includes(row.retryIndex) ? `第 ${row.retryIndex} 次重试` : '';
      const reason = labelFor(SWITCH_REASON, row.switchReason);
      const change = row.switched === true ? `已切换线路${reason ? `：${reason}` : ''}` : reason && `重试原因：${reason}`;
      return [at, displayModel(model, models), labelFor(OUTCOME, row.outcome), labelFor(ROUTES, row.route), ordinal, change].filter(Boolean).join(' · ');
    }
    function requestDetails(row) {
      const id = safeRequestId(row.requestId);
      const code = typeof row.code === 'string' && /^[A-Z0-9_]{1,60}$/.test(row.code) && !/^NAP_/.test(row.code) ? row.code : '';
      const pixelCode = typeof row.pixelCode === 'string' && /^(?!nap_)[a-z0-9_]{1,60}$/.test(row.pixelCode) ? row.pixelCode : '';
      const phase = labelFor(PHASE, row.phase);
      return [labelFor(FAILURE, row.failure), phase && phase !== labelFor(OUTCOME, row.outcome) && `阶段：${phase}`,
        labelFor(DIAG_LABEL, code) || code, Number.isInteger(row.status) && `HTTP ${row.status}`, pixelCode && `Pixel ${pixelCode}`,
        transportDetails(row), timing('总耗时', row.durationMs), timing('收到响应头', row.headersMs), timing('首个事件', row.firstEventMs),
        timing('距上次事件', row.lastEventAgoMs), validCount(row.eventCount) && `收到 ${row.eventCount} 个事件`,
        validCount(row.consecutiveFailures) && `连续失败 ${row.consecutiveFailures} 次`,
        validCount(row.routeFailures) && `线路连续失败 ${row.routeFailures} 次`,
        validCount(row.cooldownUntil) && row.cooldownUntil > 0 && row.cooldownUntil <= 8640000000000000 && `冷却至 ${new Date(row.cooldownUntil).toLocaleString('zh-CN')}`,
        typeof row.gatewayId === 'string' && /^[a-f0-9]{16,40}$/i.test(row.gatewayId) && `CDN 请求 ID ${row.gatewayId}`,
        id && `请求 ID ${id}`].filter(Boolean).join(' · ');
    }
    function summary(row, models) {
      return [requestTitle(row, models), requestDetails(row)].filter(Boolean).join(' · ');
    }
    function RequestHistory({ rows, models }) {
      if (!rows.length) return null;
      return h('details', null,
        h('summary', null, `请求历史（${rows.length} 条，从新到旧）`),
        h('ol', { className: 'pixelSettingsList pixelCatalogList', 'aria-label': '请求历史' }, rows.map((row, index) =>
          h('li', { key: index, className: 'pixelSettingsCheck' }, h('details', null,
            h('summary', null, requestTitle(row, models) || '请求信息不完整'),
            h('p', { className: 'pixelSettingsMeta' }, requestDetails(row) || '暂无更多详情。'))))));
    }
    function safeRequestId(value) {
      return typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9._-]{7,95}$/.test(value) && !/^(sk-|nap_)/i.test(value) ? value : undefined;
    }
    const PROBE_STATE = { running: '测试中', done: '已完成', cancelled: '已取消', failed: '测试失败' };
    const HANDSHAKE = { pending: '尚未完成', open: '已连接', failed: '失败' };
    const PROBE_REASON = {
      DNS: '域名解析失败', TCP: 'TCP 连接失败', TLS: 'TLS 安全连接失败', UPGRADE: '协议升级失败', CLIENT: '客户端握手异常',
      AUTH: '密钥无效', QUOTA: '额度不足', ACCESS: '无权限', RATE_LIMIT: '请求受限', CHANGED: '配置已变更',
      CANCELLED: '已取消', PROTOCOL: '协议不匹配', DISCONNECTED: '连接中断', TRANSPORT: '传输失败',
      INCOMPLETE: '响应不完整', TIMEOUT: '超时', HTTP: '请求失败', UPSTREAM: '上游服务异常',
      PROXY_NOT_CONFIGURED: '严格环境代理模式未配置适用代理',
    };
    const probeTarget = data => data && typeof data.model === 'string' && /^[a-z0-9._:/+-]{1,160}$/i.test(data.model)
      && !/(?:sk-|nap_)/i.test(data.model) && labelFor(ROUTES, data.route) && `${data.model} · ${data.route === 'cn' ? '国内入口' : '国际入口'}`;
    const probeRoom = row => row.ok && typeof row.room === 'string' && /^room-[0-9]{1,20}$/.test(row.room) && row.room;
    function ProbeGroup({ rows, transport }) {
      const group = rows.filter(row => row.transport === transport && row.ok);
      if (!group.length) return null;
      const rooms = group.map(probeRoom).filter(Boolean);
      const room = rooms.length < 2 ? '房间样本不足' : new Set(rooms).size === 1 ? '已确认房间一致' : '已确认房间不一致';
      let input = 0, cached = 0, samples = 0;
      for (const row of group) {
        if (!validCount(row.inputTokens) || !row.inputTokens || !validCount(row.cachedTokens) || row.cachedTokens > row.inputTokens) continue;
        input += row.inputTokens; cached += row.cachedTokens; samples++;
      }
      const rate = input ? `${Number((100 * cached / input).toFixed(2))}%` : '未知';
      return h('p', { className: 'pixelSettingsMeta' }, `${transport === 'ws' ? 'WebSocket' : 'SSE'} · 输入缓存占比 ${rate}（${samples} 次成功样本） · ${room}（${rooms.length} 次确认）`);
    }
    const httpStatus = data => Number.isInteger(data.httpStatus) && data.httpStatus >= 100 && data.httpStatus <= 599 && `HTTP ${data.httpStatus}`;
    function HandshakeCheck({ rpc }) {
      const [message, setMessage] = useState('');
      const [busy, setBusy] = useState(false);
      const lock = useRef(false);
      async function check() {
        if (lock.current) return;
        lock.current = true; setBusy(true); setMessage('正在握手…');
        try {
          const { result } = await call(rpc, {action:'diagnoseHandshake'});
          if (!['open','failed'].includes(result?.handshake) || !labelFor(ROUTES, result.route)) throw new Error();
          setMessage([result.route === 'cn' ? '国内入口' : '国际入口', labelFor(PROXY_LABELS, result.proxyMode),
            `握手${HANDSHAKE[result.handshake]}`, timing('耗时',result.handshakeMs), httpStatus(result),
            result.httpStatus >= 500 ? '服务端或网关错误' : labelFor(PROBE_REASON,result.reason), result.handshake === 'open' ? '未验证生成能力' : !httpStatus(result) && '未取得 HTTP 状态码'].filter(Boolean).join(' · '));
        } catch { setMessage('无法完成握手诊断，请检查密钥或等待当前测试结束。'); }
        finally { lock.current = false; setBusy(false); }
      }
      return h('div', {className:'pixelSettingsCard pixelDiagnostics'},
        h('button', {type:'button', className:BUTTON, disabled:busy, onClick:check}, '仅测试 WebSocket 握手'),
        h('p', {className:'pixelSettingsMeta'}, '使用当前线路，最多等待 10 秒。不发送生成请求，不重试。'),
        message && h('p', {role:'status'}, message));
    }
    function ProbeResults({ run }) {
      const decision = labelFor({ defer: '暂缓扩大测试', expand: '建议扩大样本验证' }, run.decision);
      return h('div', null,
        h('p', { role: 'status' }, [probeTarget(run), PROBE_STATE[run.state], `已发送 ${run.sent}/6`, labelFor(PROBE_REASON, run.reason)].filter(Boolean).join(' · ')),
        h('p', { className: 'pixelSettingsMeta' }, [`WebSocket 握手：${HANDSHAKE[run.handshake]}`, timing('耗时', run.handshakeMs), httpStatus(run)].filter(Boolean).join(' · ')),
        h('ol', { className: 'pixelSettingsList pixelCatalogList', 'aria-label': '测试结果' }, run.rows.map((row, index) =>
          h('li', { key: index, className: 'pixelSettingsMeta' }, [transportDetails(row), timing('总耗时', row.durationMs),
            row.ok ? '成功' : '失败', labelFor(PROBE_REASON, row.error),
            probeRoom(row) || labelFor(ROOM_LABEL, row.roomState)].filter(Boolean).join(' · ')))),
        h(ProbeGroup, { rows: run.rows, transport: 'sse' }),
        h(ProbeGroup, { rows: run.rows, transport: 'ws' }),
        decision && h('p', null, `${decision}。小样本仅供参考，不会自动更改日常连接。`));
    }
    function ProbePanel({ rpc, proxyMode }) {
      const [run, setRun] = useState(null);
      const [preview, setPreview] = useState(null);
      const [unknown, setUnknown] = useState(true);
      const [busy, setBusy] = useState('');
      const [notice, setNotice] = useState('');
      const active = useRef(null);
      const request = useCallback(async command => {
        const { action } = command;
        // Cancel must not wait for a slow read. Ignore the superseded status response.
        if (active.current && !(action === 'cancelTransportProbe' && active.current.action === 'transportProbeStatus')) return;
        active.current = command;
        setBusy(action); setNotice(''); setPreview(null);
        try {
          const result = await call(rpc, command);
          if (active.current !== command) return;
          if (action === 'prepareTransportProbe') {
            if (!probeTarget(result) || typeof result.ticket !== 'string' || !result.ticket) throw new Error();
            setPreview(result);
          } else {
            const next = result.run;
            if (next === null ? action !== 'transportProbeStatus' : !probeTarget(next) || !labelFor(PROBE_STATE, next.state)
              || !labelFor(HANDSHAKE, next.handshake) || typeof next.runId !== 'string' || !next.runId
              || !validCount(next.sent) || next.sent > 6 || !Array.isArray(next.rows) || next.rows.length > 6
              || !next.rows.every(row => ['sse', 'ws'].includes(row?.transport) && typeof row.ok === 'boolean')) throw new Error();
            setRun(next); setUnknown(false);
          }
        } catch {
          if (active.current !== command) return;
          if (action === 'prepareTransportProbe') setNotice('无法预览，请检查密钥和已启用的 GPT 模型。');
          else { setUnknown(true); setNotice('测试状态未知。请先查询状态，不要重复启动。'); }
        } finally {
          if (active.current === command) { active.current = null; setBusy(''); }
        }
      }, [rpc]);
      useEffect(() => {
        request({ action: 'transportProbeStatus' });
        return () => { active.current = null; };
      }, [request]);
      const running = run?.state === 'running';
      useEffect(() => {
        if (!running || unknown || busy) return;
        const timer = setTimeout(() => request({ action: 'transportProbeStatus' }), 1500);
        return () => clearTimeout(timer);
      }, [running, unknown, busy, request, run]);
      const button = (label, onClick, disabled = !!busy) => h('button', { type: 'button', className: BUTTON, disabled, onClick }, label);
      return h('div', null,
        h('p', { className: 'pixelSettingsMeta' }, `当前连接：${labelFor(PROXY_LABELS, proxyMode) || '未知'}。确认后最多发送 6 次生成请求（SSE、WebSocket 各 3 次），每次最多输出 64 token。收起不停止测试，取消后已发送的请求仍可能计费。`),
        preview && h('p', null, `测试目标：${probeTarget(preview)}。请在 2 分钟内确认。`),
        !preview && !unknown && run && h(ProbeResults, { run }),
        notice && h('p', { role: 'alert' }, notice),
        busy && !running && h('p', { role: 'status' }, busy === 'startTransportProbe' ? '正在启动测试…' : busy === 'prepareTransportProbe' ? '正在准备预览…' : '正在查询测试状态…'),
        h('div', { className: 'pixelSettingsRow' },
          unknown ? button('查询测试状态', () => request({ action: 'transportProbeStatus' }))
          : running ? button('取消测试', () => request({ action: 'cancelTransportProbe', runId: run.runId }), !!busy && busy !== 'transportProbeStatus')
          : preview ? [h('button', { key: 'back', type: 'button', className: BUTTON, onClick: () => setPreview(null) }, '取消预览'),
            h('button', { key: 'start', type: 'button', className: BUTTON, disabled: !!busy,
              onClick: () => request({ action: 'startTransportProbe', ticket: preview.ticket, confirmed: true }) }, '确认付费测试')]
          : button('预览测试', () => request({ action: 'prepareTransportProbe' }))));
    }
    function TransportProbe({ rpc, proxyMode }) {
      const [open, setOpen] = useState(false);
      return h('details', { className: 'pixelSettingsCard pixelDiagnostics', 'aria-label': '深度连接测试', onToggle: event => setOpen(event.currentTarget.open) },
        h('summary', null, '深度连接测试（付费）'), open && h(ProbePanel, { rpc, proxyMode }));
    }
    // Browser-only preferences: never mix UI toggles with provider settings or credentials.
    function createPreferences() {
      const listeners = new Set();
      const keys = ['grouping', 'wallet'];
      const key = name => `pixel.v1.${name}`;
      function readiness() {
        const groupingReady = window.__pixelV1Selector === true;
        const walletReady = window.__pixelV1Wallet === true;
        // Both modules yield to the old bundle. Absence alone cannot prove why.
        return { groupingReady, walletReady, legacy: !groupingReady && !walletReady };
      }
      let state = Object.freeze({ grouping: true, wallet: true, ...readiness(), volatile: false });
      function publish(delta) {
        state = Object.freeze({ ...state, ...delta });
        for (const fn of [...listeners]) {
          try { fn(); } catch { /* One failed UI must not block the other subscribers. */ }
        }
      }
      function read() {
        try {
          const storage = window.localStorage;
          if (!storage) throw new Error('storage unavailable');
          publish(Object.fromEntries(keys.map(name => [name, storage.getItem(key(name)) !== '0'])));
        } catch { publish({ volatile: true }); }
      }
      function change(name, value) {
        if (!keys.includes(name) || typeof value !== 'boolean' || !state[`${name}Ready`]) return;
        let volatile = state.volatile;
        try { window.localStorage.setItem(key(name), value ? '1' : '0'); }
        catch { volatile = true; }
        publish({ [name]: value, volatile });
      }
      const api = Object.freeze({
        getSnapshot: () => state,
        subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
      });
      function mount() {
        const sync = () => publish(readiness());
        const storage = event => {
          if (event.key === null || keys.some(name => key(name) === event.key)) read();
        };
        read(); sync();
        window.__pixelV1UI = api;
        window.addEventListener?.('pixel-v1-selector', sync);
        window.addEventListener?.('pixel-v1-wallet', sync);
        window.addEventListener?.('storage', storage);
        const notify = () => { if (window.Event) window.dispatchEvent(new window.Event('pixel-v1-ready')); };
        notify();
        return () => {
          window.removeEventListener?.('pixel-v1-selector', sync);
          window.removeEventListener?.('pixel-v1-wallet', sync);
          window.removeEventListener?.('storage', storage);
          if (window.__pixelV1UI === api) {
            delete window.__pixelV1UI;
            publish({ wallet: false, grouping: false, legacy: true });
            notify();
          }
          listeners.clear();
        };
      }
      return { api, change, mount };
    }
    const preferences = createPreferences();
    function PixelAppearance() {
      const { api, change } = preferences;
      const state = useSyncExternalStore(api.subscribe, api.getSnapshot);
      const toggle = (name, label) => h('label', { className: 'pixelSettingsRow' },
        h('input', { type: 'checkbox', role: 'switch', checked: state[`${name}Ready`] && state[name],
          disabled: !state[`${name}Ready`], onChange: event => change(name, event.currentTarget.checked) }), label);
      return h('div', { className: 'pixelSettingsCard' },
        h('h3', null, '界面增强'),
        toggle('grouping', '模型自动分组'), toggle('wallet', '快捷钱包与用量'),
        h('p', { className: 'pixelSettingsMeta', role: 'status' }, state.legacy
          ? '界面增强尚未就绪。若已安装旧版「分组与钱包」，请先停用旧插件并刷新。'
          : !state.groupingReady ? '分组未加载，使用 DSH 原有模型菜单。快捷钱包可独立使用。'
          : !state.walletReady ? '快捷钱包未加载，仍可在此页查询余额。'
          : state.volatile ? '浏览器无法保存偏好，刷新后可能重置。'
          : '仅在此浏览器生效。关闭分组不影响模型路由；关闭快捷钱包不影响设置页查询余额。'));
    }

    function PixelSettings({ rpc }) {
      const headingId = useId();
      const keyId = useId();
      const hintId = useId();
      const [status, setStatus] = useState(null);
      const [draft, setDraft] = useState('');
      const [pending, setPending] = useState('');
      const [feedback, setFeedback] = useState(null);
      const [checks, setChecks] = useState(null);
      const [keyGeneration, setKeyGeneration] = useState(0);
      const [directory, setDirectory] = useState(null);
      const managed = typeof status?.revision === 'string';
      const [balance, setBalance] = useState(null);
      const [probe, setProbe] = useState(null);
      const [requests, setRequests] = useState(null);
      const last = requests?.attempt;
      const idleMinutes = IDLE_MINUTES.includes(status?.streamIdleTimeoutMinutes) ? status.streamIdleTimeoutMinutes : 10;
      const [room, setRoom] = useState(null);
      const [logToken, setLogToken] = useState('');
      const [hasLogToken, setHasLogToken] = useState(false);
      const logId = useId();
      const selectedId = safeRequestId(last?.requestId);
      const active = useRef(null);

      const run = useCallback(async (command, expectedRequestId) => {
        if (active.current) return;
        const request = {};
        active.current = request;
        const { action } = command;
        setPending(action);
        setFeedback(null);
        if (action === 'diagnose') setProbe(null);
        if (action === 'latestRequest') setRequests(null);
        if (['latestRequest', 'lookupRoom', 'setLogToken', 'clearLogToken'].includes(action)) setRoom(null);
        try {
          const reply = await call(rpc, command);
          if (active.current !== request) return;
          const nextStatus = readStatus(reply);
          if (action === 'setRecovery') {
            if (!validRecovery(nextStatus?.recovery) || Object.keys(RECOVERY_DEFAULTS).some(key => nextStatus.recovery[key] !== command.recovery[key])) throw new Error('INVALID_STATUS');
            setFeedback({ text: '自动恢复设置已保存。' });
          }
          if (action === 'setStreamIdleTimeout' && !IDLE_MINUTES.includes(nextStatus?.streamIdleTimeoutMinutes)) throw new Error('INVALID_STATUS');
          if (nextStatus) {
            setStatus(nextStatus);
            setHasLogToken(nextStatus.logTokenConfigured === true);
          }
          if (action === 'diagnose') {
            setProbe(reply.diagnostic ?? null);
            setChecks(Array.isArray(reply.diagnostic?.checks) ? reply.diagnostic.checks : null);
          }
          if (action === 'latestRequest') {
            const history = Array.isArray(reply.history) ? reply.history.slice(0, 20).filter(row => row && typeof row === 'object') : [];
            setRequests({ attempt: reply.attempt ?? null, history, routes: reply.routes, metrics: reply.metrics, stability: reply.stability });
            setHasLogToken(reply.logTokenConfigured === true);
          }
          if (action === 'lookupRoom') {
            if (reply.stability && safeRequestId(reply.requestId) === expectedRequestId) setRequests(prev => prev && ({...prev, stability:reply.stability}));
            setRoom(safeRequestId(reply.requestId) === expectedRequestId ? (reply.room ?? { state: 'unavailable' }) : { state: 'changed' });
          }
          if (action === 'setLogToken' || action === 'clearLogToken') {
            setLogToken('');
            setHasLogToken(action === 'setLogToken');
            setFeedback({ text: action === 'setLogToken' ? '只读令牌已保存。' : '只读令牌已移除。' });
          }
          if (action === 'setStreamIdleTimeout') {
            setFeedback({ text: `流式空闲超时已设为 ${nextStatus.streamIdleTimeoutMinutes} 分钟。` });
          }
          if (action === 'manageModels' && !nextStatus) throw new Error('INVALID_STATUS');
          if (action === 'discoverModels') setChecks(null);
          if (action === 'status' && !nextStatus) throw new Error('INVALID_STATUS');
          if (action === 'checkModels') setChecks(Array.isArray(reply.checks) ? reply.checks : []);
          if (action === 'balance') setBalance(formatBalance(reply.balance));
          if (action === 'setKey' || action === 'setModels') {
            if (action === 'setKey') {
              setDirectory(validDirectory(reply.directory) ? reply.directory : null);
              setKeyGeneration(value => value + 1);
              setDraft('');
              setChecks(null);
              setBalance(null);
              setProbe(null);
              setRequests(null);
              setRoom(null);
            }
            setFeedback({ text: action === 'setKey' ? '密钥已保存。' : '模型设置已保存。' });
            if (!nextStatus) {
              setStatus(null);
              try {
                const refreshed = readStatus(await call(rpc, { action: 'status' }));
                if (active.current !== request) return;
                if (!refreshed) throw new Error('INVALID_STATUS');
                setStatus(refreshed);
              } catch {
                if (active.current === request) setFeedback({ error: true, text: '已保存，但无法读取最新配置，请重试读取。' });
              }
            }
          }
          return reply;
        } catch (error) {
          if (active.current !== request) return;
          const code = error?.message;
          const text = Object.hasOwn(ERROR_COPY, code) ? ERROR_COPY[code] : FAILURES[action];
          if (action === 'discoverModels' || action === 'manageModels') return { ok: false, code, text: text || '请稍后重试。' };
          setFeedback({ error: true, text });
        } finally {
          if (active.current === request) {
            active.current = null;
            setPending('');
          }
        }
      }, [rpc]);

      useEffect(() => {
        void run({ action: 'status' });
        return () => { active.current = null; };
      }, [run]);

      const models = status?.models ?? [];
      const disabled = Boolean(pending) || !status;
      const setModel = (group, id, checked) => {
        if (disabled || status.groups[group]?.canConfigure !== true) return;
        const enabled = models.filter((model) => model.group === group && (model.id === id ? checked : model.enabled === true));
        return run({ action: 'setModels', group, enabled: enabled.map((model) => model.id) });
      };
      const lookupDisabled = disabled || status?.configured !== true;
      const checkByModel = new Map((checks ?? []).map((check) => [`${check.group}:${check.id}`, check]));
      const checkedModels = models.filter((model) => checkByModel.has(`${model.group}:${model.id}`));
      const endpoint = status?.endpoint;
      const endpointText = endpoint ? `${endpoint.baseURL} · ${labelFor(PROXY_LABELS, endpoint.proxyMode) || '代理模式未知'}` : '';
      const roomId = room?.state === 'confirmed' && /^room-[0-9]{1,20}$/.test(room.room) ? room.room : undefined;
      const copyText = [endpointText, `流式空闲超时：${idleMinutes} 分钟`, probe && `连接诊断：${summary(probe)}`, last && `最近请求：${summary(last)}`, roomId && `命中房间：${roomId}`].filter(Boolean).join('\n');
      const logHref = selectedId ? `${USAGE_LOGS}?requestId=${encodeURIComponent(selectedId)}` : USAGE_LOGS;

      return h('section', { className: 'pixelSettings', 'aria-labelledby': headingId },
        h('h2', { id: headingId }, 'Pixel 配置'),
        h('div', { className: 'pixelSettingsCard' },
          h('div', { className: 'pixelSettingsRow' },
            h('h3', null, '共享密钥'),
            h('p', { className: 'pixelSettingsMeta', role: 'status' },
              status ? (status.configured ? '已配置' : '未配置') : '状态未知',
            ),
          ),
          h('p', { id: hintId, className: 'pixelSettingsMeta' }, 'Codex 和 API 模型共用此密钥。新密钥通过验证后才会保存并替换原密钥。请从目录手动添加模型。'),
          h('form', { className: 'pixelSettingsForm', onSubmit: (event) => {
            event.preventDefault();
            const key = draft.trim();
            if (!disabled && key) return run({ action: 'setKey', key });
          } },
            h('label', { className: 'pixelSettingsLabel', htmlFor: keyId }, 'Pixel API Key'),
            h('div', { className: 'pixelSettingsRow' },
              h('input', {
                id: keyId, type: 'password', value: draft, className: 'pixelSettingsInput',
                autoComplete: 'new-password', spellCheck: false, autoCapitalize: 'none',
                disabled, 'aria-describedby': hintId, onChange: (event) => setDraft(event.currentTarget.value),
              }),
              h('button', { type: 'submit', className: BUTTON, disabled: disabled || !draft.trim() }, pending === 'setKey' ? '验证中…' : '保存密钥'),
            ),
          ),
          !status && !pending && h('div', null,
            h('button', { type: 'button', className: BUTTON, onClick: () => run({ action: 'status' }) }, '重试读取'),
          ),
        ),
        managed ? (status.configured || models.length > 0) && h(ModelCatalog, { key: keyGeneration, rpc, status, pending, run, checks: checkByModel, directory, setDirectory })
        : models.length > 0 && h('div', { className: 'pixelSettingsCard' },
          h('h3', null, '模型选项'),
          h('p', { className: 'pixelSettingsMeta' }, '勾选后，该模型会在 DSH 模型选择器中显示。'),
          Object.keys(GROUPS).map((group) => h(ModelGroup, {
            key: group, group, models: models.filter((model) => model.group === group),
            settings: status.groups[group], pending, setModel,
          })),
        ),
        status && h('div', { className: 'pixelSettingsCard' },
          h('h3', null, '连接与稳定性'),
          h('label', { className: 'pixelSettingsRow pixelSettingsLabel' }, '流式空闲超时',
            h('select', { className: BUTTON, 'aria-label': '流式空闲超时', disabled, value: idleMinutes,
              onChange: event => {
                const minutes = Number(event.currentTarget.value);
                if (!disabled && IDLE_MINUTES.includes(minutes) && minutes !== idleMinutes) return run({ action: 'setStreamIdleTimeout', minutes });
              } }, IDLE_MINUTES.map(minutes => h('option', { key: minutes, value: minutes }, `${minutes} 分钟${minutes === 10 ? '（默认）' : ''}`)))),
          h('p', { className: 'pixelSettingsMeta' }, '连续这么久没有收到新数据时才中止接收，不限制回复总时长。长时间思考的模型可适当调高。'),
        ),
        status && h(RecoverySettings, { value: status.recovery, disabled, run }),
        endpoint && h('div', { className: 'pixelSettingsCard pixelDiagnostics' },
          h('div', { className: 'pixelSettingsRow' },
            h('h3', null, '连接诊断'),
            h('button', { type: 'button', className: BUTTON, disabled, onClick: () => run({ action: 'diagnose' }) }, '诊断连接'),
          ),
          h('p', { className: 'pixelSettingsMeta' }, endpointText),
          h('p', { className: 'pixelSettingsMeta', role: 'status' }, probe ? summary(probe) : '只读取模型目录，不发送对话、不生成内容。'),
          h('div', { className: 'pixelSettingsRow' },
            h('h4', null, '最近请求与命中房间'),
            h('button', { type: 'button', className: BUTTON, disabled, onClick: () => run({ action: 'latestRequest' }) }, '读取最近请求'),
          ),
          h('p', { className: 'pixelSettingsMeta', role: 'status' }, last ? summary(last, status.models) : last === null ? '当前运行中没有已记录的 Pixel 请求。' : '可回看最近 20 次尝试，每次重试单独记录。房间查询和诊断摘要只使用最新一条。'),
          requests && h(TransportMetrics, { metrics: requests.metrics }),
          requests && h(Stability, {data:requests.stability, models:status.models}),
          Array.isArray(requests?.routes) && meta('线路记录（非实时探测）：' + ['cn','api'].map(route => {
            const row = requests.routes.find(r => r?.route === route);
            const state = !row || !validCount(row.routeFailures) ? '无记录' : row.cooldownUntil > Date.now() ? '冷却中' : `连续故障 ${row.routeFailures} 次`;
            return `${route === 'cn' ? '国内入口' : '国际入口'} ${state}`;
          }).join(' · ')),
          requests && h(RequestHistory, { rows: requests.history, models:status.models }),
          h('div', { className: 'pixelSettingsRow' },
            h('a', { href: logHref, target: '_blank', rel: 'noopener noreferrer' }, '打开 Pixel 使用日志'),
            h('button', { type: 'button', className: BUTTON, disabled: disabled || !selectedId || !hasLogToken,
              onClick: () => run({ action: 'lookupRoom', requestId: selectedId }, selectedId) }, '查询命中房间'),
          ),
          h('p', { className: 'pixelSettingsMeta', role: 'status' }, roomId ? `命中房间：${roomId}` : room && (Object.hasOwn(ROOM_LABEL, room.state) ? ROOM_LABEL[room.state] : ROOM_LABEL.unavailable)),
          h('details', null,
            h('summary', null, hasLogToken ? '使用日志只读令牌（已配置）' : '配置使用日志只读令牌'),
            h('p', { className: 'pixelSettingsMeta' }, '仅在 Pixel「安全与访问」创建仅含「用量：读」的 nap_ 令牌。可不配置，改用官网入口。'),
            h('label', { htmlFor: logId }, 'Pixel 日志访问令牌'),
            h('div', { className: 'pixelSettingsRow' },
              h('input', { id: logId, type: 'password', autoComplete: 'new-password', spellCheck: false, className: 'pixelSettingsInput',
                disabled, value: logToken, onChange: e => setLogToken(e.currentTarget.value) }),
              h('button', { type: 'button', className: BUTTON, disabled: disabled || !logToken.trim(), onClick: () => run({ action: 'setLogToken', token: logToken.trim() }) }, '保存日志令牌'),
              hasLogToken && h('button', { type: 'button', className: BUTTON, disabled, onClick: () => run({ action: 'clearLogToken' }) }, '移除日志令牌'),
            ),
          ),
          h('details', null,
            h('summary', null, '复制诊断摘要'),
            h('textarea', { className: 'pixelSettingsInput', 'aria-label': '诊断摘要', readOnly: true, value: copyText, rows: 3,
              onFocus: e => e.currentTarget.select() }),
          ),
        ),
        endpoint && h(HandshakeCheck, { rpc, key: `${endpoint.baseURL}:${endpoint.proxyMode}` }),
        endpoint && h(TransportProbe, { rpc, proxyMode: endpoint.proxyMode }),
        !managed && (!status || models.length > 0) && h('div', { className: 'pixelSettingsCard' },
          h('div', { className: 'pixelSettingsRow' },
            h('h3', null, '模型检查'),
            h('button', { type: 'button', className: BUTTON, disabled: lookupDisabled, onClick: () => run({ action: 'checkModels' }) }, '检查模型'),
          ),
          h('div', { 'aria-live': 'polite' }, checks === null
            ? h('p', { className: 'pixelSettingsMeta' }, status?.configured ? '查询 Pixel 当前可用的模型。' : '配置密钥后可检查模型。')
            : checkedModels.length === 0
              ? h('p', { className: 'pixelSettingsMeta' }, 'Pixel 未返回可显示的模型检查结果。')
              : h('ul', { className: 'pixelSettingsList', role: 'list' }, checkedModels.map((model) => {
                const key = `${model.group}:${model.id}`;
                const check = checkByModel.get(key);
                const label = Object.hasOwn(CHECK_LABELS, check.code) ? CHECK_LABELS[check.code] : '无法确认';
                return h('li', { className: 'pixelSettingsCheck pixelSettingsMeta', key },
                  `${GROUPS[model.group]} · ${model.name || model.id}：${label}`,
                );
              })),
          ),
        ),
        h('div', { className: 'pixelSettingsCard' },
          h('div', { className: 'pixelSettingsRow' },
            h('h3', null, '账户余额'),
            h('button', { type: 'button', className: BUTTON, disabled: lookupDisabled, onClick: () => run({ action: 'balance' }) }, '查询余额'),
          ),
          h('p', { className: 'pixelSettingsMeta', role: 'status' }, balance || (status?.configured ? '余额仅供查看。' : '配置密钥后可查询余额。')),
        ),
        h(PixelAppearance),
        h('div', { className: 'pixelSettingsFeedback', role: 'status' }, pending ? PENDING[pending] : !feedback?.error && feedback?.text),
        feedback?.error && h('p', { className: 'pixelSettingsFeedback pixelSettingsError', role: 'alert' }, feedback.text),
      );
    }

    return {
      inject: ['slots', 'connection'],
      apply(ctx) {
        ctx.effect(() => {
          const style = document.createElement('style');
          style.dataset.plugin = 'dsh-pixel-codex-subscription';
          style.textContent = STYLE;
          document.head.append(style);
          return () => style.remove();
        }, 'pixel-codex-subscription: settings styles');
        ctx.effect(preferences.mount, 'pixel: preferences');
        const connection = ctx.get('connection');
        ctx.slots.inject('settings.section', () => ctx.slots.register({
          name: 'settings.section',
          id: 'pixel-codex-subscription',
          order: 17,
          label: () => 'Pixel 配置',
          inject: () => ({ rpc: connection.rpc }),
        }, PixelSettings));
      },
    };
  },
});
