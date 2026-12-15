// 仅通过 Cloudflare API 配置当前 Pages 生产项目。默认只读，管理令牌不会写入 Pages。
import { readFile } from 'node:fs/promises';

function required(key) {
  const value = process.env[key];
  if (!value) throw new Error('缺少环境变量 ' + key);
  return value;
}

async function setup() {
  const account = required('CLOUDFLARE_ACCOUNT_ID');
  const token = required('CLOUDFLARE_API_TOKEN');
  const projectName = process.env.CF_PAGES_PROJECT || 'moontv';
  if (!/^[a-f0-9]{32}$/i.test(account) || !/^[a-z0-9-]+$/.test(projectName))
    throw new Error('请检查账号 ID 和项目名');
  const projectPath = '/pages/projects/' + projectName;

  async function api(path, method = 'GET', body) {
    const response = await fetch(
      'https://api.cloudflare.com/client/v4/accounts/' + account + path,
      {
        method,
        headers: {
          Authorization: 'Bearer ' + token,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
        redirect: 'error',
        signal: AbortSignal.timeout(30000),
      }
    );
    const data = await response.json();
    if (!response.ok || !data.success)
      throw new Error(
        method +
          ' ' +
          path +
          ' 请求失败，HTTP ' +
          response.status +
          '，Cloudflare 错误码 ' +
          (data.errors?.[0]?.code ?? '未知')
      );
    return data.result;
  }

  const project = await api(projectPath);
  const production = project.deployment_configs.production;
  const bound = production.d1_databases?.DB?.id;
  const selected = process.env.MOONTV_D1_ID;
  if (bound && selected && bound !== selected)
    throw new Error('禁止替换现有 DB 绑定');
  if (production.d1_databases?.DB && !bound)
    throw new Error('无法识别 DB 绑定');
  let id = bound || selected;
  const name = projectName + '-accounts';
  console.log(
    'Pages 生产项目',
    projectName,
    '分支',
    project.production_branch,
    'D1',
    id || '待创建 ' + name
  );
  if (!process.argv.includes('--apply')) {
    console.log('仅检查配置，未执行变更。');
    return;
  }
  const owner = required('MOONTV_OWNER');
  const password = required('MOONTV_OWNER_PASSWORD');
  const emailToken = required('CF_EMAIL_TOKEN');
  const from = required('CF_EMAIL_FROM');
  if (
    !/^[\p{L}\p{N}_-]{2,32}$/u.test(owner) ||
    password.trim().length < 16 ||
    password.length > 128 ||
    !/^[^\s@]+@[^\s@]+\.[a-z]+$/i.test(from) ||
    token === emailToken
  )
    throw new Error('请检查站长账号、独立强密码、发信地址及独立发信令牌');
  if (production.wrangler_config_hash)
    throw new Error('生产配置已由 Wrangler 管理，请在对应配置中设置 DB 绑定');
  const oldStorage = production.env_vars?.NEXT_PUBLIC_STORAGE_TYPE;
  if (oldStorage && !['localstorage', 'd1'].includes(oldStorage.value))
    throw new Error('请先确认已有存储，脚本不会覆盖未知或其他类型的存储');
  const deployment = project.canonical_deployment;
  if (
    !deployment?.id ||
    deployment.environment !== 'production' ||
    deployment.latest_stage?.status !== 'success'
  )
    throw new Error('请先成功部署支持邮箱验证的生产版本');
  const release = new URL(deployment.url);
  if (release.protocol !== 'https:' || !release.hostname.endsWith('.pages.dev'))
    throw new Error('请检查生产部署地址');
  const config = await fetch(new URL('/api/server-config', release), {
    redirect: 'error',
    signal: AbortSignal.timeout(10000),
  }).then((res) => res.json());
  if (
    typeof config.RequireEmail !== 'boolean' ||
    !['localstorage', 'd1'].includes(config.StorageType)
  )
    throw new Error('生产版本尚未支持邮箱验证，或使用其他存储');
  if (bound && selected !== bound)
    throw new Error('已有绑定，请通过 MOONTV_D1_ID 指定相同的数据库 ID');
  if (!id) {
    const db = await api('/d1/database', 'POST', { name });
    id = db.uuid;
    console.log('已创建 D1。如需继续，请设置 MOONTV_D1_ID 为', id);
  }
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw new Error('数据库 ID 格式错误');
  async function query(sql, params = []) {
    const result = await api('/d1/database/' + id + '/query', 'POST', {
      sql,
      params,
    });
    if (!result.length || result.some((row) => !row.success))
      throw new Error('D1 查询失败');
    return result[0].results;
  }
  async function migrate(file) {
    const sql = await readFile(
      new URL('../migrations/' + file, import.meta.url),
      'utf8'
    );
    await query(sql);
  }
  await migrate('0001_core.sql');
  const existing = await query(
    'SELECT username FROM users WHERE username = ?',
    [owner]
  );
  if (existing.length) throw new Error('该站长用户名已被普通用户占用');
  await migrate('0002_email.sql');
  const columns = await query('PRAGMA table_info(favorites)');
  if (!columns.some((col) => col.name === 'search_title'))
    await migrate('0003_favorite_search_title.sql');
  const plain = (value) => ({ type: 'plain_text', value });
  const secret = (value) => ({ type: 'secret_text', value });
  await api(projectPath, 'PATCH', {
    deployment_configs: {
      production: {
        d1_databases: { DB: { id } },
        env_vars: {
          USERNAME: plain(owner),
          PASSWORD: secret(password),
          NEXT_PUBLIC_STORAGE_TYPE: plain('d1'),
          NEXT_PUBLIC_ENABLE_REGISTER: plain('true'),
          REQUIRE_EMAIL_VERIFICATION: plain('true'),
          CF_EMAIL_ACCOUNT_ID: plain(account),
          CF_EMAIL_FROM: plain(from),
          CF_EMAIL_TOKEN: secret(emailToken),
        },
      },
    },
  });
  const updated = (await api(projectPath)).deployment_configs.production;
  if (
    updated.d1_databases?.DB?.id !== id ||
    updated.env_vars?.REQUIRE_EMAIL_VERIFICATION?.value !== 'true'
  )
    throw new Error('绑定或验证开关检查失败，请检查生产配置');
  const next = await api(
    projectPath + '/deployments/' + deployment.id + '/retry',
    'POST'
  );
  console.log('已配置生产环境，并请求重新构建', next.id);
}
setup().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
