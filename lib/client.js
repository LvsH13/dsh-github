window.__ModuleLoader__.load({ id: "dsh-github", factory: (require) => {
var module = { exports: {} }; var exports = module.exports;
"use strict";
var React = require("react");

var ROUTE = '/_dsh/github';

var CSS = [
  '.gitpub-panel { display: flex; flex-direction: column; gap: 14px; max-width: 720px; padding: 6px 2px 16px; font-size: 13px; color: var(--dsw-alias-label-primary, #e8ebf2); }',
  '.gitpub-title { font-size: 16px; font-weight: 600; }',
  '.gitpub-sub { font-size: 12px; color: var(--dsw-alias-label-secondary, #9aa4b8); margin-top: 2px; line-height: 1.6; }',
  '.gitpub-card { background: var(--dsw-alias-bg-layer-1, #161a21); border: 1px solid var(--dsw-alias-border-l1, #2a3040); border-radius: 10px; padding: 14px; display: flex; flex-direction: column; gap: 12px; }',
  '.gitpub-card-title { font-size: 12px; font-weight: 600; color: var(--dsw-alias-label-secondary, #9aa4b8); }',
  '.gitpub-field { display: flex; flex-direction: column; gap: 5px; }',
  '.gitpub-label { font-size: 12px; }',
  '.gitpub-req { color: var(--dsw-alias-state-error-primary, #f85149); margin-left: 2px; }',
  '.gitpub-grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }',
  '.gitpub-input, .gitpub-select, .gitpub-textarea { width: 100%; box-sizing: border-box; background: var(--dsw-alias-bg-layer-2, #1e232d); color: var(--dsw-alias-label-primary, #e8ebf2); border: 1px solid var(--dsw-alias-border-l1, #2a3040); border-radius: 7px; padding: 7px 10px; font: inherit; outline: none; }',
  '.gitpub-input:focus, .gitpub-select:focus, .gitpub-textarea:focus { border-color: var(--dsw-alias-brand-primary, #4c8dff); box-shadow: 0 0 0 2px rgba(76, 141, 255, 0.18); }',
  '.gitpub-textarea { resize: vertical; min-height: 88px; }',
  '.gitpub-input::placeholder, .gitpub-textarea::placeholder { color: var(--dsw-alias-label-secondary, #9aa4b8); opacity: 0.8; }',
  '.gitpub-hint { font-size: 11.5px; color: var(--dsw-alias-label-secondary, #9aa4b8); line-height: 1.6; }',
  '.gitpub-btn { display: inline-flex; align-items: center; justify-content: center; background: var(--dsw-alias-brand-primary, #4c8dff); color: #fff; border: none; border-radius: 7px; padding: 8px 16px; font: inherit; font-weight: 600; cursor: pointer; }',
  '.gitpub-btn:hover { filter: brightness(1.1); }',
  '.gitpub-btn:disabled { opacity: 0.55; cursor: not-allowed; }',
  '.gitpub-btn.secondary { background: var(--dsw-alias-bg-layer-2, #1e232d); color: var(--dsw-alias-label-primary, #e8ebf2); border: 1px solid var(--dsw-alias-border-l2, #3a4156); }',
  '.gitpub-actions { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }',
  '.gitpub-logs { background: #0a0c10; border: 1px solid var(--dsw-alias-border-l1, #2a3040); border-radius: 8px; padding: 10px 12px; font-family: Consolas, "Courier New", monospace; font-size: 12px; line-height: 1.7; color: #aeb9cd; max-height: 180px; overflow: auto; white-space: pre-wrap; word-break: break-all; margin: 0; }',
  '.gitpub-error { color: var(--dsw-alias-state-error-primary, #f85149); font-size: 12.5px; }',
  '.gitpub-ok { color: var(--dsw-alias-state-success-primary, #3fb950); font-size: 12.5px; }',
  '.gitpub-link { color: var(--dsw-alias-brand-primary, #4c8dff); }',
  '.gitpub-git-ok { color: var(--dsw-alias-state-success-primary, #3fb950); }',
  '.gitpub-git-missing { color: var(--dsw-alias-state-warning-primary, #d29922); }',
].join('\n');

function installStyles() {
  var id = 'dsh-github-styles';
  var style = document.getElementById(id);
  if (!style) {
    style = document.createElement('style');
    style.id = id;
    document.head.appendChild(style);
  }
  style.textContent = CSS;
  return function () {
    if (style.parentNode) style.parentNode.removeChild(style);
  };
}

async function apiRequest(method, args) {
  var response = await fetch(ROUTE, {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ method: method, args: args || {} }),
  });
  var body = await response.json();
  if (!response.ok || !body.ok) {
    throw new Error((body && body.error && body.error.message) || ('GitPub 请求失败 (HTTP ' + response.status + ')'));
  }
  return body.value;
}

/** 字段包装：参数依次为（标签文本, 选项对象, 子元素） */
function Field(label, opts, child) {
  return React.createElement('div', { className: 'gitpub-field' },
    React.createElement('label', { className: 'gitpub-label' }, label,
      (opts && opts.required) ? React.createElement('span', { className: 'gitpub-req' }, '*') : null),
    child);
}

function GitPubPanel(props) {
  var useState = React.useState;
  var useEffect = React.useEffect;
  var _plugins = useState([]); var plugins = _plugins[0]; var setPlugins = _plugins[1];
  var _listState = useState('loading'); var listState = _listState[0]; var setListState = _listState[1];
  var _listError = useState(''); var listError = _listError[0]; var setListError = _listError[1];
  var _pluginId = useState(''); var pluginId = _pluginId[0]; var setPluginId = _pluginId[1];
  var _repoName = useState(''); var repoName = _repoName[0]; var setRepoName = _repoName[1];
  var _description = useState(''); var description = _description[0]; var setDescription = _description[1];
  var _designReq = useState(''); var designReq = _designReq[0]; var setDesignReq = _designReq[1];
  var _languageMode = useState('dual'); var languageMode = _languageMode[0]; var setLanguageMode = _languageMode[1];
  var _visibility = useState('public'); var visibility = _visibility[0]; var setVisibility = _visibility[1];
  var _token = useState(''); var token = _token[0]; var setToken = _token[1];
  var _busy = useState(false); var busy = _busy[0]; var setBusy = _busy[1];
  var _logs = useState([]); var logs = _logs[0]; var setLogs = _logs[1];
  var _result = useState(null); var result = _result[0]; var setResult = _result[1];
  var _error = useState(''); var error = _error[0]; var setError = _error[1];
  var _git = useState(null); var git = _git[0]; var setGit = _git[1];

  function loadPlugins() {
    setListState('loading');
    setListError('');
    apiRequest('gitpub.list', {}).then(function (r) {
      var list = Array.isArray(r) ? r : [];
      setPlugins(list);
      setListState('ok');
      if (list.length > 0 && !pluginId) setPluginId(list[0].id);
    }).catch(function (e) {
      setListState('error');
      setListError(String((e && e.message) || e));
    });
  }

  function loadGit() {
    apiRequest('gitpub.checkGit', {}).then(function (r) {
      setGit(r || { installed: false, version: '' });
    }).catch(function () {
      setGit({ installed: null });
    });
  }

  useEffect(function () {
    loadPlugins();
    loadGit();
  }, []);

  function onSelect(id) {
    setPluginId(id);
    var p = plugins.find(function (x) { return x.id === id; });
    if (p && !repoName) {
      var slug = String(p.name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
      setRepoName(slug);
    }
  }

  async function onStart() {
    setError('');
    setResult(null);
    setLogs([]);
    setBusy(true);
    try {
      var r = await apiRequest('gitpub.start', {
        pluginId: pluginId,
        repoName: repoName,
        description: description,
        designReq: designReq,
        languageMode: languageMode,
        visibility: visibility,
        token: token,
      });
      if (r && r.ok) {
        setResult(r);
        setLogs(r.logs || []);
        // 发布工作已交给新会话：自动跳转到该会话，用户可在那里继续跟进与修改。
        try {
          if (props && typeof props.openSession === 'function') props.openSession(r.sessionId);
          if (props && typeof props.close === 'function') props.close();
        } catch (e) { /* 跳转失败不影响结果展示 */ }
      } else {
        setError((r && r.error) || '创建发布会话失败');
        setLogs((r && r.logs) || []);
      }
    } catch (e) {
      setError('创建发布会话失败: ' + String((e && e.message) || e));
    }
    setBusy(false);
  }

  var pluginSelect = listState === 'loading'
    ? React.createElement('div', { className: 'gitpub-hint' }, '正在检测本机插件…')
    : listState === 'error'
      ? React.createElement('div', { className: 'gitpub-actions' },
          React.createElement('span', { className: 'gitpub-error' }, '加载失败：' + listError),
          React.createElement('button', { className: 'gitpub-btn secondary', onClick: loadPlugins }, '重试'))
      : plugins.length === 0
        ? React.createElement('div', { className: 'gitpub-hint' }, '未检测到可用插件')
        : React.createElement('select', { className: 'gitpub-select', value: pluginId, onChange: function (e) { onSelect(e.target.value); } },
            plugins.map(function (p) {
              return React.createElement('option', { key: p.id, value: p.id }, p.name + '（' + p.kind + '）');
            }));

  var gitHint;
  if (git === null) {
    gitHint = React.createElement('div', { className: 'gitpub-hint' }, '正在检测 git 环境…');
  } else if (git.installed) {
    gitHint = React.createElement('div', { className: 'gitpub-hint' }, React.createElement('span', { className: 'gitpub-git-ok' }, '✓ git 已安装（' + (git.version || '') + '）'));
  } else if (git.installed === null) {
    gitHint = React.createElement('div', { className: 'gitpub-hint' }, 'git 环境检测失败（不影响发布，AI 会自行处理）');
  } else {
    gitHint = React.createElement('div', { className: 'gitpub-hint' }, React.createElement('span', { className: 'gitpub-git-missing' }, '未检测到 git：发布后新会话中的 AI 会自动安装（winget），可能需要在会话中批准'));
  }

  var successCard = (result && result.ok)
    ? React.createElement('div', { className: 'gitpub-card' },
        React.createElement('div', { className: 'gitpub-ok' }, '发布会话已创建：',
          React.createElement('a', { className: 'gitpub-link', href: result.url, target: '_blank', rel: 'noreferrer' }, result.url)),
        Field('会话 ID（后续修改都在该会话进行）', null,
          React.createElement('div', { className: 'gitpub-hint' }, result.sessionId)),
        Field('截图等素材请放入（AI 会将其布局进 README）', null,
          React.createElement('div', { className: 'gitpub-hint', style: { wordBreak: 'break-all' } }, result.workspace)),
        React.createElement('div', { className: 'gitpub-actions' },
          React.createElement('button', { className: 'gitpub-btn', onClick: function () {
            if (props && typeof props.openSession === 'function') props.openSession(result.sessionId);
            if (props && typeof props.close === 'function') props.close();
          } }, '打开发布会话'),
          React.createElement('span', { className: 'gitpub-hint' }, 'AI 正在该会话中完成建仓、上传插件本体、设计双语界面并推送；后续截图布局与界面美化也直接在那里提出')))
    : null;

  return React.createElement('div', { className: 'gitpub-panel' },
    React.createElement('div', null,
      React.createElement('div', { className: 'gitpub-title' }, '发布插件到 GitHub'),
      React.createElement('div', { className: 'gitpub-sub' }, '选择本机插件 → 自动创建一个新的 DSH 会话 → AI 在会话中完成建仓、上传插件本体、设计美化界面、加入 dsh-plugin 话题并推送。后续的修改、修复、截图布局都在该会话中进行。')),
    React.createElement('div', { className: 'gitpub-card' },
      React.createElement('div', { className: 'gitpub-card-title' }, '基本信息'),
      Field('要发布的插件', { required: true }, pluginSelect),
      React.createElement('div', { className: 'gitpub-grid2' },
        Field('仓库名', { required: true },
          React.createElement('input', { className: 'gitpub-input', value: repoName, onChange: function (e) { setRepoName(e.target.value); }, placeholder: 'my-awesome-plugin' })),
        Field('仓库简介（选填）', null,
          React.createElement('input', { className: 'gitpub-input', value: description, onChange: function (e) { setDescription(e.target.value); }, placeholder: '一句话介绍这个插件' })),
      React.createElement('div', { className: 'gitpub-hint' }, '简介留空时，AI 会自动根据插件内容生成'))),
    React.createElement('div', { className: 'gitpub-card' },
      React.createElement('div', { className: 'gitpub-card-title' }, '界面设计'),
      Field('设计要求', { required: true },
        React.createElement('textarea', {
          className: 'gitpub-textarea',
          value: designReq,
          onChange: function (e) { setDesignReq(e.target.value); },
          placeholder: '例如：深色科技风，蓝紫渐变徽章，简洁大气的布局，功能特性用表格展示，突出安装方法…',
        })),
      React.createElement('div', { className: 'gitpub-grid2' },
        Field('语言模式', null,
          React.createElement('select', { className: 'gitpub-select', value: languageMode, onChange: function (e) { setLanguageMode(e.target.value); } },
            React.createElement('option', { value: 'dual' }, '中英双语'),
            React.createElement('option', { value: 'zh' }, '仅中文'),
            React.createElement('option', { value: 'en' }, '仅英文'))),
        Field('仓库可见性', null,
          React.createElement('select', { className: 'gitpub-select', value: visibility, onChange: function (e) { setVisibility(e.target.value); } },
            React.createElement('option', { value: 'public' }, '公开 Public'),
            React.createElement('option', { value: 'private' }, '私有 Private')))),
      React.createElement('div', { className: 'gitpub-hint' }, '中英双语：生成 README.md（中文）与 README_EN.md（英文），顶部互相切换')),
    React.createElement('div', { className: 'gitpub-card' },
      React.createElement('div', { className: 'gitpub-card-title' }, 'GitHub 认证与环境'),
      Field('Personal Access Token', { required: true },
        React.createElement('input', { className: 'gitpub-input', type: 'password', value: token, onChange: function (e) { setToken(e.target.value); }, placeholder: 'ghp_…（仅本次使用，不保存）' })),
      React.createElement('div', { className: 'gitpub-hint' }, '在 github.com → Settings → Developer settings → Tokens (classic) 创建，勾选 repo 权限'),
      gitHint),
    React.createElement('div', { className: 'gitpub-actions' },
      React.createElement('button', { className: 'gitpub-btn', onClick: onStart, disabled: busy },
        busy ? '正在创建发布会话…' : '发布到 GitHub'),
      React.createElement('span', { className: 'gitpub-hint' }, '点击后将创建新会话，由 AI 在会话中完成全部发布工作')),
    error ? React.createElement('div', { className: 'gitpub-error' }, error) : null,
    logs.length > 0 ? React.createElement('pre', { className: 'gitpub-logs' }, logs.join('\n')) : null,
    successCard);
}

/** Required client services. */
exports.inject = ['slots', 'sessions'];

function apply(ctx) {
  ctx.effect(installStyles, 'dsh-github: styles');
  var sessions = ctx.sessions;
  ctx.slots.inject('settings.section', function () {
    return ctx.slots.register({
      name: 'settings.section',
      id: 'gitpub',
      order: 50,
      label: function () { return 'Git 发布'; },
    }, function (props) {
      return React.createElement(GitPubPanel, Object.assign({}, props, {
        openSession: function (sessionId) {
          if (sessions && typeof sessions.open === 'function') sessions.open(sessionId);
        },
      }));
    });
  });
}

exports.apply = apply;
return module.exports; } });
